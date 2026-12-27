"use client";

import React, { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Button, Card, PageHeader } from "@/components/ui/primitives";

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

  async function load() {
    try {
      const res = await fetch("/api/v1/notifications");
      const json = (await res.json()) as {
        ok: boolean;
        data?: { notifications: NotificationItem[]; unreadCount: number };
      };
      if (json.ok && json.data) {
        setItems(json.data.notifications);
        setUnreadCount(json.data.unreadCount);
      }
    } catch {
      // Unauthenticated fallback
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function markAllRead() {
    await fetch("/api/v1/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    await load();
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
      <div className="space-y-3">
        {items.length === 0 ? (
          <Card className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Bell className="h-4 w-4" />
            <span>Sign in and run tasks to see persisted notifications here.</span>
          </Card>
        ) : (
          items.map((n) => (
            <Card key={n.id} className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold">{n.title}</h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{n.body}</p>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {new Date(n.createdAt).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!n.readAt ? <Badge tone="blue">UNREAD</Badge> : null}
                <Badge tone={n.severity === "SUCCESS" ? "green" : "neutral"}>{n.severity}</Badge>
              </div>
            </Card>
          ))
        )}
      </div>
    </AppShell>
  );
}
