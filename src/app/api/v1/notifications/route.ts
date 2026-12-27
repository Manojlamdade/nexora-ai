import { NextRequest } from "next/server";
import {
  apiError,
  apiSuccess,
  getRequestId,
  verifySameOriginCsrf,
} from "@/lib/security/api-helpers";
import { getCurrentUser } from "@/lib/security/session";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!isDatabaseConfigured()) {
    return apiSuccess({ notifications: [], unreadCount: 0, databaseConfigured: false }, requestId);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return apiSuccess({ notifications, unreadCount }, requestId);
}

export async function PATCH(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) return apiError("CSRF_REJECTED", "Origin denied.", requestId, 403);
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
