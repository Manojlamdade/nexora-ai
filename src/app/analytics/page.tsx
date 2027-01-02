"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/navigation/AppShell";
import { Card, PageHeader } from "@/components/ui/primitives";
import { AGENT_REGISTRY } from "@/server/agents/registry";
import { formatCurrency } from "@/lib/utils";

const TIMEOUT_BUDGET_DATA = AGENT_REGISTRY.map((a) => ({
  name: a.name.replace(" Agent", "").replace(" Orchestrator", ""),
  timeoutSec: Math.round(a.defaultTimeoutMs / 1000),
}));

const MAX_TIMEOUT = Math.max(...TIMEOUT_BUDGET_DATA.map((d) => d.timeoutSec), 1);

export default function AnalyticsPage() {
  const [summary, setSummary] = useState({ totalTokens: 0, totalCostUsd: 0, recordCount: 0 });

  useEffect(() => {
    fetch("/api/v1/usage")
      .then((r) => r.json())
      .then((json: { ok: boolean; data?: { summary: typeof summary } }) => {
        if (json.ok && json.data?.summary) {
          setSummary(json.data.summary);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <AppShell>
      <PageHeader
        title="Usage Analytics"
        description="Live token, cost, and agent SLA telemetry persisted in PostgreSQL."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="text-xs text-[var(--text-secondary)]">Total Tokens Recorded</div>
          <div className="mt-1 text-2xl font-bold">{summary.totalTokens.toLocaleString()}</div>
        </Card>
        <Card>
          <div className="text-xs text-[var(--text-secondary)]">Persisted Usage Records</div>
          <div className="mt-1 text-2xl font-bold">{summary.recordCount}</div>
          <div className="mt-1 text-[11px] text-[var(--text-muted)]">Tracked per agent execution</div>
        </Card>
        <Card>
          <div className="text-xs text-[var(--text-secondary)]">Estimated Cost</div>
          <div className="mt-1 text-2xl font-bold text-emerald-400">
            {formatCurrency(summary.totalCostUsd)}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="mb-4 text-sm font-semibold">Agent Execution Timeout SLA (seconds)</h2>
        <div className="space-y-3">
          {TIMEOUT_BUDGET_DATA.map((item) => {
            const pct = Math.round((item.timeoutSec / MAX_TIMEOUT) * 100);
            return (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text-primary)]">{item.name}</span>
                  <span className="text-[var(--text-muted)]">{item.timeoutSec}s</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-600"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </AppShell>
  );
}
