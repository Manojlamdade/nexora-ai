"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Button, Card, PageHeader } from "@/components/ui/primitives";

interface TaskItem {
  id: string;
  title: string;
  status: string;
  privacyMode: string;
  executionMode: string;
  classification?: string;
  createdAt: string;
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [dbConfigured, setDbConfigured] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  async function loadTasks() {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/v1/tasks");
      const json = (await res.json()) as {
        ok: boolean;
        data?: { tasks: TaskItem[]; databaseConfigured: boolean };
        error?: { message: string };
      };
      if (json.ok && json.data) {
        setTasks(json.data.tasks);
        setDbConfigured(json.data.databaseConfigured);
      } else {
        setMessage(json.error?.message ?? "Sign in to view persisted task executions.");
      }
    } catch {
      setMessage("Unable to fetch tasks from /api/v1/tasks.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTasks();
  }, []);

  return (
    <AppShell>
      <PageHeader
        title="Task Execution Monitor"
        description="Track persisted multi-agent runs, privacy modes, statuses, and execution plans."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void loadTasks()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      />

      <Card>
        {loading ? (
          <p className="text-sm text-[var(--text-secondary)]">Loading task monitor…</p>
        ) : !dbConfigured ? (
          <div className="space-y-2 py-4 text-center">
            <Activity className="mx-auto h-8 w-8 text-blue-400" />
            <h2 className="text-sm font-semibold">PostgreSQL Persistence Not Connected</h2>
            <p className="mx-auto max-w-md text-xs text-[var(--text-secondary)]">
              You can still run live multi-agent orchestration in the{" "}
              <Link href="/workspace" className="text-blue-400 hover:underline">
                AI Workspace
              </Link>
              . Set <code>DATABASE_URL</code> in <code>.env.local</code> to persist task history.
            </p>
          </div>
        ) : message ? (
          <p className="text-sm text-[var(--text-secondary)]">{message}</p>
        ) : tasks.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            No saved tasks yet. Launch one from the AI Workspace.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Title</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium">Privacy</th>
                  <th className="py-2.5 pr-4 font-medium">Mode</th>
                  <th className="py-2.5 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td className="py-3 pr-4 font-medium">{t.title}</td>
                    <td className="py-3 pr-4"><Badge tone={t.status === "COMPLETED" ? "green" : "amber"}>{t.status}</Badge></td>
                    <td className="py-3 pr-4"><Badge tone="blue">{t.privacyMode}</Badge></td>
                    <td className="py-3 pr-4">{t.executionMode}</td>
                    <td className="py-3 text-[var(--text-muted)]">{new Date(t.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AppShell>
  );
}
