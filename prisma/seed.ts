import { PrismaClient } from "@prisma/client";
import { AGENT_REGISTRY } from "../src/server/agents/registry";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding NEXORA AI database...");

  // 1. Seed 8 Agents with capabilities and least-privilege permissions
  for (const def of AGENT_REGISTRY) {
    const agent = await prisma.agent.upsert({
      where: { slug: def.slug },
      update: {
        name: def.name,
        role: def.role,
        description: def.description,
        defaultTimeoutMs: def.defaultTimeoutMs,
        maxRetries: def.maxRetries,
        maxRecursionDepth: def.maxRecursionDepth,
        inputSchema: def.inputSchema as object,
        outputSchema: def.outputSchema as object,
      },
      create: {
        slug: def.slug,
        name: def.name,
        role: def.role,
        description: def.description,
        defaultTimeoutMs: def.defaultTimeoutMs,
        maxRetries: def.maxRetries,
        maxRecursionDepth: def.maxRecursionDepth,
        inputSchema: def.inputSchema as object,
        outputSchema: def.outputSchema as object,
        isSystem: true,
        isEnabled: true,
      },
    });

    for (const cap of def.capabilities) {
      await prisma.agentCapability.upsert({
        where: { agentId_key: { agentId: agent.id, key: cap.key } },
        update: { label: cap.label, description: cap.description },
        create: {
          agentId: agent.id,
          key: cap.key,
          label: cap.label,
          description: cap.description,
        },
      });
    }

    for (const perm of def.permissions) {
      await prisma.agentPermission.upsert({
        where: { agentId_scope: { agentId: agent.id, scope: perm.scope } },
        update: {
          level: perm.level,
          description: perm.description,
          requiresAuth: Boolean(perm.requiresAuth),
        },
        create: {
          agentId: agent.id,
          scope: perm.scope,
          level: perm.level,
          description: perm.description,
          requiresAuth: Boolean(perm.requiresAuth),
        },
      });
    }
  }

  // 2. Seed AI Providers
  const providers = [
    {
      slug: "local-deterministic",
      name: "NEXORA Local Engine",
      isLocal: true,
      isEnabled: true,
      isDefault: true,
      defaultModel: "nexora-local-v1",
      fallbackOrder: 1,
      costPer1kInput: 0,
      costPer1kOutput: 0,
      dataPolicyNote: "Zero-egress local engine. No external provider sees user data.",
    },
    {
      slug: "ollama",
      name: "Ollama (Self-Hosted)",
      isLocal: true,
      isEnabled: false,
      isDefault: false,
      defaultModel: "llama3.2",
      fallbackOrder: 2,
      costPer1kInput: 0,
      costPer1kOutput: 0,
      dataPolicyNote: "Self-hosted inference endpoint inside your private infrastructure.",
    },
    {
      slug: "gemini",
      name: "Google Gemini",
      isLocal: false,
      isEnabled: false,
      isDefault: false,
      defaultModel: "gemini-2.0-flash",
      fallbackOrder: 3,
      costPer1kInput: 0.0001,
      costPer1kOutput: 0.0004,
      dataPolicyNote: "Cloud AI provider. Requires explicit user consent. Not E2EE.",
    },
    {
      slug: "openai",
      name: "OpenAI",
      isLocal: false,
      isEnabled: false,
      isDefault: false,
      defaultModel: "gpt-4o-mini",
      fallbackOrder: 4,
      costPer1kInput: 0.00015,
      costPer1kOutput: 0.0006,
      dataPolicyNote: "Cloud AI provider. Requires explicit user consent. Not E2EE.",
    },
    {
      slug: "anthropic",
      name: "Anthropic Claude",
      isLocal: false,
      isEnabled: false,
      isDefault: false,
      defaultModel: "claude-3-5-sonnet-20241022",
      fallbackOrder: 5,
      costPer1kInput: 0.003,
      costPer1kOutput: 0.015,
      dataPolicyNote: "Cloud AI provider. Requires explicit user consent. Not E2EE.",
    },
  ];

  for (const p of providers) {
    await prisma.aIProvider.upsert({
      where: { slug: p.slug },
      update: p,
      create: p,
    });
  }

  console.log(`Seeded ${AGENT_REGISTRY.length} agents and ${providers.length} AI providers.`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
