import Link from "next/link";
import { Bot, ShieldCheck, Activity, Lock, ArrowRight, Cpu } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";
import { AGENT_REGISTRY } from "@/server/agents/registry";
import { listConfiguredProviders } from "@/lib/ai-providers";
import { isDatabaseConfigured } from "@/lib/env";

export default function DashboardPage() {
  const providers = listConfiguredProviders();
  const dbReady = isDatabaseConfigured();
  const configuredProviders = providers.filter((p) => p.configured).length;

  return (
    <AppShell>
      <PageHeader
        title="Command Center"
        description="Real-time status across NEXORA AI agents, privacy boundaries, and provider readiness."
        actions={
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-medium text-white hover:from-blue-500 hover:to-violet-500"
          >
            Run Multi-Agent Task
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Registered Agents</span>
            <Bot className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-bold">{AGENT_REGISTRY.length}</div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">Master + 7 specialists ready</div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">AI Providers Ready</span>
            <Cpu className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 text-2xl font-bold">
            {configuredProviders} / {providers.length}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">Local Engine always active</div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">PostgreSQL Storage</span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-lg font-bold">{dbReady ? "Connected" : "Config Needed"}</span>
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">
            {dbReady ? "Prisma ORM active" : "Set DATABASE_URL in .env.local"}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">E2EE Protocol</span>
            <Lock className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-lg font-bold">AES-256-GCM</div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">ECDH P-256 + ECDSA verified</div>
        </Card>
      </div>

      {/* Main Content Split */}
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Agent Fleet</h2>
            <Link href="/agents" className="text-xs font-medium text-blue-400 hover:underline">
              View Directory
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {AGENT_REGISTRY.map((agent) => (
              <div
                key={agent.id}
                className="flex flex-col gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: agent.accentColor }}
                    />
                    <span className="truncate text-sm font-semibold">{agent.name}</span>
                  </div>
                  <Badge tone="green">IDLE</Badge>
                </div>
                <p className="truncate text-xs text-[var(--text-muted)]">{agent.role}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <Badge tone="neutral">Timeout {Math.round(agent.defaultTimeoutMs / 1000)}s</Badge>
                  <Badge tone="neutral">Retries {agent.maxRetries}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <h2 className="text-base font-semibold">Security Posture</h2>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-[var(--text-secondary)]">
              <li>• Explicit consent gate active for cloud AI providers</li>
              <li>• Zero-egress local deterministic fallback enabled</li>
              <li>• Prompt-injection & recursion depth guardrails active</li>
              <li>• Service Worker excludes API responses & key storage</li>
            </ul>
            <Link
              href="/settings/security"
              className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:underline"
            >
              Open Security Center
              <ArrowRight className="h-3 w-3" />
            </Link>
          </Card>

          <Card>
            <h2 className="text-base font-semibold">Quick Actions</h2>
            <div className="mt-3 grid gap-2">
              <Link
                href="/settings/devices"
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium hover:border-blue-500/50"
              >
                Register Browser E2EE Device Keys
              </Link>
              <Link
                href="/agents/control"
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium hover:border-blue-500/50"
              >
                Inspect Multi-Agent Control Center
              </Link>
              <Link
                href="/settings/models"
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium hover:border-blue-500/50"
              >
                Configure AI Providers & Fallback
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
