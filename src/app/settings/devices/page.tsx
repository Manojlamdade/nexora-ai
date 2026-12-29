"use client";

import React, { useEffect, useState } from "react";
import { KeyRound, ShieldCheck, Smartphone, Trash2, CheckCircle2, Ban } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Button, Card, PageHeader } from "@/components/ui/primitives";
import {
  formatSafetyNumber,
  generateDeviceKeyBundle,
} from "@/features/encryption/e2ee-webcrypto";
import {
  clearDeviceKeys,
  loadDeviceKeys,
  saveDeviceKeys,
  type StoredDeviceKeyRecord,
} from "@/features/encryption/key-store";

interface ServerDevice {
  id: string;
  name: string;
  platform: string;
  trustStatus: string;
  fingerprint: string;
  createdAt: string;
}

function detectPlatform(): "DESKTOP_WEB" | "ANDROID_WEB" | "ANDROID_TABLET_WEB" | "OTHER_WEB" {
  if (typeof navigator === "undefined") return "DESKTOP_WEB";
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("android")) {
    return ua.includes("mobile") ? "ANDROID_WEB" : "ANDROID_TABLET_WEB";
  }
  return "DESKTOP_WEB";
}

export default function DevicesPage() {
  const [record, setRecord] = useState<StoredDeviceKeyRecord | null>(null);
  const [devices, setDevices] = useState<ServerDevice[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function refreshServerDevices() {
    try {
      const res = await fetch("/api/v1/devices");
      const json = (await res.json()) as { ok: boolean; data?: { devices: ServerDevice[] } };
      if (json.ok && json.data) {
        setDevices(json.data.devices);
      }
    } catch {
      // Unauthenticated or offline
    }
  }

  useEffect(() => {
    loadDeviceKeys()
      .then((existing) => setRecord(existing))
      .catch(() => setStatus("IndexedDB keystore unavailable in this browser context."));
    void refreshServerDevices();
  }, []);

  async function handleGenerateKeys() {
    setBusy(true);
    setStatus(null);
    try {
      const bundle = await generateDeviceKeyBundle(false);
      const saved = await saveDeviceKeys(bundle, (record?.keyVersion ?? 0) + 1);
      setRecord(saved);

      // Register public keys on server if signed in (private keys never leave device)
      const regRes = await fetch("/api/v1/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${detectPlatform() === "ANDROID_WEB" ? "Android Browser" : "Web Browser"} (${new Date().toLocaleDateString()})`,
          platform: detectPlatform(),
          fingerprint: saved.fingerprint,
          identityPublicKeyJwk: saved.identityPublicJwk,
          agreementPublicKeyJwk: saved.agreementPublicJwk,
        }),
      });
      if (regRes.ok) {
        await refreshServerDevices();
        setStatus("Device keys generated in IndexedDB and public key registered to your account.");
      } else {
        setStatus("Device keys generated locally in IndexedDB. Sign in to sync public keys to your account.");
      }
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Failed to generate device keys.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeviceAction(deviceId: string, action: "verify" | "revoke") {
    const prevDevices = devices;
    const nextStatus = action === "verify" ? "VERIFIED" : "REVOKED";
    // Optimistic UI update with rollback on failure
    setDevices((cur) =>
      cur.map((d) => (d.id === deviceId ? { ...d, trustStatus: nextStatus } : d))
    );
    setBusy(true);
    try {
      const res = await fetch("/api/v1/devices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId, action }),
      });
      if (!res.ok) throw new Error("Failed");
      await refreshServerDevices();
    } catch {
      setDevices(prevDevices);
      setStatus(`Failed to ${action} device. Reverted change.`);
    } finally {
      setBusy(false);
    }
  }

  async function handleClearKeys() {
    setBusy(true);
    try {
      await clearDeviceKeys();
      setRecord(null);
      setStatus("Local device private keys erased from IndexedDB.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Devices & E2EE Keys"
        description="Generate, verify, rotate, and revoke device-bound Web Crypto keys. Private keys never leave this device."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-blue-400" />
              <h2 className="text-base font-semibold">This Browser Device</h2>
            </div>
            <Badge tone={record ? "green" : "amber"}>
              {record ? "KEYS ACTIVE" : "NOT INITIALIZED"}
            </Badge>
          </div>

          {record ? (
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-4 text-xs">
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span className="font-semibold">Key Version v{record.keyVersion} (Non-Extractable)</span>
              </div>
              <div>
                <div className="text-[var(--text-muted)]">Safety Number (Verify Out-of-Band)</div>
                <div className="mt-1 font-mono text-sm tracking-wider text-[var(--text-primary)]">
                  {formatSafetyNumber(record.fingerprint)}
                </div>
              </div>
              <div>
                <div className="text-[var(--text-muted)]">Identity Key Fingerprint (SHA-256)</div>
                <div className="mt-1 break-all font-mono text-[11px] text-[var(--text-secondary)]">
                  {record.fingerprint}
                </div>
              </div>
              <div className="text-[var(--text-muted)]">
                Created: {new Date(record.createdAt).toLocaleString()}
              </div>
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              No device keys are stored in IndexedDB yet. Generate a local key pair to enable
              client-side ECDH P-256 + HKDF-SHA256 + AES-256-GCM end-to-end encryption.
            </p>
          )}

          {status ? (
            <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-blue-300">
              {status}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void handleGenerateKeys()} disabled={busy}>
              <KeyRound className="h-4 w-4" />
              {record ? "Rotate Local Keys" : "Generate Device Keys"}
            </Button>
            {record ? (
              <Button variant="danger" onClick={() => void handleClearKeys()} disabled={busy}>
                <Trash2 className="h-4 w-4" />
                Erase Local Keys
              </Button>
            ) : null}
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <h2 className="text-base font-semibold">Registered Account Devices</h2>
          </div>
          {devices.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">
              Sign in and generate device keys to view and manage trusted desktop and Android devices.
            </p>
          ) : (
            <div className="space-y-2.5">
              {devices.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="font-semibold">{d.name}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {d.platform} • {d.fingerprint.slice(0, 16)}…
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        d.trustStatus === "VERIFIED"
                          ? "green"
                          : d.trustStatus === "REVOKED"
                            ? "red"
                            : "amber"
                      }
                    >
                      {d.trustStatus}
                    </Badge>
                    {d.trustStatus === "PENDING_VERIFICATION" ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busy}
                        onClick={() => void handleDeviceAction(d.id, "verify")}
                      >
                        Verify
                      </Button>
                    ) : null}
                    {d.trustStatus !== "REVOKED" ? (
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busy}
                        onClick={() => void handleDeviceAction(d.id, "revoke")}
                      >
                        <Ban className="h-3 w-3" />
                        Revoke
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
