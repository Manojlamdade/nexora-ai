import Link from "next/link";
import { ShieldCheck, Cpu, Lock, Smartphone, ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";
import { AGENT_REGISTRY } from "@/server/agents/registry";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 font-bold text-white">
              N
            </div>
            <span className="text-base font-bold tracking-wide">NEXORA AI</span>
          </div>
          <nav className="hidden items-center gap-6 text-sm text-[var(--text-secondary)] md:flex">
            <a href="#agents" className="hover:text-[var(--text-primary)]">Agents</a>
            <a href="#security" className="hover:text-[var(--text-primary)]">Security</a>
            <Link href="/docs" className="hover:text-[var(--text-primary)]">Docs</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/auth"
              className="rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium hover:border-blue-500/50 sm:text-sm"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:from-blue-500 hover:to-violet-500 sm:text-sm"
            >
              Launch App
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-medium text-blue-500 dark:text-blue-300">
            <Sparkles className="h-3.5 w-3.5" />
            Desktop-First Responsive PWA • Genuine Web Crypto E2EE
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            One Intelligence.{" "}
            <span className="nexora-gradient-text">Multiple Agents.</span>{" "}
            Unlimited Possibilities.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            Orchestrate 8 specialized AI agents with least-privilege permissions, parallel and
            sequential DAG execution, explicit cloud-AI consent boundaries, and client-side
            end-to-end encrypted messaging — across desktop, laptop, tablet, and Android browsers.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/workspace"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:from-blue-500 hover:to-violet-500"
            >
              Open AI Workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/agents"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-3 text-sm font-semibold hover:border-blue-500/50"
            >
              Explore 8 Agents
            </Link>
          </div>
        </div>

        {/* Highlights */}
        <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Cpu, title: "Master Orchestrator", desc: "Parallel & sequential DAG execution with recursion guards." },
            { icon: Lock, title: "Real E2EE Messaging", desc: "ECDH P-256 + HKDF + AES-256-GCM + ECDSA signatures in-browser." },
            { icon: ShieldCheck, title: "Explicit Privacy Modes", desc: "Strict consent required before sending plaintext to cloud AI." },
            { icon: Smartphone, title: "Installable PWA", desc: "Single responsive app for desktop, laptop, tablet & Android." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="nexora-card p-5">
                <Icon className="h-5 w-5 text-blue-400" />
                <h2 className="mt-3 text-sm font-semibold">{item.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Agents Section */}
      <section id="agents" className="border-t border-[var(--border-subtle)] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              8 Specialized Least-Privilege Agents
            </h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Every agent enforces explicit input/output schemas, timeouts, retry policies, and strict permission boundaries.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {AGENT_REGISTRY.map((agent) => (
              <div key={agent.id} className="nexora-card p-5">
                <div
                  className="mb-3 h-2 w-10 rounded-full"
                  style={{ backgroundColor: agent.accentColor }}
                />
                <h3 className="text-sm font-semibold">{agent.name}</h3>
                <p className="mt-0.5 text-[11px] font-medium text-[var(--text-muted)]">{agent.role}</p>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {agent.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section id="security" className="border-t border-[var(--border-subtle)] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="nexora-card grid gap-8 p-6 sm:p-10 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Security Without Marketing Myths</h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                NEXORA AI clearly separates Private E2EE communication from Cloud AI inference.
                When a cloud provider processes plaintext, we say so explicitly and require your consent.
              </p>
            </div>
            <ul className="space-y-3 text-sm">
              {[
                "Private keys generated & stored only in browser IndexedDB",
                "Zero plaintext private messages stored in PostgreSQL",
                "Replay protection via unique nonces & monotonic sequence numbers",
                "Strict CSP, HSTS, CSRF checks, rate limiting & audit events",
                "Service Worker never caches API responses or encryption keys",
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5 text-[var(--text-secondary)]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--border-subtle)] py-8 text-center text-xs text-[var(--text-muted)]">
        NEXORA AI — One Intelligence. Multiple Agents. Unlimited Possibilities.
      </footer>
    </div>
  );
}
