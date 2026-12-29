"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, RefreshCw, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Button, Card, PageHeader, Skeleton } from "@/components/ui/primitives";
import { useDebounce } from "@/hooks/useDebounce";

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
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const loadTasks = useCallback(async (targetPage: number, query: string) => {
    setLoading(true);
    setMessage(null);
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: "10",
        ...(query.trim() ? { q: query.trim() } : {}),
      });
      const res = await fetch(`/api/v1/tasks?${params.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        data?: { tasks: TaskItem[]; databaseConfigured: boolean };
        meta?: { total?: number; hasMore?: boolean };
        error?: { message: string };
      };
      if (json.ok && json.data) {
        setTasks(json.data.tasks);
        setDbConfigured(json.data.databaseConfigured);
        setTotal(json.meta?.total ?? json.data.tasks.length);
        setHasMore(Boolean(json.meta?.hasMore));
      } else {
        setMessage(json.error?.message ?? "Sign in to view persisted task executions.");
      }
    } catch {
      setMessage("Unable to fetch tasks from /api/v1/tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    void loadTasks(page, debouncedSearch);
  }, [page, debouncedSearch, loadTasks]);

  return (
    <AppShell>
      <PageHeader
        title="Task Execution Monitor"
        description="Search, paginate, and track persisted multi-agent runs, privacy modes, and execution plans."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void loadTasks(page, debouncedSearch)}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        }
      />

      <Card className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks by title or classification…"
              aria-label="Search tasks"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="text-xs text-[var(--text-muted)]">
            Total: {total} task{total === 1 ? "" : "s"}
          </div>
        </div>

        {loading ? (
          <div className="space-y-2.5" aria-label="Loading tasks">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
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
            No matching tasks found. Launch one from the AI Workspace.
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
                    <td className="py-3 pr-4">
                      <Badge tone={t.status === "COMPLETED" ? "green" : "amber"}>{t.status}</Badge>
                    </td>
                    <td className="py-3 pr-4"><Badge tone="blue">{t.privacyMode}</Badge></td>
                    <td className="py-3 pr-4">{t.executionMode}</td>
                    <td className="py-3 text-[var(--text-muted)]">
                      {new Date(t.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
          <span className="text-[var(--text-muted)]">Page {page}</span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={!hasMore || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>
    </AppShell>
  );
}
