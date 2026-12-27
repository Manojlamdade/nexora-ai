"use client";

import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { AppShell } from "@/components/navigation/AppShell";
import { Card, PageHeader } from "@/components/ui/primitives";
import { AGENT_REGISTRY } from "@/server/agents/registry";
import { formatCurrency } from "@/lib/utils";

const TIMEOUT_BUDGET_DATA = AGENT_REGISTRY.map((a) => ({
  name: a.name.replace(" Agent", "").replace(" Orchestrator", ""),
  timeoutSec: Math.round(a.defaultTimeoutMs / 1000),
}));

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
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={TIMEOUT_BUDGET_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
              <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  border: "1px solid #1e293b",
                  borderRadius: "10px",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="timeoutSec" fill="#6366f1" radius={[6, 6, 0, 0]} name="Timeout (s)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </AppShell>
  );
}
