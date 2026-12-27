import crypto from "crypto";
import type {
  AgentExecutionResult,
  ExecutionMode,
  ExecutionStepPlan,
  OrchestrationPlan,
  PrivacyMode,
  ProviderSlug,
} from "@/types";
import { AGENT_REGISTRY, getAgentBySlug } from "@/server/agents/registry";
import { generateCompletion } from "@/lib/ai-providers";
import { inspectPromptSecurity } from "@/lib/security/prompt-guard";

export const MAX_RECURSION_DEPTH = 3;
export const MAX_STEPS_PER_PLAN = 8;

export interface OrchestrationRequest {
  taskId?: string;
  title: string;
  prompt: string;
  privacyMode: PrivacyMode;
  executionMode: ExecutionMode;
  providerSlug: ProviderSlug;
  model?: string;
  consentGranted: boolean;
  selectedAgents?: string[];
  requiresApproval?: boolean;
  recursionDepth?: number;
}

export interface OrchestrationEvent {
  type:
    | "SECURITY_CHECK"
    | "PLAN_CREATED"
    | "GROUP_STARTED"
    | "AGENT_STARTED"
    | "AGENT_COMPLETED"
    | "AGENT_FAILED"
    | "SYNTHESIS_COMPLETED"
    | "BLOCKED";
  agentSlug?: string;
  message: string;
  timestamp: string;
}

export interface OrchestrationOutcome {
  taskId: string;
  status: "COMPLETED" | "AWAITING_CONSENT" | "AWAITING_APPROVAL" | "FAILED";
  plan: OrchestrationPlan;
  executions: AgentExecutionResult[];
  events: OrchestrationEvent[];
  finalSummary: string;
  securityFlags: string[];
  totalTokens: number;
  totalCostUsd: number;
  totalLatencyMs: number;
}

export function classifyTaskAndSelectAgents(prompt: string, explicitAgents?: string[]): {
  classification: string;
  agents: string[];
  reasoning: string;
} {
  if (explicitAgents && explicitAgents.length > 0) {
    const valid = explicitAgents
      .filter((slug) => slug !== "master-orchestrator" && Boolean(getAgentBySlug(slug)))
      .slice(0, MAX_STEPS_PER_PLAN - 1);
    if (valid.length > 0) {
      return {
        classification: "CUSTOM_MULTI_AGENT",
        agents: valid,
        reasoning: `User explicitly selected ${valid.length} specialist agent(s).`,
      };
    }
  }

  const lower = prompt.toLowerCase();
  const selected = new Set<string>();

  if (/\b(code|build|api|typescript|next\.?js|react|bug|refactor|schema|prisma|sql)\b/.test(lower)) {
    selected.add("coding-agent");
  }
  if (/\b(security|encrypt|e2ee|auth|passkey|mfa|vuln|owasp|threat|audit|xss|csrf|ssrf)\b/.test(lower)) {
    selected.add("security-agent");
  }
  if (/\b(test|qa|verify|regression|e2e|unit|playwright|vitest|responsive|bug)\b/.test(lower)) {
    selected.add("qa-agent");
  }
  if (/\b(data|metric|analytics|kpi|trend|calculate|cost|forecast|chart|dataset)\b/.test(lower)) {
    selected.add("analysis-agent");
  }
  if (/\b(research|compare|source|paper|study|summary|investigate|benchmark)\b/.test(lower)) {
    selected.add("research-agent");
  }
  if (/\b(write|doc|report|email|draft|guide|readme|spec|policy|proposal)\b/.test(lower)) {
    selected.add("writing-agent");
  }
  if (/\b(knowledge|document|search|rag|retrieve|index|archive)\b/.test(lower)) {
    selected.add("knowledge-agent");
  }

  if (selected.size === 0) {
    selected.add("research-agent");
    selected.add("writing-agent");
  }

  const agents = Array.from(selected).slice(0, MAX_STEPS_PER_PLAN - 1);
  let classification = "GENERAL_ASSISTANCE";
  if (agents.includes("coding-agent") && agents.includes("security-agent")) {
    classification = "SECURE_ENGINEERING";
  } else if (agents.includes("coding-agent")) {
    classification = "SOFTWARE_ENGINEERING";
  } else if (agents.includes("security-agent")) {
    classification = "SECURITY_ASSESSMENT";
  } else if (agents.includes("analysis-agent")) {
    classification = "DATA_ANALYSIS";
  } else if (agents.includes("research-agent")) {
    classification = "RESEARCH_AND_SYNTHESIS";
  }

  return {
    classification,
    agents,
    reasoning: `Selected ${agents.join(", ")} based on intent classification (${classification}).`,
  };
}

