import { NextRequest } from "next/server";
import { apiSuccess, getRequestId } from "@/lib/security/api-helpers";
import { AGENT_REGISTRY } from "@/server/agents/registry";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);

  if (isDatabaseConfigured()) {
    try {
      const dbAgents = await prisma.agent.findMany({
        include: { capabilities: true, permissions: true },
        orderBy: { slug: "asc" },
      });
      if (dbAgents.length > 0) {
        return apiSuccess(
          { agents: dbAgents, source: "postgresql" },
          requestId,
          { total: dbAgents.length }
        );
      }
    } catch {
      // Fall through to canonical registry when DB is unreachable or unseeded
    }
  }

  return apiSuccess(
    {
      agents: AGENT_REGISTRY.map((a) => ({ ...a, status: "IDLE", isEnabled: true })),
      source: "canonical-registry",
    },
    requestId,
    { total: AGENT_REGISTRY.length }
  );
}
