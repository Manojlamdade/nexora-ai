import { NextRequest } from "next/server";
import {
  apiError,
  apiSuccess,
  getRequestId,
  verifySameOriginCsrf,
} from "@/lib/security/api-helpers";
import { getCurrentUser } from "@/lib/security/session";
import { deviceRegisterSchema } from "@/lib/validation/schemas";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!isDatabaseConfigured()) {
    return apiSuccess({ devices: [], databaseConfigured: false }, requestId);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const devices = await prisma.device.findMany({
    where: { userId: user.id },
    include: { publicKeys: { where: { isActive: true } } },
    orderBy: { createdAt: "desc" },
  });
  return apiSuccess({ devices, databaseConfigured: true }, requestId, { total: devices.length });
}

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) return apiError("CSRF_REJECTED", "Origin denied.", requestId, 403);
  if (!isDatabaseConfigured()) {
    return apiError("DATABASE_NOT_CONFIGURED", "PostgreSQL is not configured.", requestId, 503);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const parsed = deviceRegisterSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid device key bundle.", requestId, 400, parsed.error.flatten());
  }

  const device = await prisma.device.create({
    data: {
      userId: user.id,
      name: parsed.data.name,
      platform: parsed.data.platform,
      userAgent: req.headers.get("user-agent")?.slice(0, 512) ?? null,
      fingerprint: parsed.data.fingerprint,
      trustStatus: "PENDING_VERIFICATION",
      publicKeys: {
        create: [
          {
            algorithm: "ECDSA-P256",
            purpose: "IDENTITY_SIGNING",
            publicKeyJwk: parsed.data.identityPublicKeyJwk as object,
            keyFingerprint: parsed.data.fingerprint,
          },
          {
            algorithm: "ECDH-P256",
            purpose: "KEY_AGREEMENT",
            publicKeyJwk: parsed.data.agreementPublicKeyJwk as object,
            keyFingerprint: parsed.data.fingerprint,
          },
        ],
      },
    },
    include: { publicKeys: true },
  });

  await prisma.auditEvent.create({
    data: {
      userId: user.id,
      actorType: "USER",
      actorId: user.id,
      action: "DEVICE_REGISTERED",
      resourceType: "Device",
      resourceId: device.id,
      outcome: "SUCCESS",
    },
  });

  return apiSuccess({ device }, requestId, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) return apiError("CSRF_REJECTED", "Origin denied.", requestId, 403);
  if (!isDatabaseConfigured()) {
    return apiError("DATABASE_NOT_CONFIGURED", "PostgreSQL is not configured.", requestId, 503);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const body = (await req.json().catch(() => null)) as {
    deviceId?: string;
    action?: "verify" | "revoke";
    reason?: string;
  } | null;

  if (!body?.deviceId || !body.action) {
    return apiError("VALIDATION_ERROR", "deviceId and action are required.", requestId, 400);
  }

  const device = await prisma.device.findFirst({
    where: { id: body.deviceId, userId: user.id },
  });
  if (!device) return apiError("NOT_FOUND", "Device not found.", requestId, 404);

  if (body.action === "verify") {
    const updated = await prisma.device.update({
      where: { id: device.id },
      data: { trustStatus: "VERIFIED", verifiedAt: new Date() },
    });
    return apiSuccess({ device: updated }, requestId);
  }

  const updated = await prisma.device.update({
    where: { id: device.id },
    data: {
      trustStatus: "REVOKED",
      revokedAt: new Date(),
      revokedReason: body.reason?.slice(0, 200) ?? "Revoked by user",
    },
  });
  await prisma.devicePublicKey.updateMany({
    where: { deviceId: device.id },
    data: { isActive: false },
  });
  await prisma.session.updateMany({
    where: { deviceId: device.id, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return apiSuccess({ device: updated }, requestId);
}
