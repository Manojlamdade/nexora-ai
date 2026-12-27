"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { User, ShieldCheck, Save } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Button, Card, PageHeader } from "@/components/ui/primitives";

export default function ProfilePage() {
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [defaultPrivacyMode, setDefaultPrivacyMode] = useState("PRIVATE_E2EE");
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/v1/users")
      .then((r) => r.json())
      .then(
        (json: {
          ok: boolean;
          data?: {
            user: { email: string; displayName: string };
            profile?: {
              displayName?: string;
              bio?: string | null;
              timezone?: string;
              defaultPrivacyMode?: string;
            } | null;
          };
        }) => {
          if (json.ok && json.data) {
            setSignedIn(true);
            setEmail(json.data.user.email);
            setDisplayName(json.data.profile?.displayName ?? json.data.user.displayName);
            setBio(json.data.profile?.bio ?? "");
            setTimezone(json.data.profile?.timezone ?? "UTC");
            setDefaultPrivacyMode(json.data.profile?.defaultPrivacyMode ?? "PRIVATE_E2EE");
          }
        }
      )
      .catch(() => {});
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/v1/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          bio,
          timezone,
          defaultPrivacyMode,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: { message: string } };
      setMessage(json.ok ? "Profile saved to PostgreSQL." : (json.error?.message ?? "Save failed."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="User Profile"
        description="Manage your NEXORA AI account identity, default privacy mode, and timezone."
      />
      <Card className="max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600/20 to-violet-600/20 text-blue-400">
            <User className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-semibold">{signedIn ? email : "Guest Session"}</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {signedIn
                ? "Authenticated PostgreSQL profile"
                : "Sign in with Email/Password or Google to manage your profile."}
            </p>
          </div>
        </div>

        {!signedIn ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge tone="green">
                <ShieldCheck className="h-3 w-3" />
                Default Mode: PRIVATE_E2EE
              </Badge>
            </div>
            <Link
              href="/auth"
              className="inline-flex rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-medium text-white"
            >
              Sign In / Create Account
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Timezone
                </label>
                <input
                  type="text"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Default Privacy Mode
                </label>
                <select
                  value={defaultPrivacyMode}
                  onChange={(e) => setDefaultPrivacyMode(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                >
                  <option value="PRIVATE_E2EE">PRIVATE_E2EE</option>
                  <option value="LOCAL_AI_ONLY">LOCAL_AI_ONLY</option>
                  <option value="CLOUD_AI_CONSENTED">CLOUD_AI_CONSENTED</option>
                </select>
              </div>
            </div>
            {message ? <p className="text-xs text-blue-400">{message}</p> : null}
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving…" : "Save Profile"}
            </Button>
          </form>
        )}
      </Card>
    </AppShell>
  );
}