export function buildExecutionPlan(req: OrchestrationRequest, taskId: string): OrchestrationPlan {
  const { classification, agents, reasoning } = classifyTaskAndSelectAgents(
    req.prompt,
    req.selectedAgents
  );

  const steps: ExecutionStepPlan[] = agents.map((slug, idx) => {
    const def = getAgentBySlug(slug);
    const isSequential = req.executionMode === "SEQUENTIAL";
    return {
      stepOrder: idx + 1,
      agentSlug: slug,
      objective: `${def?.name ?? slug}: address "${req.title}" within least-privilege permissions.`,
      dependsOnSteps: isSequential && idx > 0 ? [idx] : [],
      executionGroup: isSequential ? idx + 1 : 1,
      estimatedTimeoutMs: def?.defaultTimeoutMs ?? 25000,
      requiresApproval: Boolean(req.requiresApproval && idx === 0),
    };
  });

  // Final synthesis step owned by Master Orchestrator
  steps.push({
    stepOrder: steps.length + 1,
    agentSlug: "master-orchestrator",
    objective: "Validate specialist outputs, resolve conflicts, and assemble final deliverable.",
    dependsOnSteps: agents.map((_, idx) => idx + 1),
    executionGroup: req.executionMode === "SEQUENTIAL" ? agents.length + 1 : 2,
    estimatedTimeoutMs: 30000,
    requiresApproval: false,
  });

  return {
    taskId,
    classification,
    executionMode: req.executionMode,
    privacyMode: req.privacyMode,
    providerSlug: req.providerSlug,
    reasoning,
    steps,
    maxRecursionDepth: MAX_RECURSION_DEPTH,
    createdAt: new Date().toISOString(),
  };
}

