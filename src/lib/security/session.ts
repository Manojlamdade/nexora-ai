import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { AuthenticatedUser, UserRole } from "@/types";
import { getEnv, isDatabaseConfigured } from "../env";
import { prisma } from "../database/prisma";
import { generateOpaqueToken, sha256Hex } from "./crypto-server";

export const SESSION_COOKIE_NAME = "nexora_session";

export async function createSession(
  userId: string,
  options?: { deviceId?: string | null; ipAddress?: string; userAgent?: string; mfaVerified?: boolean }
): Promise<{ token: string; sessionId: string; expiresAt: Date }> {
  const env = getEnv();
  const token = generateOpaqueToken(32);
  const tokenHash = sha256Hex(token);
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 3600 * 1000);

  const session = await prisma.session.create({
    data: {
      userId,
      deviceId: options?.deviceId ?? null,
      tokenHash,
      ipAddress: options?.ipAddress ?? null,
      userAgent: options?.userAgent?.slice(0, 512) ?? null,
      mfaVerified: options?.mfaVerified ?? false,
      expiresAt,
    },
  });

  return { token, sessionId: session.id, expiresAt };
}

export function attachSessionCookie(res: NextResponse, token: string, expiresAt: Date): void {
  const env = getEnv();
  const secure = env.NODE_ENV === "production" || env.COOKIE_SECURE === true;
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  if (!isDatabaseConfigured()) return null;

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken || rawToken.length < 20) return null;

  try {
    const tokenHash = sha256Hex(rawToken);
    const session = await prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: { profile: true },
        },
      },
    });

    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      return null;
    }
    if (!session.user.isActive) return null;

    return {
      id: session.user.id,
      email: session.user.email,
      role: session.user.role as UserRole,
      displayName: session.user.profile?.displayName ?? session.user.email.split("@")[0] ?? "User",
      mfaEnabled: session.user.mfaEnabled,
      sessionId: session.id,
      deviceId: session.deviceId,
    };
  } catch {
    return null;
  }
}

export function hasRequiredRole(userRole: UserRole, required: UserRole[]): boolean {
  return required.includes(userRole);
}
