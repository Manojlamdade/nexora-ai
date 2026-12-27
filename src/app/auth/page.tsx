"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, ArrowLeft, KeyRound, LogOut, CheckCircle2 } from "lucide-react";
import { Button, Card, Badge } from "@/components/ui/primitives";

interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: string;
  mfaEnabled: boolean;
}

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<{ kind: "idle" | "error" | "ok"; message: string }>({
    kind: "idle",
    message: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthErr = params.get("error");
    if (oauthErr === "google_not_configured") {
      setStatus({
        kind: "error",
        message: "Google OAuth is not configured yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local or sign in with email & password.",
      });
    } else if (oauthErr) {
      setStatus({
        kind: "error",
        message: `Google sign-in failed (${oauthErr.replace(/_/g, " ")}).`,
      });
    }

    fetch("/api/v1/auth")
      .then((r) => r.json())
      .then((json: { ok: boolean; data?: { authenticated: boolean; user: AuthUser | null } }) => {
        if (json.ok && json.data?.authenticated && json.data.user) {
          setCurrentUser(json.data.user);
        }
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus({ kind: "idle", message: "" });
    try {
      const res = await fetch("/api/v1/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: mode,
          email,
          password,
          ...(mode === "register" ? { displayName } : {}),
          ...(totpCode ? { totpCode } : {}),
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { user?: AuthUser };
        error?: { message: string };
      };
      if (!json.ok) {
        setStatus({ kind: "error", message: json.error?.message ?? "Authentication failed." });
      } else if (json.data?.user) {
        setCurrentUser(json.data.user);
        setStatus({
          kind: "ok",
          message: `Signed in as ${json.data.user.email}. Redirecting to Dashboard…`,
        });
        router.push("/dashboard");
      }
    } catch {
      setStatus({ kind: "error", message: "Network error reaching /api/v1/auth." });
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/v1/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
      setCurrentUser(null);
      setStatus({ kind: "ok", message: "Signed out cleanly." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-app)] p-4">
      <div className="w-full max-w-md">
        <Link
          href="/dashboard"
          className="mb-4 inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>

        <Card className="p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 font-bold text-white">
              N
            </div>
            <div>
              <h1 className="text-lg font-semibold">NEXORA AI Account</h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Email &amp; Password • Google OAuth • TOTP MFA
              </p>
            </div>
          </div>

          {currentUser ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
                <div className="flex items-center gap-2 font-semibold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Signed In
                </div>
                <div className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                  {currentUser.displayName}
                </div>
                <div className="text-[var(--text-secondary)]">{currentUser.email}</div>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/dashboard"
                  className="flex-1 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-center text-sm font-medium text-white"
                >
                  Open Dashboard
                </Link>
                <Button variant="secondary" onClick={() => void handleLogout()} disabled={loading}>
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Google OAuth Button */}
              <a
                href="/api/v1/auth/google"
                className="mb-4 flex w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition hover:border-blue-500/50"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                Continue with Google
              </a>

              <div className="relative my-4 flex items-center justify-center">
                <div className="w-full border-t border-[var(--border-subtle)]" />
                <span className="bg-[var(--bg-surface)] px-3 text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  or email
                </span>
              </div>

              <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className={`rounded-lg py-2 text-xs font-medium transition ${
                    mode === "login"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setMode("register")}
                  className={`rounded-lg py-2 text-xs font-medium transition ${
                    mode === "register"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === "register" ? (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      Display Name
                    </label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                      placeholder="Alex Mercer"
                    />
                  </div>
                ) : null}

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    placeholder="you@example.com"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    placeholder="Min 10 chars, upper/lower/number"
                  />
                </div>

                {mode === "login" ? (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                      MFA Authenticator Code (optional if enabled)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm tracking-widest focus:border-blue-500 focus:outline-none"
                      placeholder="000000"
                    />
                  </div>
                ) : null}

                {status.kind !== "idle" ? (
                  <div
                    className={`rounded-xl border px-3 py-2 text-xs ${
                      status.kind === "error"
                        ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
                        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    }`}
                  >
                    {status.message}
                  </div>
                ) : null}

                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? "Processing…" : mode === "login" ? "Sign In Securely" : "Create Account"}
                </Button>
              </form>
            </>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
            <Badge tone="green">
              <ShieldCheck className="h-3 w-3" />
              CSRF &amp; Rate-Limited
            </Badge>
            <Badge tone="blue">
              <KeyRound className="h-3 w-3" />
              Passkey-Ready Schema
            </Badge>
          </div>
        </Card>
      </div>
    </div>
  );
}
