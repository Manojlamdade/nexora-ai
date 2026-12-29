"use client";

import React, { useState } from "react";
import { Play, ShieldAlert, CheckCircle2, Lock, Cpu, Clock } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Button, Card, PageHeader, Skeleton } from "@/components/ui/primitives";
import { AGENT_REGISTRY } from "@/server/agents/registry";
import type { AIModelDefinition, ExecutionMode, PrivacyMode, ProviderSlug } from "@/types";
import type { OrchestrationOutcome } from "@/server/orchestration/engine";

const PROVIDER_MODELS: Record<ProviderSlug, Array<Pick<AIModelDefinition, "id" | "name">>> = {
  "local-deterministic": [{ id: "nexora-local-v1", name: "NEXORA Local v1" }],
  ollama: [
    { id: "llama3.2", name: "Llama 3.2" },
    { id: "llama3.3", name: "Llama 3.3 70B" },
    { id: "qwen2.5-coder", name: "Qwen 2.5 Coder" },
    { id: "deepseek-r1", name: "DeepSeek R1" },
  ],
  gemini: [
    { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash" },
    { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro" },
    { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash" },
  ],
  openai: [
    { id: "gpt-4o-mini", name: "GPT-4o mini" },
    { id: "gpt-4o", name: "GPT-4o" },
    { id: "o3-mini", name: "OpenAI o3-mini" },
  ],
  anthropic: [
    { id: "claude-3-7-sonnet-latest", name: "Claude 3.7 Sonnet" },
    { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet" },
    { id: "claude-3-5-haiku-latest", name: "Claude 3.5 Haiku" },
  ],
};

export default function WorkspacePage() {
  const [title, setTitle] = useState("Design secure API architecture");
  const [prompt, setPrompt] = useState(
    "Analyze requirements for a secure multi-agent Next.js API with E2EE boundaries, automated QA tests, and OWASP security recommendations."
  );
  const [privacyMode, setPrivacyMode] = useState<PrivacyMode>("LOCAL_AI_ONLY");
  const [executionMode, setExecutionMode] = useState<ExecutionMode>("PARALLEL");
  const [providerSlug, setProviderSlug] = useState<ProviderSlug>("local-deterministic");
  const [model, setModel] = useState<string>("nexora-local-v1");
  const [selectedAgents, setSelectedAgents] = useState<string[]>([]);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<OrchestrationOutcome | null>(null);

  const specialists = AGENT_REGISTRY.filter((a) => a.slug !== "master-orchestrator");
  const isCloud = providerSlug === "openai" || providerSlug === "anthropic" || providerSlug === "gemini";

  function toggleAgent(slug: string) {
    setSelectedAgents((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  }

  async function runTask(e: React.FormEvent) {
    e.preventDefault();
    setRunning(true);
    setError(null);
    setOutcome(null);
    try {
      const res = await fetch("/api/v1/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          prompt,
          privacyMode,
          executionMode,
          providerSlug,
          model,
          selectedAgents: selectedAgents.length > 0 ? selectedAgents : undefined,
          consentConfirmed,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: OrchestrationOutcome;
        error?: { message: string };
      };
      if (json.data) {
        setOutcome(json.data);
      } else if (!json.ok) {
        setError(json.error?.message ?? "Task execution failed.");
      }
    } catch {
      setError("Failed to contact /api/v1/tasks.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="AI Workspace"
        description="Execute live multi-agent orchestration via the Master Orchestrator with strict privacy controls."
      />

      <div className="grid gap-6 xl:grid-cols-5">
        <form onSubmit={runTask} className="space-y-4 xl:col-span-2">
          <Card className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Task Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Objective Prompt
              </label>
              <textarea
                rows={4}
                required
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Privacy Mode
                </label>
                <select
                  value={privacyMode}
                  onChange={(e) => setPrivacyMode(e.target.value as PrivacyMode)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                >
                  <option value="LOCAL_AI_ONLY">Local AI Only</option>
                  <option value="PRIVATE_E2EE">Private E2EE (Blocks Cloud)</option>
                  <option value="CLOUD_AI_CONSENTED">Cloud AI Consented</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Execution Mode
                </label>
                <select
                  value={executionMode}
                  onChange={(e) => setExecutionMode(e.target.value as ExecutionMode)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                >
                  <option value="PARALLEL">Parallel (Concurrent)</option>
                  <option value="SEQUENTIAL">Sequential (Chained Context)</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  AI Provider
                </label>
                <select
                  value={providerSlug}
                  onChange={(e) => {
                    const next = e.target.value as ProviderSlug;
                    setProviderSlug(next);
                    setModel(PROVIDER_MODELS[next][0]?.id ?? "");
                  }}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                >
                  <option value="local-deterministic">NEXORA Local Engine (Zero-Egress)</option>
                  <option value="ollama">Ollama (Self-Hosted)</option>
                  <option value="gemini">Google Gemini (Cloud)</option>
                  <option value="openai">OpenAI (Cloud)</option>
                  <option value="anthropic">Anthropic Claude (Cloud)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Model
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                >
                  {PROVIDER_MODELS[providerSlug].map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {isCloud ? (
              <label className="flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs">
                <input
                  type="checkbox"
                  checked={consentConfirmed}
                  onChange={(e) => setConsentConfirmed(e.target.checked)}
                  className="mt-0.5 accent-amber-500"
                />
                <span>
                  I explicitly consent to sending this plaintext prompt to{" "}
                  <strong>{providerSlug}</strong>. Cloud AI processing is NOT end-to-end encrypted.
                </span>
              </label>
            ) : null}

            <div>
              <div className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
                Specialist Agents (optional — auto-selected if empty)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {specialists.map((a) => {
                  const active = selectedAgents.includes(a.slug);
                  return (
                    <button
                      type="button"
                      key={a.slug}
                      onClick={() => toggleAgent(a.slug)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                        active
                          ? "border-blue-500 bg-blue-500/20 text-blue-300"
                          : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-blue-500/40"
                      }`}
                    >
                      {a.name.replace(" Agent", "")}
                    </button>
                  );
                })}
              </div>
            </div>

            {error ? (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
                {error}
              </div>
            ) : null}

            <Button type="submit" disabled={running} className="w-full">
              <Play className="h-4 w-4" />
              {running ? "Orchestrating Agents…" : "Run Orchestration"}
            </Button>
          </Card>
        </form>

        {/* Live Output Panel */}
        <div className="space-y-4 xl:col-span-3">
          {running && !outcome ? (
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-blue-400">
                  Orchestrating {title}…
                </span>
                <Badge tone="blue">{executionMode}</Badge>
              </div>
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-16 w-full" />
            </Card>
          ) : !outcome ? (
            <Card className="flex min-h-[340px] flex-col items-center justify-center text-center">
              <Cpu className="h-10 w-10 text-blue-400/70" />
              <h2 className="mt-3 text-base font-semibold">Ready for Orchestration</h2>
              <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
                Submit a task to watch the Master Orchestrator screen security, build a DAG
                execution plan, delegate to specialist agents, and synthesize results.
              </p>
            </Card>
          ) : (
            <>
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {outcome.status === "COMPLETED" ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    ) : outcome.status === "AWAITING_CONSENT" ? (
                      <Lock className="h-5 w-5 text-amber-400" />
                    ) : (
                      <ShieldAlert className="h-5 w-5 text-rose-400" />
                    )}
                    <h2 className="text-base font-semibold">{outcome.status}</h2>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="blue">{outcome.plan.classification}</Badge>
                    <Badge tone="violet">{outcome.plan.executionMode}</Badge>
                    <Badge tone="neutral">
                      <Clock className="h-3 w-3" />
                      {outcome.totalLatencyMs}ms
                    </Badge>
                    <Badge tone="neutral">{outcome.totalTokens} tokens</Badge>
                  </div>
                </div>

                <p className="mt-3 text-xs text-[var(--text-secondary)]">{outcome.plan.reasoning}</p>

                <pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs leading-relaxed text-[var(--text-primary)]">
                  {outcome.finalSummary}
                </pre>
              </Card>

              <Card>
                <h3 className="mb-3 text-sm font-semibold">Execution Event Trace</h3>
                <div className="space-y-2">
                  {outcome.events.map((ev, i) => (
                    <div
                      key={`${ev.type}-${i}`}
                      className="flex items-start justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-[10px] text-blue-400">{ev.type}</span>
                        <p className="mt-0.5 text-[var(--text-secondary)]">{ev.message}</p>
                      </div>
                      {ev.agentSlug ? <Badge tone="neutral">{ev.agentSlug}</Badge> : null}
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
