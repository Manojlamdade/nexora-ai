import { describe, it, expect } from "vitest";
import {
  classifyTaskAndSelectAgents,
  buildExecutionPlan,
  runOrchestration,
  MAX_RECURSION_DEPTH,
} from "@/server/orchestration/engine";

describe("Multi-Agent Orchestration Engine", () => {
  it("classifies secure engineering prompts and selects coding + security agents", () => {
    const res = classifyTaskAndSelectAgents(
      "Build a secure Next.js API with E2EE auth and OWASP audit checks"
    );
    expect(res.classification).toBe("SECURE_ENGINEERING");
    expect(res.agents).toContain("coding-agent");
    expect(res.agents).toContain("security-agent");
  });

  it("builds parallel and sequential plans properly", () => {
    const parallelPlan = buildExecutionPlan(
      {
        title: "Test Parallel",
        prompt: "Build API and write tests",
        privacyMode: "LOCAL_AI_ONLY",
        executionMode: "PARALLEL",
        providerSlug: "local-deterministic",
        consentGranted: false,
      },
      "task_1"
    );
    const seqPlan = buildExecutionPlan(
      {
        title: "Test Sequential",
        prompt: "Build API and write tests",
        privacyMode: "LOCAL_AI_ONLY",
        executionMode: "SEQUENTIAL",
        providerSlug: "local-deterministic",
        consentGranted: false,
      },
      "task_2"
    );

    const pSpecialists = parallelPlan.steps.filter((s) => s.agentSlug !== "master-orchestrator");
    expect(pSpecialists.every((s) => s.executionGroup === 1)).toBe(true);

    const sSpecialists = seqPlan.steps.filter((s) => s.agentSlug !== "master-orchestrator");
    expect(sSpecialists.length).toBeGreaterThanOrEqual(2);
    expect(sSpecialists[1]?.dependsOnSteps).toContain(1);
  });

  it("executes local deterministic orchestration end-to-end", async () => {
    const outcome = await runOrchestration({
      title: "Architecture review",
      prompt: "Analyze security and write QA test cases for an API.",
      privacyMode: "LOCAL_AI_ONLY",
      executionMode: "PARALLEL",
      providerSlug: "local-deterministic",
      consentGranted: false,
    });
    expect(outcome.status).toBe("COMPLETED");
    expect(outcome.executions.length).toBeGreaterThanOrEqual(2);
    expect(outcome.totalTokens).toBeGreaterThan(0);
    expect(outcome.finalSummary).toContain("Master Orchestrator Synthesis");
  });

  it("enforces privacy boundary: blocks cloud AI in PRIVATE_E2EE mode", async () => {
    const outcome = await runOrchestration({
      title: "Secret task",
      prompt: "Summarize this private note.",
      privacyMode: "PRIVATE_E2EE",
      executionMode: "PARALLEL",
      providerSlug: "openai",
      consentGranted: true,
    });
    expect(outcome.status).toBe("AWAITING_CONSENT");
    expect(outcome.securityFlags).toContain("PRIVACY_BOUNDARY_ENFORCED");
  });

  it("requires explicit consent for cloud providers", async () => {
    const outcome = await runOrchestration({
      title: "Cloud task",
      prompt: "Draft a brief project update.",
      privacyMode: "CLOUD_AI_CONSENTED",
      executionMode: "PARALLEL",
      providerSlug: "gemini",
      consentGranted: false,
    });
    expect(outcome.status).toBe("AWAITING_CONSENT");
    expect(outcome.securityFlags).toContain("CONSENT_REQUIRED");
  });

  it("prevents unbounded recursive agent spawning", async () => {
    const outcome = await runOrchestration({
      title: "Recursive test",
      prompt: "Run subtask",
      privacyMode: "LOCAL_AI_ONLY",
      executionMode: "PARALLEL",
      providerSlug: "local-deterministic",
      consentGranted: false,
      recursionDepth: MAX_RECURSION_DEPTH,
    });
    expect(outcome.status).toBe("FAILED");
    expect(outcome.securityFlags).toContain("RECURSION_LIMIT_EXCEEDED");
  });
});
