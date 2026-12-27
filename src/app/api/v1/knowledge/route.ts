import { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiError,
  apiSuccess,
  getRequestId,
  verifySameOriginCsrf,
} from "@/lib/security/api-helpers";
import { getCurrentUser } from "@/lib/security/session";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";

const knowledgeSchema = z.object({
  title: z.string().min(2).max(140).trim(),
  sourceType: z.enum(["DOCUMENT", "NOTE", "POLICY", "API_SPEC"]).default("NOTE"),
  contentSummary: z.string().min(5).max(4000),
  allowedAgents: z.array(z.string().min(2).max(64)).default(["knowledge-agent", "research-agent"]),
  isPrivate: z.boolean().default(true),
  tags: z.array(z.string().min(1).max(32)).max(10).default([]),
});

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!isDatabaseConfigured()) {
    return apiSuccess({ sources: [], databaseConfigured: false }, requestId);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const sources = await prisma.knowledgeSource.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });
  return apiSuccess({ sources }, requestId, { total: sources.length });
}

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) return apiError("CSRF_REJECTED", "Origin denied.", requestId, 403);
  if (!isDatabaseConfigured()) {
    return apiError("DATABASE_NOT_CONFIGURED", "PostgreSQL is not configured.", requestId, 503);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const parsed = knowledgeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid knowledge source.", requestId, 400, parsed.error.flatten());
  }

  const source = await prisma.knowledgeSource.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      sourceType: parsed.data.sourceType,
      contentSummary: parsed.data.contentSummary,
      allowedAgents: parsed.data.allowedAgents,
      isPrivate: parsed.data.isPrivate,
      tags: parsed.data.tags,
    },
  });
  return apiSuccess({ source }, requestId, { status: 201 });
}
