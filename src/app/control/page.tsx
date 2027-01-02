"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Smartphone,
  Laptop,
  Send,
  Volume2,
  Bell,
  ExternalLink,
  Vibrate,
  Cpu,
  Lock,
  Radio,
} from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Button, Card, PageHeader, Skeleton } from "@/components/ui/primitives";

type TargetDevice = "PHONE" | "LAPTOP";
type CommandAction =
  | "OPEN_URL"
  | "NOTIFY"
  | "SPEAK"
  | "VIBRATE"
  | "SYSTEM_STATUS"
  | "LOCK_SCREEN";

interface RemoteCommand {
  id: string;
  target: TargetDevice;
  action: CommandAction;
  payload: string;
  status: "PENDING" | "COMPLETED" | "FAILED";
  result?: string;
  createdAt: string;
}

function detectThisDevice(): TargetDevice {
  if (typeof navigator === "undefined") return "LAPTOP";
  return /android|iphone|ipad|mobile/i.test(navigator.userAgent) ? "PHONE" : "LAPTOP";
}

export default function ControlPage() {
  const [thisDevice, setThisDevice] = useState<TargetDevice>("LAPTOP");
  const [target, setTarget] = useState<TargetDevice>("PHONE");
  const [action, setAction] = useState<CommandAction>("NOTIFY");
  const [payload, setPayload] = useState("Hello from NEXORA Remote Agent!");
  const [commands, setCommands] = useState<RemoteCommand[]>([]);
  const [listening, setListening] = useState(true);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const detected = detectThisDevice();
    setThisDevice(detected);
    setTarget(detected === "PHONE" ? "LAPTOP" : "PHONE");
  }, []);

  const executeLocally = useCallback(async (cmd: RemoteCommand) => {
    let result = "Executed in browser";
    let status: "COMPLETED" | "FAILED" = "COMPLETED";

    try {
      if (cmd.action === "VIBRATE" && "vibrate" in navigator) {
        navigator.vibrate([250, 100, 250]);
        result = "Device vibrated";
      } else if (cmd.action === "SPEAK" && "speechSynthesis" in window) {
        const utter = new SpeechSynthesisUtterance(cmd.payload || "NEXORA alert");
        window.speechSynthesis.speak(utter);
        result = "Spoken aloud";
      } else if (cmd.action === "NOTIFY") {
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("NEXORA Agent", { body: cmd.payload });
        }
        result = "Notification displayed";
      } else if (cmd.action === "OPEN_URL" && cmd.payload) {
        window.open(cmd.payload, "_blank", "noopener,noreferrer");
        result = `Opened ${cmd.payload}`;
      } else if (cmd.action === "SYSTEM_STATUS") {
        const cores = navigator.hardwareConcurrency ?? "unknown";
        const online = navigator.onLine ? "online" : "offline";
        result = `${thisDevice} (${online}, ${cores} logical cores)`;
      } else if (cmd.action === "LOCK_SCREEN") {
        result = "Lock screen requires the local laptop companion script (scripts/laptop-agent.mjs).";
      }
    } catch (err) {
      status = "FAILED";
      result = err instanceof Error ? err.message : "Execution failed";
    }

    await fetch("/api/v1/device-commands", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: cmd.id, status, result }),
    });
  }, [thisDevice]);

  const fetchCommands = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/device-commands");
      const json = (await res.json()) as {
        ok: boolean;
        data?: { commands: RemoteCommand[] };
        error?: { message: string };
      };
      if (!json.ok) {
        setAuthError(json.error?.message ?? "Sign in to control your devices.");
        return;
      }
      setAuthError(null);
      const list = json.data?.commands ?? [];
      setCommands(list);

      if (listening) {
        const pendingForMe = list.filter(
          (c) => c.target === thisDevice && c.status === "PENDING"
        );
        for (const cmd of pendingForMe) {
          await executeLocally(cmd);
        }
      }
    } catch {
      // Ignore transient poll errors
    } finally {
      setLoading(false);
    }
  }, [executeLocally, listening, thisDevice]);

  useEffect(() => {
    void fetchCommands();
    const timer = setInterval(() => void fetchCommands(), 4000);
    return () => clearInterval(timer);
  }, [fetchCommands]);

  async function sendCommand(customAction?: CommandAction, customPayload?: string) {
    const act = customAction ?? action;
    const pay = customPayload ?? payload;
    setSending(true);

    // Optimistic UI entry
    const tempId = `temp_${Date.now()}`;
    const optimistic: RemoteCommand = {
      id: tempId,
      target,
      action: act,
      payload: pay,
      status: "PENDING",
      createdAt: new Date().toISOString(),
    };
    setCommands((prev) => [optimistic, ...prev]);

    try {
      const res = await fetch("/api/v1/device-commands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, action: act, payload: pay }),
      });
      if (!res.ok) {
        setCommands((prev) => prev.filter((c) => c.id !== tempId));
      } else {
        await fetchCommands();
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Phone & Laptop Control Agent"
        description="Send safe remote commands between your phone and laptop from any browser."
        actions={
          <Button
            size="sm"
            variant={listening ? "primary" : "secondary"}
            onClick={() => setListening((v) => !v)}
          >
            <Radio className="h-3.5 w-3.5" />
            {listening ? `Listening as ${thisDevice}` : "Listener Paused"}
          </Button>
        }
      />

      {authError ? (
        <Card className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div className="text-xs text-[var(--text-secondary)]">
            Sign in with the same account on both your <strong>Phone</strong> and{" "}
            <strong>Laptop</strong> to control them remotely.
          </div>
          <Link
            href="/auth"
            className="rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-medium text-white"
          >
            Sign In
          </Link>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Send Remote Command</h2>
            <Badge tone="blue">This device: {thisDevice}</Badge>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTarget("PHONE")}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition ${
                target === "PHONE"
                  ? "border-blue-500 bg-blue-500/15 text-blue-300"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              <Smartphone className="h-4 w-4" />
              Control Phone
            </button>
            <button
              type="button"
              onClick={() => setTarget("LAPTOP")}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition ${
                target === "LAPTOP"
                  ? "border-blue-500 bg-blue-500/15 text-blue-300"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              <Laptop className="h-4 w-4" />
              Control Laptop
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Button size="sm" variant="secondary" onClick={() => void sendCommand("NOTIFY", "Ping from NEXORA!")}>
              <Bell className="h-3.5 w-3.5" />
              Ping / Notify
            </Button>
            <Button size="sm" variant="secondary" onClick={() => void sendCommand("SPEAK", "Hello from your NEXORA agent")}>
              <Volume2 className="h-3.5 w-3.5" />
              Speak Aloud
            </Button>
            <Button size="sm" variant="secondary" onClick={() => void sendCommand("VIBRATE", "")}>
              <Vibrate className="h-3.5 w-3.5" />
              Vibrate Phone
            </Button>
            <Button size="sm" variant="secondary" onClick={() => void sendCommand("SYSTEM_STATUS", "")}>
              <Cpu className="h-3.5 w-3.5" />
              Check Status
            </Button>
            <Button size="sm" variant="secondary" onClick={() => void sendCommand("OPEN_URL", "https://nexora-ai.vercel.app")}>
              <ExternalLink className="h-3.5 w-3.5" />
              Open URL
            </Button>
            <Button size="sm" variant="secondary" onClick={() => void sendCommand("LOCK_SCREEN", "")}>
              <Lock className="h-3.5 w-3.5" />
              Lock Laptop
            </Button>
          </div>

          <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Custom Action
              </label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value as CommandAction)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              >
                <option value="NOTIFY">Send Notification</option>
                <option value="SPEAK">Speak Text Aloud</option>
                <option value="OPEN_URL">Open URL in Browser</option>
                <option value="VIBRATE">Vibrate Phone</option>
                <option value="SYSTEM_STATUS">Check Device Status</option>
                <option value="LOCK_SCREEN">Lock Laptop Screen</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Message or URL
              </label>
              <input
                type="text"
                value={payload}
                onChange={(e) => setPayload(e.target.value)}
                placeholder="Enter text or https://..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
              />
            </div>
            <Button disabled={sending} onClick={() => void sendCommand()} className="w-full">
              <Send className="h-4 w-4" />
              {sending ? "Sending…" : `Send to ${target}`}
            </Button>
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold">Recent Device Commands</h2>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : commands.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">
              No commands sent yet. Pick Phone or Laptop and tap any quick action.
            </p>
          ) : (
            <div className="max-h-[420px] space-y-2 overflow-y-auto">
              {commands.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">
                      {c.target} → {c.action}
                    </span>
                    <Badge
                      tone={
                        c.status === "COMPLETED"
                          ? "green"
                          : c.status === "FAILED"
                            ? "red"
                            : "amber"
                      }
                    >
                      {c.status}
                    </Badge>
                  </div>
                  {c.payload ? (
                    <div className="mt-1 truncate text-[var(--text-secondary)]">{c.payload}</div>
                  ) : null}
                  {c.result ? (
                    <div className="mt-1 text-[11px] text-emerald-400">Result: {c.result}</div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
