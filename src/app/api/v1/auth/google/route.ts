import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { generateOpaqueToken } from "@/lib/security/crypto-server";

export const GOOGLE_OAUTH_STATE_COOKIE = "nexora_google_oauth_state";

export async function GET(req: NextRequest) {
  const env = getEnv();
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    const redirectUrl = new URL("/auth?error=google_not_configured", req.nextUrl.origin);
    return NextResponse.redirect(redirectUrl);
  }

  const state = generateOpaqueToken(24);
  const callbackUrl = `${req.nextUrl.origin}/api/v1/auth/google/callback`;

  const googleUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleUrl.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  googleUrl.searchParams.set("redirect_uri", callbackUrl);
  googleUrl.searchParams.set("response_type", "code");
  googleUrl.searchParams.set("scope", "openid email profile");
  googleUrl.searchParams.set("state", state);
  googleUrl.searchParams.set("access_type", "online");
  googleUrl.searchParams.set("prompt", "select_account");

  const res = NextResponse.redirect(googleUrl);
  res.cookies.set(GOOGLE_OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: env.NODE_ENV === "production" || env.COOKIE_SECURE === true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return res;
}
