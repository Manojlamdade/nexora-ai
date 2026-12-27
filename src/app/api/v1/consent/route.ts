import { NextRequest } from "next/server";
import {
  apiError,
  apiSuccess,
  getClientIp,
  getRequestId,
  verifySameOriginCsrf,
} from "@/lib/security/api-helpers";
import { getCurrentUser } from "@/lib/security/session";
import { consentRecordSchema } from "@/lib/validation/schemas";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!isDatabaseConfigured()) {
    return apiSuccess({ consents: [], databaseConfigured: false }, requestId);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const consents = await prisma.consentRecord.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return apiSuccess({ consents }, requestId, { total: consents.length });
}

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) return apiError("CSRF_REJECTED", "Origin denied.", requestId, 403);
  if (!isDatabaseConfigured()) {
    return apiError("DATABASE_NOT_CONFIGURED", "PostgreSQL is not configured.", requestId, 503);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const parsed = consentRecordSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid consent record payload.", requestId, 400, parsed.error.flatten());
  }

  const record = await prisma.consentRecord.create({
    data: {
      userId: user.id,
      privacyMode: parsed.data.privacyMode,
      providerSlug: parsed.data.providerSlug,
      dataCategories: parsed.data.dataCategories,
      granted: parsed.data.granted,
      purpose: parsed.data.purpose,
      ipAddress: getClientIp(req),
      revokedAt: parsed.data.granted ? null : new Date(),
    },
  });

  await prisma.auditEvent.create({
    data: {
      userId: user.id,
      actorType: "USER",
      actorId: user.id,
      action: parsed.data.granted ? "CONSENT_GRANTED" : "CONSENT_REVOKED",
      resourceType: "ConsentRecord",
      resourceId: record.id,
      outcome: "SUCCESS",
      ipAddress: getClientIp(req),
    },
  });

  return apiSuccess({ record }, requestId, { status: 201 });
}
