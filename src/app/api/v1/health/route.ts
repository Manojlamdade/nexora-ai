import { NextRequest } from "next/server";
import { apiSuccess, getRequestId } from "@/lib/security/api-helpers";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";
import { listConfiguredProviders } from "@/lib/ai-providers";
import { AGENT_REGISTRY } from "@/server/agents/registry";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  const dbConfigured = isDatabaseConfigured();
  let dbStatus: "connected" | "unconfigured" | "unreachable" = "unconfigured";

  if (dbConfigured) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbStatus = "connected";
    } catch {
      dbStatus = "unreachable";
    }
  }

  const providers = listConfiguredProviders();
  return apiSuccess(
    {
      service: "NEXORA AI",
      version: "1.0.0",
      status: dbStatus === "unreachable" ? "degraded" : "healthy",
      timestamp: new Date().toISOString(),
      database: dbStatus,
      agentsRegistered: AGENT_REGISTRY.length,
      providersConfigured: providers.filter((p) => p.configured).length,
      deploymentTarget: "vercel-serverless-compatible",
    },
    requestId
  );
}
