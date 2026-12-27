import { NextRequest } from "next/server";
import {
  apiError,
  apiSuccess,
  getRequestId,
  parsePagination,
  verifySameOriginCsrf,
} from "@/lib/security/api-helpers";
import { getCurrentUser } from "@/lib/security/session";
import { encryptedMessageSchema } from "@/lib/validation/schemas";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";

/**
 * Ciphertext-only E2EE message relay.
 * Server never receives private keys and never decrypts message content.
 */
export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  const { page, limit, skip } = parsePagination(req.nextUrl.searchParams);
  if (!isDatabaseConfigured()) {
    return apiSuccess({ messages: [], databaseConfigured: false }, requestId);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const conversationId = req.nextUrl.searchParams.get("conversationId") ?? undefined;
  const where = {
    ...(conversationId ? { conversationId } : {}),
    OR: [{ senderUserId: user.id }, { recipientUserId: user.id }],
  };

  const [messages, total] = await Promise.all([
    prisma.encryptedMessage.findMany({
      where,
      orderBy: { sequenceNumber: "asc" },
      skip,
      take: limit,
    }),
    prisma.encryptedMessage.count({ where }),
  ]);

  return apiSuccess({ messages }, requestId, {
    page,
    limit,
    total,
    hasMore: skip + messages.length < total,
  });
}

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) return apiError("CSRF_REJECTED", "Origin denied.", requestId, 403);
  if (!isDatabaseConfigured()) {
    return apiError("DATABASE_NOT_CONFIGURED", "PostgreSQL is not configured.", requestId, 503);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const parsed = encryptedMessageSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid encrypted message envelope.", requestId, 400, parsed.error.flatten());
  }

  // Enforce unique nonce replay protection
  const duplicate = await prisma.encryptedMessage.findUnique({
    where: { nonce: parsed.data.nonce },
  });
  if (duplicate) {
    return apiError("REPLAY_DETECTED", "Message nonce has already been used.", requestId, 409);
  }

  const senderDevice = await prisma.device.findFirst({
    where: { id: parsed.data.senderDeviceId, userId: user.id, trustStatus: { not: "REVOKED" } },
  });
  if (!senderDevice) {
    return apiError("INVALID_DEVICE", "Sender device is not authorized or has been revoked.", requestId, 403);
  }

  const message = await prisma.encryptedMessage.create({
    data: {
      conversationId: parsed.data.conversationId,
      senderUserId: user.id,
      senderDeviceId: senderDevice.id,
      recipientUserId: parsed.data.recipientUserId,
      recipientDeviceId: parsed.data.recipientDeviceId ?? null,
      keyVersion: parsed.data.keyVersion,
      algorithm: parsed.data.algorithm,
      ciphertext: parsed.data.ciphertext,
      iv: parsed.data.iv,
      senderEphemeralKey: parsed.data.senderEphemeralKey as object,
      signature: parsed.data.signature,
      sequenceNumber: parsed.data.sequenceNumber,
      nonce: parsed.data.nonce,
    },
  });

  return apiSuccess({ message }, requestId, { status: 201 });
}
