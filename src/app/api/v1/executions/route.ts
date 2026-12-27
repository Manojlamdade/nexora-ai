import { NextRequest } from "next/server";
import { apiError, apiSuccess, getRequestId, parsePagination } from "@/lib/security/api-helpers";
import { getCurrentUser } from "@/lib/security/session";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);

  if (!isDatabaseConfigured()) {
    return apiSuccess({ executions: [], databaseConfigured: false }, requestId, {
      page,
      limit,
      total: 0,
      hasMore: false,
    });
  }

  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const [executions, total] = await Promise.all([
    prisma.agentExecution.findMany({
      where: { task: { userId: user.id } },
      include: { agent: true, task: { select: { id: true, title: true, privacyMode: true } } },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.agentExecution.count({ where: { task: { userId: user.id } } }),
  ]);

  return apiSuccess({ executions, databaseConfigured: true }, requestId, {
    page,
    limit,
    total,
    hasMore: skip + executions.length < total,
  });
}
