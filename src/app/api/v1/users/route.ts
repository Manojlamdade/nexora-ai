import { NextRequest } from "next/server";
import {
  apiError,
  apiSuccess,
  getRequestId,
  verifySameOriginCsrf,
} from "@/lib/security/api-helpers";
import { getCurrentUser } from "@/lib/security/session";
import { updateProfileSchema } from "@/lib/validation/schemas";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const profile = await prisma.userProfile.findUnique({ where: { userId: user.id } });
  return apiSuccess({ user, profile }, requestId);
}

export async function PATCH(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) return apiError("CSRF_REJECTED", "Origin denied.", requestId, 403);
  if (!isDatabaseConfigured()) {
    return apiError("DATABASE_NOT_CONFIGURED", "PostgreSQL is not configured.", requestId, 503);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const parsed = updateProfileSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid profile fields.", requestId, 400, parsed.error.flatten());
  }

  const profile = await prisma.userProfile.upsert({
    where: { userId: user.id },
    update: parsed.data,
    create: {
      userId: user.id,
      displayName: parsed.data.displayName ?? user.displayName,
      bio: parsed.data.bio,
      timezone: parsed.data.timezone ?? "UTC",
      preferredTheme: parsed.data.preferredTheme ?? "dark",
      defaultPrivacyMode: parsed.data.defaultPrivacyMode ?? "PRIVATE_E2EE",
    },
  });

  return apiSuccess({ profile }, requestId);
}
