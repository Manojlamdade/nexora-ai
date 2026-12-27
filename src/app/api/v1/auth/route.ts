import { NextRequest } from "next/server";
import {
  apiError,
  apiSuccess,
  enforceRateLimit,
  getClientIp,
  getRequestId,
  verifySameOriginCsrf,
} from "@/lib/security/api-helpers";
import {
  decryptServerSecret,
  encryptServerSecret,
  generateTotpSecret,
  hashPassword,
  verifyPassword,
  verifyTotpCode,
} from "@/lib/security/crypto-server";
import {
  attachSessionCookie,
  clearSessionCookie,
  createSession,
  getCurrentUser,
} from "@/lib/security/session";
import { getEnv, isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";
import { loginSchema, registerSchema } from "@/lib/validation/schemas";
import { logger } from "@/lib/logging/logger";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  const user = await getCurrentUser();
  return apiSuccess(
    {
      authenticated: Boolean(user),
      user,
      databaseConfigured: isDatabaseConfigured(),
    },
    requestId
  );
}

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) {
    return apiError("CSRF_REJECTED", "Cross-origin state-changing request rejected.", requestId, 403);
  }
  const rl = enforceRateLimit(req, "auth", 20);
  if (!rl.allowed) {
    return apiError("RATE_LIMITED", "Too many authentication attempts. Try again shortly.", requestId, 429);
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return apiError("INVALID_JSON", "Request body must be valid JSON.", requestId, 400);
  }

  const action = String(body.action ?? "login");

  if (action === "logout") {
    const user = await getCurrentUser();
    if (user && isDatabaseConfigured()) {
      await prisma.session.update({
        where: { id: user.sessionId },
        data: { revokedAt: new Date() },
      });
    }
    const res = apiSuccess({ loggedOut: true }, requestId);
    clearSessionCookie(res);
    return res;
  }

  if (!isDatabaseConfigured()) {
    return apiError(
      "DATABASE_NOT_CONFIGURED",
      "PostgreSQL DATABASE_URL is not configured yet. Configure it in .env.local or Vercel Environment Variables to enable persistent accounts.",
      requestId,
      503
    );
  }

  const ipAddress = getClientIp(req);
  const userAgent = req.headers.get("user-agent") ?? undefined;

  if (action === "register") {
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid registration details.", requestId, 400, parsed.error.flatten());
    }
    const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (existing) {
      return apiError("EMAIL_IN_USE", "An account with this email already exists.", requestId, 409);
    }

    const passwordHash = hashPassword(parsed.data.password);
    const created = await prisma.user.create({
      data: {
        email: parsed.data.email,
        passwordHash,
        profile: {
          create: {
            displayName: parsed.data.displayName,
            defaultPrivacyMode: "PRIVATE_E2EE",
          },
        },
        notifications: {
          create: {
            title: "Welcome to NEXORA AI",
            body: "Register this browser device to enable End-to-End Encryption and configure MFA in Security Center.",
            severity: "INFO",
            category: "ONBOARDING",
            linkUrl: "/settings/devices",
          },
        },
      },
      include: { profile: true },
    });

    await prisma.auditEvent.create({
      data: {
        userId: created.id,
        actorType: "USER",
        actorId: created.id,
        action: "AUTH_REGISTER",
        resourceType: "User",
        resourceId: created.id,
        outcome: "SUCCESS",
        ipAddress,
      },
    });

    const session = await createSession(created.id, { ipAddress, userAgent, mfaVerified: false });
    const res = apiSuccess(
      {
        user: {
          id: created.id,
          email: created.email,
          role: created.role,
          displayName: created.profile?.displayName ?? parsed.data.displayName,
          mfaEnabled: false,
        },
      },
      requestId,
      { status: 201 }
    );
    attachSessionCookie(res, session.token, session.expiresAt);
    logger.info("User registered", { userId: created.id, requestId });
    return res;
  }

  if (action === "login") {
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid login credentials format.", requestId, 400);
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      include: { profile: true },
    });

    if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return apiError("INVALID_CREDENTIALS", "Invalid email or password.", requestId, 401);
    }

    let mfaVerified = false;
    if (user.mfaEnabled && user.mfaSecretEnc) {
      if (!parsed.data.totpCode) {
        return apiError("MFA_REQUIRED", "A 6-digit authenticator code is required.", requestId, 401);
      }
      const secret = decryptServerSecret(user.mfaSecretEnc, getEnv().AUTH_SESSION_SECRET);
      if (!verifyTotpCode(secret, parsed.data.totpCode)) {
        return apiError("INVALID_MFA_CODE", "Invalid authenticator code.", requestId, 401);
      }
      mfaVerified = true;
    }

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await prisma.auditEvent.create({
      data: {
        userId: user.id,
        actorType: "USER",
        actorId: user.id,
        action: "AUTH_LOGIN",
        resourceType: "Session",
        outcome: "SUCCESS",
        ipAddress,
      },
    });

    const session = await createSession(user.id, { ipAddress, userAgent, mfaVerified });
    const res = apiSuccess(
      {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          displayName: user.profile?.displayName ?? user.email,
          mfaEnabled: user.mfaEnabled,
        },
      },
      requestId
    );
    attachSessionCookie(res, session.token, session.expiresAt);
    return res;
  }

  if (action === "mfa-setup") {
    const current = await getCurrentUser();
    if (!current) return apiError("UNAUTHORIZED", "Sign in required.", requestId, 401);
    const secret = generateTotpSecret();
    const enc = encryptServerSecret(secret, getEnv().AUTH_SESSION_SECRET);
    await prisma.user.update({ where: { id: current.id }, data: { mfaSecretEnc: enc } });
    const otpauthUrl = `otpauth://totp/NEXORA%20AI:${encodeURIComponent(current.email)}?secret=${secret}&issuer=NEXORA%20AI`;
    return apiSuccess({ secret, otpauthUrl }, requestId);
  }

  if (action === "mfa-verify") {
    const current = await getCurrentUser();
    if (!current) return apiError("UNAUTHORIZED", "Sign in required.", requestId, 401);
    const code = String(body.totpCode ?? "");
    const dbUser = await prisma.user.findUnique({ where: { id: current.id } });
    if (!dbUser?.mfaSecretEnc) {
      return apiError("MFA_NOT_INITIALIZED", "Start MFA setup first.", requestId, 400);
    }
    const secret = decryptServerSecret(dbUser.mfaSecretEnc, getEnv().AUTH_SESSION_SECRET);
    if (!verifyTotpCode(secret, code)) {
      return apiError("INVALID_MFA_CODE", "Verification code is invalid.", requestId, 400);
    }
    await prisma.user.update({ where: { id: current.id }, data: { mfaEnabled: true } });
    await prisma.auditEvent.create({
      data: {
        userId: current.id,
        actorType: "USER",
        actorId: current.id,
        action: "MFA_ENABLED",
        resourceType: "User",
        resourceId: current.id,
        outcome: "SUCCESS",
        ipAddress,
      },
    });
    return apiSuccess({ mfaEnabled: true }, requestId);
  }

  return apiError("UNSUPPORTED_ACTION", `Unsupported auth action: ${action}`, requestId, 400);
}
