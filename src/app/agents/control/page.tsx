import Link from "next/link";
import { ArrowRight, GitBranch, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";
import { MAX_RECURSION_DEPTH, MAX_STEPS_PER_PLAN } from "@/server/orchestration/engine";

const PIPELINE = [
  "User Request",
  "Authentication",
  "Privacy & Consent Validation",
  "Prompt Injection Screening",
  "Task Classification",
  "Master Orchestrator Plan",
  "Least-Privilege Agent Selection",
  "Parallel / Sequential Execution",
  "Result Validation & Synthesis",
  "Final Response Delivery",
];

export default function MultiAgentControlPage() {
  return (
    <AppShell>
      <PageHeader
        title="Multi-Agent Control Center"
        description="Orchestration pipeline policies, recursion guards, and execution boundaries."
        actions={
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-medium text-white"
          >
            Launch Live Run
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="text-xs text-[var(--text-secondary)]">Max Recursion Depth</div>
          <div className="mt-1 text-2xl font-bold">{MAX_RECURSION_DEPTH}</div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">Blocks infinite spawning</div>
        </Card>
        <Card>
          <div className="text-xs text-[var(--text-secondary)]">Max Steps Per Plan</div>
          <div className="mt-1 text-2xl font-bold">{MAX_STEPS_PER_PLAN}</div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">Bounded compute budget</div>
        </Card>
        <Card>
          <div className="text-xs text-[var(--text-secondary)]">Shell / Arbitrary FS</div>
          <div className="mt-1 text-2xl font-bold text-rose-400">DENIED</div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">Zero unrestricted host access</div>
        </Card>
      </div>

      <Card className="mt-6">
        <div className="mb-4 flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-blue-400" />
          <h2 className="text-base font-semibold">Orchestration Execution Workflow</h2>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {PIPELINE.map((step, i) => (
            <div
              key={step}
              className="flex flex-col gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3"
            >
              <div className="flex items-center justify-between">
                <Badge tone="blue">Stage {i + 1}</Badge>
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              </div>
              <div className="text-xs font-medium text-[var(--text-primary)]">{step}</div>
            </div>
          ))}
        </div>
      </Card>
    </AppShell>
  );
}
