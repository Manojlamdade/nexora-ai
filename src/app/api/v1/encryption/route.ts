import { NextRequest } from "next/server";
import {
  apiError,
  apiSuccess,
  getRequestId,
  verifySameOriginCsrf,
} from "@/lib/security/api-helpers";
import { getCurrentUser } from "@/lib/security/session";
import { keyRotateSchema } from "@/lib/validation/schemas";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";
import { E2EE_ALGORITHM } from "@/features/encryption/e2ee-webcrypto";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  const meta = {
    protocol: E2EE_ALGORITHM,
    forwardSecrecy: "Ephemeral ECDH P-256 per message",
    signatureAlgorithm: "ECDSA P-256 (SHA-256)",
    keyStorage: "Client-side IndexedDB non-extractable CryptoKey handles",
    serverSeesPlaintext: false,
    cloudAiIsE2ee: false,
  };

  if (!isDatabaseConfigured()) {
    return apiSuccess({ meta, activeKeys: [] }, requestId);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const activeKeys = await prisma.devicePublicKey.findMany({
    where: { device: { userId: user.id, trustStatus: { not: "REVOKED" } }, isActive: true },
    orderBy: { createdAt: "desc" },
  });

  return apiSuccess({ meta, activeKeys }, requestId);
}

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) return apiError("CSRF_REJECTED", "Origin denied.", requestId, 403);
  if (!isDatabaseConfigured()) {
    return apiError("DATABASE_NOT_CONFIGURED", "PostgreSQL is not configured.", requestId, 503);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const parsed = keyRotateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid key rotation payload.", requestId, 400, parsed.error.flatten());
  }

  const device = await prisma.device.findFirst({
    where: { id: parsed.data.deviceId, userId: user.id, trustStatus: { not: "REVOKED" } },
  });
  if (!device) return apiError("NOT_FOUND", "Device not found or revoked.", requestId, 404);

  const prev = await prisma.devicePublicKey.findFirst({
    where: { deviceId: device.id, purpose: "KEY_AGREEMENT", isActive: true },
    orderBy: { keyVersion: "desc" },
  });

  const nextVersion = (prev?.keyVersion ?? 0) + 1;
  if (prev) {
    await prisma.devicePublicKey.update({ where: { id: prev.id }, data: { isActive: false } });
  }

  const created = await prisma.devicePublicKey.create({
    data: {
      deviceId: device.id,
      keyVersion: nextVersion,
      algorithm: "ECDH-P256",
      purpose: "KEY_AGREEMENT",
      publicKeyJwk: parsed.data.newAgreementPublicKeyJwk as object,
      keyFingerprint: parsed.data.newFingerprint,
      rotatedFromKeyId: prev?.id ?? null,
      isActive: true,
    },
  });

  await prisma.auditEvent.create({
    data: {
      userId: user.id,
      actorType: "USER",
      actorId: user.id,
      action: "KEY_ROTATED",
      resourceType: "DevicePublicKey",
      resourceId: created.id,
      outcome: "SUCCESS",
    },
  });

  return apiSuccess({ rotatedKey: created }, requestId, { status: 201 });
}
