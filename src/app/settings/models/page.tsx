import { Sparkles, Server, Cloud } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";
import { listConfiguredProviders } from "@/lib/ai-providers";

export default function ModelSettingsPage() {
  const providers = listConfiguredProviders();

  return (
    <AppShell>
      <PageHeader
        title="AI Model Settings"
        description="Provider-independent AI model catalog with server-side API keys, fallback routing, and transparent pricing."
      />
      <div className="space-y-6">
        {providers.map((p) => (
          <Card key={p.slug} className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                {p.isLocal ? (
                  <Server className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Cloud className="h-4 w-4 text-blue-400" />
                )}
                <h2 className="text-base font-semibold">{p.name}</h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge tone={p.isLocal ? "green" : "amber"}>
                  {p.isLocal ? "Local / Zero-Egress" : "Cloud Provider"}
                </Badge>
                <Badge tone={p.configured ? "green" : "neutral"}>
                  {p.configured ? "CONFIGURED" : "KEY NOT SET"}
                </Badge>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {p.dataPolicyNote}
            </p>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {p.models.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--text-primary)]">{m.name}</span>
                    <Badge tone={m.tier === "reasoning" ? "violet" : m.tier === "local" ? "green" : "blue"}>
                      {m.tier}
                    </Badge>
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">{m.id}</div>
                  <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">{m.description}</p>
                  <div className="mt-2 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[10px] text-[var(--text-muted)]">
                    <span>{(m.contextWindow / 1000).toLocaleString()}k ctx</span>
                    <span>
                      ${m.costPer1kInputUsd}/1k in • ${m.costPer1kOutputUsd}/1k out
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-6 flex items-start gap-2.5 text-xs text-[var(--text-secondary)]">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
        <p>
          API keys are read strictly server-side from environment variables (<code>OPENAI_API_KEY</code>,{" "}
          <code>ANTHROPIC_API_KEY</code>, <code>GEMINI_API_KEY</code>, <code>OLLAMA_BASE_URL</code>)
          and automatically fall back to the zero-egress NEXORA Local Engine when unconfigured.
        </p>
      </Card>
    </AppShell>
  );
}
