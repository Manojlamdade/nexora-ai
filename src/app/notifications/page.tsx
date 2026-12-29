"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Button, Card, PageHeader, Skeleton } from "@/components/ui/primitives";
import { useDebounce } from "@/hooks/useDebounce";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  severity: string;
  readAt: string | null;
  createdAt: string;
}

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const load = useCallback(async (targetPage: number, query: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: "10",
        ...(query.trim() ? { q: query.trim() } : {}),
      });
      const res = await fetch(`/api/v1/notifications?${params.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        data?: { notifications: NotificationItem[]; unreadCount: number };
        meta?: { hasMore?: boolean };
      };
      if (json.ok && json.data) {
        setItems(json.data.notifications);
        setUnreadCount(json.data.unreadCount);
        setHasMore(Boolean(json.meta?.hasMore));
      }
    } catch {
      // Unauthenticated fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    void load(page, debouncedSearch);
  }, [page, debouncedSearch, load]);

  async function markAllRead() {
    // Optimistic UI update with rollback on error
    const prevItems = items;
    const prevUnread = unreadCount;
    const nowIso = new Date().toISOString();
    setItems((cur) => cur.map((n) => ({ ...n, readAt: n.readAt ?? nowIso })));
    setUnreadCount(0);

    try {
      const res = await fetch("/api/v1/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (!res.ok) throw new Error("Failed");
    } catch {
      setItems(prevItems);
      setUnreadCount(prevUnread);
    }
  }

  async function markOneRead(id: string) {
    const prevItems = items;
    const prevUnread = unreadCount;
    const nowIso = new Date().toISOString();
    setItems((cur) => cur.map((n) => (n.id === id ? { ...n, readAt: nowIso } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));

    try {
      const res = await fetch("/api/v1/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: id }),
      });
      if (!res.ok) throw new Error("Failed");
    } catch {
      setItems(prevItems);
      setUnreadCount(prevUnread);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Notifications"
        description="System alerts, security events, and orchestration completion notices."
        actions={
          unreadCount > 0 ? (
            <Button size="sm" variant="secondary" onClick={() => void markAllRead()}>
              <CheckCheck className="h-4 w-4" />
              Mark All Read ({unreadCount})
            </Button>
          ) : null
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter notifications…"
            aria-label="Filter notifications"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Button
            size="sm"
            variant="secondary"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </Button>
          <span className="text-[var(--text-muted)]">Page {page}</span>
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

      <div className="space-y-3">
        {loading ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full" />)
        ) : items.length === 0 ? (
          <Card className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Bell className="h-4 w-4" />
            <span>Sign in and run tasks to see persisted notifications here.</span>
          </Card>
        ) : (
          items.map((n) => (
            <Card key={n.id} className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-sm font-semibold">{n.title}</h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{n.body}</p>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {new Date(n.createdAt).toLocaleString()}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!n.readAt ? (
                  <>
                    <Badge tone="blue">UNREAD</Badge>
                    <Button size="sm" variant="ghost" onClick={() => void markOneRead(n.id)}>
                      Mark Read
                    </Button>
                  </>
                ) : null}
                <Badge tone={n.severity === "SUCCESS" ? "green" : "neutral"}>{n.severity}</Badge>
              </div>
            </Card>
          ))
        )}
      </div>
    </AppShell>
  );
}
