import { NextRequest } from "next/server";
import {
  apiError,
  apiSuccess,
  getRequestId,
  verifySameOriginCsrf,
} from "@/lib/security/api-helpers";
import { getCurrentUser } from "@/lib/security/session";
import { updateSettingsSchema } from "@/lib/validation/schemas";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!isDatabaseConfigured()) {
    return apiSuccess({ settings: [], databaseConfigured: false }, requestId);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const settings = await prisma.systemSetting.findMany({
    where: { userId: user.id },
    orderBy: { key: "asc" },
  });
  return apiSuccess({ settings }, requestId);
}

export async function PUT(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) return apiError("CSRF_REJECTED", "Origin denied.", requestId, 403);
  if (!isDatabaseConfigured()) {
    return apiError("DATABASE_NOT_CONFIGURED", "PostgreSQL is not configured.", requestId, 503);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const parsed = updateSettingsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid setting payload.", requestId, 400, parsed.error.flatten());
  }

  const setting = await prisma.systemSetting.upsert({
    where: { userId_key: { userId: user.id, key: parsed.data.key } },
    update: { value: parsed.data.value as object, description: parsed.data.description },
    create: {
      userId: user.id,
      key: parsed.data.key,
      value: parsed.data.value as object,
      description: parsed.data.description,
    },
  });
  return apiSuccess({ setting }, requestId);
}
