import { NextRequest } from "next/server";
import { apiSuccess, getRequestId } from "@/lib/security/api-helpers";
import { AGENT_REGISTRY } from "@/server/agents/registry";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";
import { getOrSetCache } from "@/lib/cache/redis";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);

  const { value, cacheHit, backend } = await getOrSetCache(
    "nexora:agents:list:v1",
    60,
    async () => {
      if (isDatabaseConfigured()) {
        try {
          const dbAgents = await prisma.agent.findMany({
            include: { capabilities: true, permissions: true },
            orderBy: { slug: "asc" },
          });
          if (dbAgents.length > 0) {
            return { agents: dbAgents, source: "postgresql" as const };
          }
        } catch {
          // Fall through to canonical registry
        }
      }
      return {
        agents: AGENT_REGISTRY.map((a) => ({ ...a, status: "IDLE", isEnabled: true })),
        source: "canonical-registry" as const,
      };
    }
  );

  return apiSuccess(
    {
      ...value,
      cache: { hit: cacheHit, backend },
    },
    requestId,
    { total: value.agents.length }
  );
}
