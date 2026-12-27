import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";
import { AGENT_REGISTRY } from "@/server/agents/registry";

export default function AgentDirectoryPage() {
  return (
    <AppShell>
      <PageHeader
        title="Agent Directory"
        description="Inspect all 8 NEXORA AI agents, their capabilities, least-privilege permissions, timeouts, and retry policies."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {AGENT_REGISTRY.map((agent) => (
          <Card key={agent.id} className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: agent.accentColor }}
                  />
                  <h2 className="truncate text-base font-semibold">{agent.name}</h2>
                </div>
                <p className="mt-0.5 text-xs font-medium text-[var(--text-muted)]">{agent.role}</p>
              </div>
              <Badge tone="green">IDLE</Badge>
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {agent.description}
            </p>

            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Capabilities
              </div>
              <div className="flex flex-wrap gap-1.5">
                {agent.capabilities.map((c) => (
                  <Badge key={c.key} tone="blue">{c.label}</Badge>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Least-Privilege Permissions
              </div>
              <div className="space-y-1">
                {agent.permissions.map((p) => (
                  <div
                    key={p.scope}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="font-mono text-[var(--text-primary)]">{p.scope}</span>
                    <Badge tone={p.level === "DENY" ? "red" : p.level === "EXECUTE" ? "amber" : "green"}>
                      {p.level}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-auto flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
              <span>Timeout: {Math.round(agent.defaultTimeoutMs / 1000)}s</span>
              <span>•</span>
              <span>Max Retries: {agent.maxRetries}</span>
              <span>•</span>
              <span>Max Depth: {agent.maxRecursionDepth}</span>
            </div>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
