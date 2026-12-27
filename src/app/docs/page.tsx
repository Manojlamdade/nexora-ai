import { BookOpen, FileCode2, ShieldAlert, CloudUpload } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Card, PageHeader } from "@/components/ui/primitives";

const DOC_CARDS = [
  { title: "SYSTEM_ARCHITECTURE.md", desc: "High-level architecture, Vercel serverless compatibility, and worker boundaries.", icon: FileCode2 },
  { title: "ENCRYPTION_DESIGN.md", desc: "ECDH P-256 + HKDF-SHA256 + AES-256-GCM + ECDSA protocol design and IndexedDB storage.", icon: ShieldAlert },
  { title: "THREAT_MODEL.md", desc: "STRIDE threat analysis, trust boundaries, prompt injection, and SSRF mitigations.", icon: ShieldAlert },
  { title: "VERCEL_DEPLOYMENT.md", desc: "Step-by-step Vercel deployment, env vars, Neon/Supabase Postgres, and CI/CD.", icon: CloudUpload },
  { title: "API_DOCUMENTATION.md", desc: "Versioned /api/v1 endpoints, auth cookies, validation, and error envelopes.", icon: BookOpen },
  { title: "PWA_GUIDE.md", desc: "Android Chrome installability, safe Service Worker caching, and offline limitations.", icon: BookOpen },
];

export default function DocsPage() {
  return (
    <AppShell>
      <PageHeader
        title="Documentation & Help"
        description="Complete engineering, security, cryptography, and Vercel deployment documentation stored in /docs."
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {DOC_CARDS.map((d) => {
          const Icon = d.icon;
          return (
            <Card key={d.title} className="space-y-2">
              <Icon className="h-5 w-5 text-blue-400" />
              <h2 className="font-mono text-sm font-semibold">{d.title}</h2>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{d.desc}</p>
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}
