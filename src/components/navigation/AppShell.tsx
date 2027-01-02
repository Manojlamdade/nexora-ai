"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  MessageSquareCode,
  Cpu,
  Bot,
  Activity,
  History,
  Smartphone,
  ShieldCheck,
  Lock,
  Sparkles,
  BarChart3,
  Bell,
  User,
  BookOpen,
  Menu,
  X,
  Sun,
  Moon,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/ui/ThemeProvider";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Command Center",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/control", label: "Phone & Laptop", icon: Smartphone },
      { href: "/workspace", label: "AI Workspace", icon: MessageSquareCode },
      { href: "/agents/control", label: "Multi-Agent Control", icon: Cpu },
      { href: "/agents", label: "Agent Directory", icon: Bot },
      { href: "/tasks", label: "Task Monitor", icon: Activity },
      { href: "/conversations", label: "History", icon: History },
    ],
  },
  {
    title: "Security & Privacy",
    items: [
      { href: "/settings/devices", label: "Devices & Keys", icon: Smartphone },
      { href: "/settings/security", label: "Security Center", icon: ShieldCheck },
      { href: "/settings/privacy", label: "Privacy & Consent", icon: Lock },
    ],
  },
  {
    title: "Platform",
    items: [
      { href: "/settings/models", label: "AI Model Settings", icon: Sparkles },
      { href: "/analytics", label: "Usage Analytics", icon: BarChart3 },
      { href: "/notifications", label: "Notifications", icon: Bell },
      { href: "/settings/profile", label: "User Profile", icon: User },
      { href: "/docs", label: "Docs & Help", icon: BookOpen },
    ],
  },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col">
      <Link
        href="/"
        onClick={onNavigate}
        className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-5 py-4"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 font-bold text-white shadow-sm">
          N
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-bold tracking-wide text-[var(--text-primary)]">
            NEXORA AI
          </div>
          <div className="truncate text-[10px] text-[var(--text-muted)]">
            Multi-Agent Command
          </div>
        </div>
      </Link>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Primary">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/agents" &&
                    item.href !== "/dashboard" &&
                    pathname.startsWith(item.href + "/"));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-gradient-to-r from-blue-600/15 to-violet-600/15 text-blue-600 dark:text-blue-300 border border-blue-500/25"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] border border-transparent"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                    {active ? <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 opacity-60" /> : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--border-subtle)] p-4">
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
            <Lock className="h-3.5 w-3.5" />
            Privacy Boundary Active
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
            E2EE private keys stay on-device. Cloud AI requires explicit consent.
          </p>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[var(--bg-app)]">
      {/* Desktop / Laptop persistent sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--border-subtle)] lg:bg-[var(--bg-surface)]">
        <SidebarContent />
      </aside>

      {/* Mobile / Tablet slide-over drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-3 rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-4 backdrop-blur-md lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-sm font-semibold text-[var(--text-primary)] lg:hidden">
              NEXORA AI
            </span>
            <div className="hidden items-center gap-2 text-xs text-[var(--text-secondary)] lg:flex">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              <span>8 Agents Ready</span>
              <span className="text-[var(--border-subtle)]">•</span>
              <span>One Intelligence. Multiple Agents. Unlimited Possibilities.</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/auth"
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-blue-500/50"
            >
              Account
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
