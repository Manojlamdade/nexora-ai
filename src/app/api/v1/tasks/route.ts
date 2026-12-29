import { NextRequest } from "next/server";
import {
  apiError,
  apiSuccess,
  enforceRateLimit,
  getClientIp,
  getRequestId,
  parsePagination,
  verifySameOriginCsrf,
} from "@/lib/security/api-helpers";
import { getCurrentUser } from "@/lib/security/session";
import { createTaskSchema } from "@/lib/validation/schemas";
import { runOrchestration } from "@/server/orchestration/engine";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";
import { logger } from "@/lib/logging/logger";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);

  if (!isDatabaseConfigured()) {
    return apiSuccess({ tasks: [], databaseConfigured: false }, requestId, {
      page,
      limit,
      total: 0,
      hasMore: false,
    });
  }

  const user = await getCurrentUser();
  if (!user) {
    return apiError("UNAUTHORIZED", "Authentication required to list saved tasks.", requestId, 401);
  }

  const q = req.nextUrl.searchParams.get("q")?.trim();
  const where = {
    userId: user.id,
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { classification: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [tasks, total] = await Promise.all([
    prisma.agentTask.findMany({
      where,
      include: {
        executions: { include: { agent: true }, orderBy: { stepOrder: "asc" } },
        events: { orderBy: { createdAt: "desc" }, take: 10 },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.agentTask.count({ where }),
  ]);

  return apiSuccess({ tasks, databaseConfigured: true }, requestId, {
    page,
    limit,
    total,
    hasMore: skip + tasks.length < total,
  });
}

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) {
    return apiError("CSRF_REJECTED", "Cross-origin request denied.", requestId, 403);
  }
  const rl = enforceRateLimit(req, "tasks", 30);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Rate limit exceeded for task execution.", requestId, 429);
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return apiError("INVALID_JSON", "Invalid JSON payload.", requestId, 400);
  }

  const parsed = createTaskSchema.safeParse(rawBody);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid task parameters.", requestId, 400, parsed.error.flatten());
  }

  const data = parsed.data;
  if (!data.prompt) {
    return apiError("PROMPT_REQUIRED", "Provide a task prompt to run orchestration.", requestId, 400);
  }

  // Run the real Master Orchestrator engine
  const outcome = await runOrchestration({
    title: data.title,
    prompt: data.prompt,
    privacyMode: data.privacyMode,
    executionMode: data.executionMode,
    providerSlug: data.providerSlug,
    model: data.model,
    consentGranted: data.consentConfirmed,
    selectedAgents: data.selectedAgents,
    requiresApproval: data.requiresApproval,
  });

  // Persist ALL records to PostgreSQL when database is configured and user is signed in
  let persisted = false;
  if (isDatabaseConfigured()) {
    const user = await getCurrentUser();
    if (user) {
      try {
        const ipAddress = getClientIp(req);
        const agents = await prisma.agent.findMany({ select: { id: true, slug: true } });
        const agentIdBySlug = new Map(agents.map((a) => [a.slug, a.id]));
        const providers = await prisma.aIProvider.findMany({ select: { id: true, slug: true } });
        const providerIdBySlug = new Map(providers.map((p) => [p.slug, p.id]));

        await prisma.agentTask.create({
          data: {
            id: outcome.taskId,
            userId: user.id,
            title: data.title,
            // Never store plaintext prompts in PRIVATE_E2EE mode
            prompt: data.privacyMode === "PRIVATE_E2EE" ? null : data.prompt,
            privacyMode: data.privacyMode,
            executionMode: data.executionMode,
            status: outcome.status,
            classification: outcome.plan.classification,
            progress: outcome.status === "COMPLETED" ? 100 : 0,
            providerSlug: data.providerSlug,
            requiresApproval: data.requiresApproval,
            executionPlan: outcome.plan as unknown as object,
            finalResult: { summary: outcome.finalSummary, securityFlags: outcome.securityFlags },
            startedAt: new Date(),
            completedAt: outcome.status === "COMPLETED" ? new Date() : null,
            events: {
              create: outcome.events.map((ev) => ({
                agentSlug: ev.agentSlug ?? null,
                eventType: ev.type,
                message: ev.message,
              })),
            },
          },
        });

        // Persist per-agent execution records and usage telemetry
        for (const ex of outcome.executions) {
          const agentId = agentIdBySlug.get(ex.agentSlug);
          if (agentId) {
            await prisma.agentExecution.create({
              data: {
                taskId: outcome.taskId,
                agentId,
                stepOrder: ex.stepOrder,
                status: ex.status,
                attempt: ex.attempt,
                outputPayload: { summary: ex.summary, modelUsed: ex.modelUsed },
                tokensUsed: ex.tokensUsed,
                estimatedCost: ex.estimatedCostUsd,
                latencyMs: ex.latencyMs,
                startedAt: new Date(),
                completedAt: new Date(),
              },
            });
          }
          await prisma.usageRecord.create({
            data: {
              userId: user.id,
              taskId: outcome.taskId,
              providerId: providerIdBySlug.get(ex.providerUsed) ?? null,
              providerSlug: ex.providerUsed,
              model: ex.modelUsed,
              agentSlug: ex.agentSlug,
              inputTokens: Math.ceil(ex.tokensUsed * 0.4),
              outputTokens: Math.floor(ex.tokensUsed * 0.6),
              totalTokens: ex.tokensUsed,
              costUsd: ex.estimatedCostUsd,
              latencyMs: ex.latencyMs,
            },
          });
        }

        // Persist explicit consent record when cloud provider is consented
        if (data.consentConfirmed && data.privacyMode === "CLOUD_AI_CONSENTED") {
          await prisma.consentRecord.create({
            data: {
              userId: user.id,
              privacyMode: data.privacyMode,
              providerSlug: data.providerSlug,
              dataCategories: ["task_prompt"],
              granted: true,
              purpose: `Task orchestration: ${data.title}`,
              ipAddress,
            },
          });
        }

        // Persist audit event & completion notification
        await prisma.auditEvent.create({
          data: {
            userId: user.id,
            actorType: "USER",
            actorId: user.id,
            action: "TASK_EXECUTED",
            resourceType: "AgentTask",
            resourceId: outcome.taskId,
            outcome: outcome.status === "COMPLETED" ? "SUCCESS" : "FAILURE",
            ipAddress,
            metadata: {
              classification: outcome.plan.classification,
              totalTokens: outcome.totalTokens,
              privacyMode: data.privacyMode,
            },
          },
        });

        await prisma.notification.create({
          data: {
            userId: user.id,
            title: `Task ${outcome.status.toLowerCase()}: ${data.title}`,
            body: `${outcome.executions.length} agent(s) finished in ${outcome.totalLatencyMs}ms (${outcome.totalTokens} tokens).`,
            severity: outcome.status === "COMPLETED" ? "SUCCESS" : "WARNING",
            category: "ORCHESTRATION",
            linkUrl: "/tasks",
          },
        });

        persisted = true;
      } catch (err) {
        logger.warn("Failed to persist task records", {
          taskId: outcome.taskId,
          error: err instanceof Error ? err.message : "unknown",
        });
        persisted = false;
      }
    }
  }

  return apiSuccess(
    {
      ...outcome,
      persisted,
    },
    requestId,
    { status: outcome.status === "AWAITING_CONSENT" ? 403 : 200 }
  );
}
