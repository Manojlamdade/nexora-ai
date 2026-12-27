import { Lock, CheckCircle2, Cloud } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";

const MODES = [
  {
    name: "PRIVATE_E2EE",
    badge: "Highest Privacy",
    tone: "green" as const,
    icon: Lock,
    summary: "Messages are encrypted on-device before leaving your browser. Neither NEXORA servers nor cloud AI providers can decrypt them.",
  },
  {
    name: "LOCAL_AI_ONLY",
    badge: "Zero Cloud Egress",
    tone: "blue" as const,
    icon: CheckCircle2,
    summary: "Tasks execute exclusively on the NEXORA Local Engine or your self-hosted Ollama endpoint. Zero data leaves your infrastructure.",
  },
  {
    name: "CLOUD_AI_CONSENTED",
    badge: "Explicit Consent Required",
    tone: "amber" as const,
    icon: Cloud,
    summary: "Plaintext task prompts are sent to a selected cloud provider (Gemini, OpenAI, or Anthropic) ONLY after explicit checkbox confirmation.",
  },
];

export default function PrivacySettingsPage() {
  return (
    <AppShell>
      <PageHeader
        title="Privacy & Consent"
        description="NEXORA AI never silently switches privacy modes or sends E2EE content to cloud AI providers."
      />
      <div className="grid gap-4 lg:grid-cols-3">
        {MODES.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.name} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Icon className="h-5 w-5 text-blue-400" />
                <Badge tone={m.tone}>{m.badge}</Badge>
              </div>
              <h2 className="font-mono text-sm font-semibold">{m.name}</h2>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{m.summary}</p>
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}
