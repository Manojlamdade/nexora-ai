"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";
import { AGENT_REGISTRY } from "@/server/agents/registry";
import { useDebounce } from "@/hooks/useDebounce";

export default function AgentDirectoryPage() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 250);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return AGENT_REGISTRY;
    return AGENT_REGISTRY.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.capabilities.some((c) => c.label.toLowerCase().includes(q))
    );
  }, [debouncedQuery]);

  return (
    <AppShell>
      <PageHeader
        title="Agent Directory"
        description="Inspect all 8 NEXORA AI agents, their capabilities, least-privilege permissions, timeouts, and retry policies."
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search agents, roles, or capabilities…"
            aria-label="Search agents"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none"
          />
        </div>
        <span className="text-xs text-[var(--text-muted)]">
          Showing {filtered.length} of {AGENT_REGISTRY.length} agents
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((agent) => (
          <Card key={agent.id} className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <img
                  src="/icons/icon-192.svg"
                  alt={`${agent.name} emblem`}
                  width={28}
                  height={28}
                  loading="lazy"
                  decoding="async"
                  className="h-7 w-7 shrink-0 rounded-lg border border-[var(--border-subtle)]"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: agent.accentColor }}
                    />
                    <h2 className="truncate text-base font-semibold">{agent.name}</h2>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-[var(--text-muted)]">{agent.role}</p>
                </div>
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
