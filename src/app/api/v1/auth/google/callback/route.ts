import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getEnv, isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";
import { safeEqualStrings } from "@/lib/security/crypto-server";
import { attachSessionCookie, createSession } from "@/lib/security/session";
import { getClientIp } from "@/lib/security/api-helpers";
import { GOOGLE_OAUTH_STATE_COOKIE } from "../route";

export async function GET(req: NextRequest) {
  const env = getEnv();
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const cookieState = req.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)?.value;

  const fail = (reason: string) => {
    const res = NextResponse.redirect(
      new URL(`/auth?error=${encodeURIComponent(reason)}`, req.nextUrl.origin)
    );
    res.cookies.delete(GOOGLE_OAUTH_STATE_COOKIE);
    return res;
  };

  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return fail("google_not_configured");
  }
  if (!isDatabaseConfigured()) {
    return fail("database_not_configured");
  }
  if (!code || !state || !cookieState || !safeEqualStrings(state, cookieState)) {
    return fail("invalid_oauth_state");
  }

  try {
    const callbackUrl = `${req.nextUrl.origin}/api/v1/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: callbackUrl,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return fail("google_token_exchange_failed");
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return fail("missing_access_token");
    }

    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!userInfoRes.ok) {
      return fail("google_userinfo_failed");
    }

    const profile = (await userInfoRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    if (!profile.email || !profile.email_verified) {
      return fail("google_email_unverified");
    }

    const email = profile.email.toLowerCase().trim();
    const displayName = profile.name?.trim() || email.split("@")[0] || "User";
    const ipAddress = getClientIp(req);
    const userAgent = req.headers.get("user-agent") ?? undefined;

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Non-scrypt marker ensures password login cannot be used unless a password is set.
      const oauthMarker = `oauth:google:${crypto.randomBytes(24).toString("hex")}`;
      user = await prisma.user.create({
        data: {
          email,
          passwordHash: oauthMarker,
          emailVerifiedAt: new Date(),
          lastLoginAt: new Date(),
          profile: {
            create: {
              displayName,
              avatarUrl: profile.picture ?? null,
              defaultPrivacyMode: "PRIVATE_E2EE",
            },
          },
          notifications: {
            create: {
              title: "Welcome to NEXORA AI",
              body: "Signed in with Google. Register this browser device to enable E2EE.",
              severity: "INFO",
              category: "ONBOARDING",
              linkUrl: "/settings/devices",
            },
          },
        },
      });
    } else {
      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date(), emailVerifiedAt: user.emailVerifiedAt ?? new Date() },
      });
    }

    await prisma.auditEvent.create({
      data: {
        userId: user.id,
        actorType: "USER",
        actorId: user.id,
        action: "AUTH_GOOGLE_LOGIN",
        resourceType: "Session",
        outcome: "SUCCESS",
        ipAddress,
      },
    });

    const session = await createSession(user.id, {
      ipAddress,
      userAgent,
      mfaVerified: false,
    });

    const res = NextResponse.redirect(new URL("/dashboard", req.nextUrl.origin));
    res.cookies.delete(GOOGLE_OAUTH_STATE_COOKIE);
    attachSessionCookie(res, session.token, session.expiresAt);
    return res;
  } catch {
    return fail("google_auth_error");
  }
}
