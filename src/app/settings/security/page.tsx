import { ShieldCheck, Lock, KeyRound, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";

const CONTROLS = [
  { name: "Content Security Policy (CSP)", status: "ACTIVE", detail: "Strict default-src 'self', frame-ancestors 'none'." },
  { name: "HSTS & Transport Security", status: "ACTIVE", detail: "max-age=63072000; includeSubDomains; preload." },
  { name: "CSRF Same-Origin Verification", status: "ACTIVE", detail: "Verified on all state-changing /api/v1 routes." },
  { name: "Rate Limiting", status: "ACTIVE", detail: "Sliding window per IP/scope (Redis-ready interface)." },
  { name: "Prompt Injection Screening", status: "ACTIVE", detail: "Detects overrides, exfiltration, shell abuse & SSRF." },
  { name: "Password Hashing", status: "ACTIVE", detail: "Node.js crypto.scrypt with unique 16-byte random salt." },
  { name: "MFA (RFC 6238 TOTP)", status: "READY", detail: "Encrypted server-side seed via HKDF + AES-256-GCM." },
  { name: "Structured Log Redaction", status: "ACTIVE", detail: "Automatically redacts tokens, keys, passwords & prompts." },
];

export default function SecurityCenterPage() {
  return (
    <AppShell>
      <PageHeader
        title="Security Center"
        description="Active defensive controls, cryptographic posture, and threat-model mitigations."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {CONTROLS.map((c) => (
          <Card key={c.name} className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-semibold">{c.name}</h2>
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{c.detail}</p>
            </div>
            <Badge tone={c.status === "ACTIVE" ? "green" : "blue"}>{c.status}</Badge>
          </Card>
        ))}
      </div>

      <Card className="mt-6 border-amber-500/30 bg-amber-500/5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="space-y-1 text-xs text-[var(--text-secondary)]">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Important Privacy Boundary Disclosure
            </h3>
            <p>
              <strong>PRIVATE_E2EE</strong> protects user-to-user and device-to-device messages so
              the server cannot read plaintext. <strong>Cloud AI providers</strong> (OpenAI,
              Anthropic, Gemini) process plaintext on their servers after explicit consent and are{" "}
              <em>never</em> described as end-to-end encrypted.
            </p>
          </div>
        </div>
      </Card>

      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone="green"><Lock className="h-3 w-3" /> Zero Plaintext E2EE Storage</Badge>
        <Badge tone="blue"><KeyRound className="h-3 w-3" /> Client-Only Private Keys</Badge>
      </div>
    </AppShell>
  );
}