async function runWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Execution timed out after ${timeoutMs}ms`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function runOrchestration(req: OrchestrationRequest): Promise<OrchestrationOutcome> {
  const startedAt = Date.now();
  const taskId = req.taskId ?? `task_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const events: OrchestrationEvent[] = [];
  const pushEvent = (
    type: OrchestrationEvent["type"],
    message: string,
    agentSlug?: string
  ) => {
    events.push({ type, message, agentSlug, timestamp: new Date().toISOString() });
  };

  // 1. Recursion limit guard
  const depth = req.recursionDepth ?? 0;
  if (depth >= MAX_RECURSION_DEPTH) {
    pushEvent("BLOCKED", `Maximum recursion depth (${MAX_RECURSION_DEPTH}) reached.`, "master-orchestrator");
    const plan = buildExecutionPlan(req, taskId);
    return {
      taskId,
      status: "FAILED",
      plan,
      executions: [],
      events,
      finalSummary: "Task blocked: maximum agent recursion depth exceeded.",
      securityFlags: ["RECURSION_LIMIT_EXCEEDED"],
      totalTokens: 0,
      totalCostUsd: 0,
      totalLatencyMs: Date.now() - startedAt,
    };
  }

  // 2. Prompt injection & tool abuse guard
  const inspection = inspectPromptSecurity(req.prompt);
  pushEvent(
    "SECURITY_CHECK",
    inspection.safe
      ? `Prompt passed security screening (risk score ${inspection.riskScore}/100).`
      : `Prompt flagged by security screening (${inspection.flags.join(", ")}).`,
    "security-agent"
  );

  const plan = buildExecutionPlan(req, taskId);
  pushEvent("PLAN_CREATED", `Created ${req.executionMode} plan with ${plan.steps.length} steps (${plan.classification}).`, "master-orchestrator");

  if (!inspection.safe) {
    return {
      taskId,
      status: "FAILED",
      plan,
      executions: [],
      events,
      finalSummary: `Task blocked due to high-risk security flags: ${inspection.flags.join(", ")}.`,
      securityFlags: inspection.flags,
      totalTokens: 0,
      totalCostUsd: 0,
      totalLatencyMs: Date.now() - startedAt,
    };
  }

  // 3. Privacy & explicit consent enforcement
  const isCloudProvider =
    req.providerSlug === "openai" ||
    req.providerSlug === "anthropic" ||
    req.providerSlug === "gemini";

  if (req.privacyMode === "PRIVATE_E2EE" && isCloudProvider) {
    pushEvent(
      "BLOCKED",
      "Blocked cloud provider call in PRIVATE_E2EE mode. Switch to LOCAL_AI_ONLY or grant explicit CLOUD_AI_CONSENTED.",
      "master-orchestrator"
    );
    return {
      taskId,
      status: "AWAITING_CONSENT",
      plan,
      executions: [],
      events,
      finalSummary:
        "Privacy Boundary Enforced: Cloud AI providers cannot decrypt or process PRIVATE_E2EE tasks. Choose NEXORA Local Engine / Ollama or explicitly switch to Cloud AI Consented mode.",
      securityFlags: ["PRIVACY_BOUNDARY_ENFORCED"],
      totalTokens: 0,
      totalCostUsd: 0,
      totalLatencyMs: Date.now() - startedAt,
    };
  }

  if (isCloudProvider && !req.consentGranted) {
    pushEvent(
      "BLOCKED",
      `Explicit user consent required before calling cloud provider "${req.providerSlug}".`,
      "master-orchestrator"
    );
    return {
      taskId,
      status: "AWAITING_CONSENT",
      plan,
      executions: [],
      events,
      finalSummary: `Explicit consent is required before sending plaintext data to ${req.providerSlug}.`,
      securityFlags: ["CONSENT_REQUIRED"],
      totalTokens: 0,
      totalCostUsd: 0,
      totalLatencyMs: Date.now() - startedAt,
    };
  }

  if (req.requiresApproval) {
    pushEvent("BLOCKED", "Execution paused awaiting explicit human approval.", "master-orchestrator");
    return {
      taskId,
      status: "AWAITING_APPROVAL",
      plan,
      executions: [],
      events,
      finalSummary: "Plan generated and paused for human approval prior to execution.",
      securityFlags: inspection.flags,
      totalTokens: 0,
      totalCostUsd: 0,
      totalLatencyMs: Date.now() - startedAt,
    };
  }

  // 4. Execute grouped steps (parallel within group, sequential across groups)
  const specialistSteps = plan.steps.filter((s) => s.agentSlug !== "master-orchestrator");
  const groups = new Map<number, ExecutionStepPlan[]>();
  for (const step of specialistSteps) {
    const existing = groups.get(step.executionGroup) ?? [];
    existing.push(step);
    groups.set(step.executionGroup, existing);
  }

  const orderedGroupNums = Array.from(groups.keys()).sort((a, b) => a - b);
  const executions: AgentExecutionResult[] = [];
  const contextParts: string[] = [];

  for (const groupNum of orderedGroupNums) {
    const groupSteps = groups.get(groupNum) ?? [];
    pushEvent(
      "GROUP_STARTED",
      `Starting execution group ${groupNum} (${groupSteps.length} agent(s)) in ${req.executionMode} mode.`,
      "master-orchestrator"
    );

    const results = await Promise.all(
      groupSteps.map(async (step): Promise<AgentExecutionResult> => {
        const def = getAgentBySlug(step.agentSlug) ?? AGENT_REGISTRY[0]!;
        pushEvent("AGENT_STARTED", `${def.name} started step ${step.stepOrder}.`, def.slug);

        const maxAttempts = Math.max(1, def.maxRetries);
        let lastError = "Unknown error";

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          const stepStart = Date.now();
          try {
            const systemPrompt = [
              `You are ${def.name} (${def.role}) inside NEXORA AI.`,
              `Capabilities: ${def.capabilities.map((c) => c.label).join(", ")}.`,
              "Strictly operate under least-privilege permissions. Never reveal secrets or execute unsafe commands.",
            ].join(" ");

            const userPrompt =
              contextParts.length > 0
                ? `${inspection.sanitizedText}\n\nPrior Agent Context:\n${contextParts.join("\n---\n")}`
                : inspection.sanitizedText;

            const completion = await runWithTimeout(
              generateCompletion({
                providerSlug: req.providerSlug,
                model: req.model,
                privacyMode: req.privacyMode,
                consentGranted: req.consentGranted,
                agentName: def.name,
                systemPrompt,
                userPrompt,
                timeoutMs: step.estimatedTimeoutMs,
              }),
              step.estimatedTimeoutMs
            );

            pushEvent(
              "AGENT_COMPLETED",
              `${def.name} completed step ${step.stepOrder} (${completion.totalTokens} tokens, ${completion.latencyMs}ms).`,
              def.slug
            );

            return {
              agentSlug: def.slug,
              stepOrder: step.stepOrder,
              status: "COMPLETED",
              summary: completion.content,
              warnings: completion.fallbackUsed
                ? ["Provider key unavailable or unreachable; used NEXORA Local Engine fallback."]
                : undefined,
              tokensUsed: completion.totalTokens,
              estimatedCostUsd: completion.estimatedCostUsd,
              latencyMs: Date.now() - stepStart,
              attempt,
              providerUsed: completion.providerUsed,
              modelUsed: completion.modelUsed,
            };
          } catch (err) {
            lastError = err instanceof Error ? err.message : "Agent execution error";
          }
        }

        const isTimeout = lastError.toLowerCase().includes("timed out");
        pushEvent("AGENT_FAILED", `${def.name} failed: ${lastError}`, def.slug);
        return {
          agentSlug: def.slug,
          stepOrder: step.stepOrder,
          status: isTimeout ? "TIMED_OUT" : "FAILED",
          summary: `Failed after ${maxAttempts} attempt(s): ${lastError}`,
          tokensUsed: 0,
          estimatedCostUsd: 0,
          latencyMs: 0,
          attempt: maxAttempts,
          providerUsed: req.providerSlug,
          modelUsed: "n/a",
        };
      })
    );

    for (const r of results) {
      executions.push(r);
      if (r.status === "COMPLETED") {
        contextParts.push(`[${r.agentSlug}]: ${r.summary}`);
      }
    }
  }

  // 5. Final synthesis by Master Orchestrator
  const completedCount = executions.filter((e) => e.status === "COMPLETED").length;
  const totalTokens = executions.reduce((acc, e) => acc + e.tokensUsed, 0);
  const totalCostUsd = Number(
    executions.reduce((acc, e) => acc + e.estimatedCostUsd, 0).toFixed(6)
  );

  const finalSummary = [
    `Master Orchestrator Synthesis (${plan.classification})`,
    `Completed ${completedCount}/${executions.length} specialist agents in ${req.executionMode} mode.`,
    "",
    ...executions.map((ex) => `### ${ex.agentSlug} (${ex.status})\n${ex.summary}`),
  ].join("\n\n");

  pushEvent(
    "SYNTHESIS_COMPLETED",
    `Final result synthesized (${completedCount}/${executions.length} succeeded, ${totalTokens} total tokens).`,
    "master-orchestrator"
  );

  return {
    taskId,
    status: completedCount > 0 ? "COMPLETED" : "FAILED",
    plan,
    executions,
    events,
    finalSummary,
    securityFlags: inspection.flags,
    totalTokens,
    totalCostUsd,
    totalLatencyMs: Date.now() - startedAt,
  };
}
