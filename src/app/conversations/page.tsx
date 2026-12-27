import Link from "next/link";
import { Lock, MessageSquare } from "lucide-react";
import { AppShell } from "@/components/navigation/AppShell";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";

export default function ConversationsPage() {
  return (
    <AppShell>
      <PageHeader
        title="Conversation History"
        description="Ciphertext-only E2EE conversations stored in PostgreSQL; decrypted locally on authorized devices."
      />
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="green">
            <Lock className="h-3 w-3" />
            Server Stores Ciphertext Only
          </Badge>
          <Badge tone="blue">ECDH-P256 + AES-256-GCM</Badge>
        </div>
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] py-12 text-center">
          <MessageSquare className="h-8 w-8 text-[var(--text-muted)]" />
          <p className="mt-3 text-sm font-medium">No encrypted conversations synced</p>
          <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
            Register this browser device under Devices &amp; Keys and connect PostgreSQL to send and
            receive end-to-end encrypted messages across desktop and Android browsers.
          </p>
          <Link
            href="/settings/devices"
            className="mt-4 rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium hover:border-blue-500/50"
          >
            Go to Devices &amp; Keys
          </Link>
        </div>
      </Card>
    </AppShell>
  );
}
