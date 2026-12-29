import { NextRequest } from "next/server";
import {
  apiError,
  apiSuccess,
  enforceRateLimit,
  getRequestId,
  parsePagination,
  verifySameOriginCsrf,
} from "@/lib/security/api-helpers";
import { getCurrentUser } from "@/lib/security/session";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
  if (!isDatabaseConfigured()) {
    return apiSuccess({ notifications: [], unreadCount: 0, databaseConfigured: false }, requestId, {
      page,
      limit,
      total: 0,
      hasMore: false,
    });
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const q = req.nextUrl.searchParams.get("q")?.trim();
  const where = {
    userId: user.id,
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { body: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);

  return apiSuccess({ notifications, unreadCount }, requestId, {
    page,
    limit,
    total,
    hasMore: skip + notifications.length < total,
  });
}

export async function PATCH(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) return apiError("CSRF_REJECTED", "Origin denied.", requestId, 403);
  const rl = enforceRateLimit(req, "notifications", 60);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Rate limit exceeded.", requestId, 429);

  if (!isDatabaseConfigured()) {
    return apiError("DATABASE_NOT_CONFIGURED", "PostgreSQL is not configured.", requestId, 503);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const body = (await req.json().catch(() => ({}))) as { notificationId?: string; markAll?: boolean };
  if (body.markAll) {
    await prisma.notification.updateMany({
      where: { userId: user.id, readAt: null },
      data: { readAt: new Date() },
    });
    return apiSuccess({ markedAll: true }, requestId);
  }
  if (!body.notificationId) {
    return apiError("VALIDATION_ERROR", "notificationId or markAll is required.", requestId, 400);
  }
  await prisma.notification.updateMany({
    where: { id: body.notificationId, userId: user.id },
    data: { readAt: new Date() },
  });
  return apiSuccess({ read: true }, requestId);
}
