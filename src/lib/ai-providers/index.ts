import type { AIModelDefinition, PrivacyMode, ProviderSlug } from "@/types";
import { getEnv } from "../env";

export interface ProviderInfo {
  slug: ProviderSlug;
  name: string;
  isLocal: boolean;
  configured: boolean;
  defaultModel: string;
  models: AIModelDefinition[];
  costPer1kInputUsd: number;
  costPer1kOutputUsd: number;
  dataPolicyNote: string;
}

export interface GenerateCompletionInput {
  providerSlug: ProviderSlug;
  model?: string;
  privacyMode: PrivacyMode;
  consentGranted: boolean;
  agentName: string;
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface GenerateCompletionOutput {
  content: string;
  providerUsed: ProviderSlug;
  modelUsed: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  fallbackUsed: boolean;
}

export const AI_MODEL_CATALOG: AIModelDefinition[] = [
  // NEXORA Local Engine (Zero-Egress)
  {
    id: "nexora-local-v1",
    name: "NEXORA Local v1",
    providerSlug: "local-deterministic",
    contextWindow: 32000,
    costPer1kInputUsd: 0,
    costPer1kOutputUsd: 0,
    tier: "local",
    description: "Zero-egress deterministic reasoning & orchestration engine.",
  },
  // Ollama (Self-Hosted)
  {
    id: "llama3.2",
    name: "Llama 3.2",
    providerSlug: "ollama",
    contextWindow: 128000,
    costPer1kInputUsd: 0,
    costPer1kOutputUsd: 0,
    tier: "local",
    description: "Lightweight local general-purpose model via Ollama.",
  },
  {
    id: "llama3.3",
    name: "Llama 3.3 70B",
    providerSlug: "ollama",
    contextWindow: 128000,
    costPer1kInputUsd: 0,
    costPer1kOutputUsd: 0,
    tier: "local",
    description: "High-accuracy self-hosted Llama 3.3 model.",
  },
  {
    id: "qwen2.5-coder",
    name: "Qwen 2.5 Coder",
    providerSlug: "ollama",
    contextWindow: 64000,
    costPer1kInputUsd: 0,
    costPer1kOutputUsd: 0,
    tier: "local",
    description: "Specialized self-hosted code generation & analysis model.",
  },
  {
    id: "deepseek-r1",
    name: "DeepSeek R1",
    providerSlug: "ollama",
    contextWindow: 64000,
    costPer1kInputUsd: 0,
    costPer1kOutputUsd: 0,
    tier: "reasoning",
    description: "Self-hosted step-by-step reasoning model.",
  },
  // Google Gemini
  {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    providerSlug: "gemini",
    contextWindow: 1000000,
    costPer1kInputUsd: 0.00015,
    costPer1kOutputUsd: 0.0006,
    tier: "fast",
    description: "Fast multimodal & agentic model with 1M context.",
  },
  {
    id: "gemini-2.5-pro",
    name: "Gemini 2.5 Pro",
    providerSlug: "gemini",
    contextWindow: 1000000,
    costPer1kInputUsd: 0.00125,
    costPer1kOutputUsd: 0.005,
    tier: "reasoning",
    description: "Flagship reasoning, coding, and complex orchestration model.",
  },
  {
    id: "gemini-2.0-flash",
    name: "Gemini 2.0 Flash",
    providerSlug: "gemini",
    contextWindow: 1000000,
    costPer1kInputUsd: 0.0001,
    costPer1kOutputUsd: 0.0004,
    tier: "fast",
    description: "Low-latency workhorse model.",
  },
  // OpenAI
  {
    id: "gpt-4o-mini",
    name: "GPT-4o mini",
    providerSlug: "openai",
    contextWindow: 128000,
    costPer1kInputUsd: 0.00015,
    costPer1kOutputUsd: 0.0006,
    tier: "fast",
    description: "Cost-efficient OpenAI model for structured agent tasks.",
  },
  {
    id: "gpt-4o",
    name: "GPT-4o",
    providerSlug: "openai",
    contextWindow: 128000,
    costPer1kInputUsd: 0.0025,
    costPer1kOutputUsd: 0.01,
    tier: "balanced",
    description: "High-capability OpenAI flagship model.",
  },
  {
    id: "o3-mini",
    name: "OpenAI o3-mini",
    providerSlug: "openai",
    contextWindow: 200000,
    costPer1kInputUsd: 0.0011,
    costPer1kOutputUsd: 0.0044,
    tier: "reasoning",
    description: "STEM and code reasoning model.",
  },
  // Anthropic Claude
  {
    id: "claude-3-7-sonnet-latest",
    name: "Claude 3.7 Sonnet",
    providerSlug: "anthropic",
    contextWindow: 200000,
    costPer1kInputUsd: 0.003,
    costPer1kOutputUsd: 0.015,
    tier: "reasoning",
    description: "Hybrid reasoning & software engineering specialist.",
  },
  {
    id: "claude-3-5-sonnet-20241022",
    name: "Claude 3.5 Sonnet",
    providerSlug: "anthropic",
    contextWindow: 200000,
    costPer1kInputUsd: 0.003,
    costPer1kOutputUsd: 0.015,
    tier: "balanced",
    description: "Balanced coding, analysis, and writing model.",
  },
  {
    id: "claude-3-5-haiku-latest",
    name: "Claude 3.5 Haiku",
    providerSlug: "anthropic",
    contextWindow: 200000,
    costPer1kInputUsd: 0.0008,
    costPer1kOutputUsd: 0.004,
    tier: "fast",
    description: "Fast, low-latency Anthropic model.",
  },
];

export function listConfiguredProviders(): ProviderInfo[] {
  const env = getEnv();
  const bySlug = (slug: ProviderSlug) =>
    AI_MODEL_CATALOG.filter((m) => m.providerSlug === slug);

  return [
    {
      slug: "local-deterministic",
      name: "NEXORA Local Engine",
      isLocal: true,
      configured: true,
      defaultModel: "nexora-local-v1",
      models: bySlug("local-deterministic"),
      costPer1kInputUsd: 0,
      costPer1kOutputUsd: 0,
      dataPolicyNote: "Runs locally inside your NEXORA server runtime. No external cloud transfer.",
    },
    {
      slug: "ollama",
      name: "Ollama (Self-Hosted)",
      isLocal: true,
      configured: Boolean(env.OLLAMA_BASE_URL),
      defaultModel: env.OLLAMA_MODEL,
      models: bySlug("ollama"),
      costPer1kInputUsd: 0,
      costPer1kOutputUsd: 0,
      dataPolicyNote: "Private self-hosted model endpoint. Data stays inside your infrastructure.",
    },
    {
      slug: "gemini",
      name: "Google Gemini",
      isLocal: false,
      configured: Boolean(env.GEMINI_API_KEY),
      defaultModel: env.GEMINI_MODEL,
      models: bySlug("gemini"),
      costPer1kInputUsd: 0.0001,
      costPer1kOutputUsd: 0.0004,
      dataPolicyNote:
        "Cloud AI provider. Receives plaintext prompt after explicit user consent. Not E2EE.",
    },
    {
      slug: "openai",
      name: "OpenAI",
      isLocal: false,
      configured: Boolean(env.OPENAI_API_KEY),
      defaultModel: env.OPENAI_MODEL,
      models: bySlug("openai"),
      costPer1kInputUsd: 0.00015,
      costPer1kOutputUsd: 0.0006,
      dataPolicyNote:
        "Cloud AI provider. Receives plaintext prompt after explicit user consent. Not E2EE.",
    },
    {
      slug: "anthropic",
      name: "Anthropic Claude",
      isLocal: false,
      configured: Boolean(env.ANTHROPIC_API_KEY),
      defaultModel: env.ANTHROPIC_MODEL,
      models: bySlug("anthropic"),
      costPer1kInputUsd: 0.003,
      costPer1kOutputUsd: 0.015,
      dataPolicyNote:
        "Cloud AI provider. Receives plaintext prompt after explicit user consent. Not E2EE.",
    },
  ];
}

function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

function synthesizeLocalDeterministic(
  agentName: string,
  userPrompt: string
): string {
  const lower = userPrompt.toLowerCase();
  const focusPoints: string[] = [];

  if (lower.includes("security") || lower.includes("encrypt") || lower.includes("auth")) {
    focusPoints.push("Apply least-privilege RBAC, strict input validation, and Web Crypto E2EE boundaries.");
  }
  if (lower.includes("code") || lower.includes("api") || lower.includes("build") || lower.includes("bug")) {
    focusPoints.push("Structure modular TypeScript services with Zod schemas, error envelopes, and unit tests.");
  }
  if (lower.includes("test") || lower.includes("qa") || lower.includes("verify")) {
    focusPoints.push("Validate happy paths, boundary conditions, auth isolation, and responsive breakpoints.");
  }
  if (lower.includes("data") || lower.includes("report") || lower.includes("analy")) {
    focusPoints.push("Segment metrics clearly, flag assumptions/uncertainty, and summarize actionable KPIs.");
  }
  if (focusPoints.length === 0) {
    focusPoints.push("Decompose request into verifiable deliverables with clear ownership and timelines.");
    focusPoints.push("Enforce privacy mode checks before dispatching external tool or provider requests.");
  }

  return [
    `[${agentName} — Local Engine Analysis]`,
    `Objective Summary: ${userPrompt.slice(0, 180)}${userPrompt.length > 180 ? "…" : ""}`,
    "",
    "Key Recommendations:",
    ...focusPoints.map((pt, i) => `${i + 1}. ${pt}`),
    "",
    "Confidence & Boundary Note: Produced by the zero-egress NEXORA Local Engine. Configure OPENAI_API_KEY, ANTHROPIC_API_KEY, GEMINI_API_KEY, or OLLAMA_BASE_URL for live LLM inference (with explicit consent for cloud providers).",
  ].join("\n");
}

async function callOpenAI(
  prompt: string,
  systemPrompt: string,
  model: string,
  apiKey: string,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt },
        ],
        temperature: 0.3,
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`OpenAI API returned HTTP ${res.status}`);
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content ?? "No content returned by OpenAI.";
  } finally {
    clearTimeout(timer);
  }
}

async function callAnthropic(
  prompt: string,
  systemPrompt: string,
  model: string,
  apiKey: string,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 1024,
        system: systemPrompt,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Anthropic API returned HTTP ${res.status}`);
    const data = (await res.json()) as {
      content?: Array<{ text?: string }>;
    };
    return data.content?.[0]?.text ?? "No content returned by Anthropic.";
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(
  prompt: string,
  systemPrompt: string,
  model: string,
  apiKey: string,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ parts: [{ text: prompt }] }],
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Gemini API returned HTTP ${res.status}`);
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "No content returned by Gemini.";
  } finally {
    clearTimeout(timer);
  }
}

async function callOllama(
  prompt: string,
  systemPrompt: string,
  model: string,
  baseUrl: string,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const normalized = baseUrl.replace(/\/$/, "");
    const res = await fetch(`${normalized}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Ollama returned HTTP ${res.status}`);
    const data = (await res.json()) as { message?: { content?: string } };
    return data.message?.content ?? "No content returned by Ollama.";
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Provider-independent completion gateway enforcing strict privacy mode and consent rules.
 */
export async function generateCompletion(
  input: GenerateCompletionInput
): Promise<GenerateCompletionOutput> {
  const start = Date.now();
  const env = getEnv();
  const timeoutMs = input.timeoutMs ?? 20_000;
  const providers = listConfiguredProviders();
  const target = providers.find((p) => p.slug === input.providerSlug) ?? providers[0]!;
  const requestedModel = input.model?.trim() || target.defaultModel;

  // Hard privacy boundary enforcement
  if (input.privacyMode === "PRIVATE_E2EE" && !target.isLocal) {
    throw new Error(
      "Privacy Boundary Violation: Cloud AI providers cannot process PRIVATE_E2EE requests."
    );
  }
  if (!target.isLocal && !input.consentGranted) {
    throw new Error(
      `Explicit user consent is required before sending plaintext data to ${target.name}.`
    );
  }

  let content: string;
  let providerUsed: ProviderSlug = target.slug;
  let modelUsed = requestedModel;
  let fallbackUsed = false;

  try {
    if (target.slug === "openai" && env.OPENAI_API_KEY) {
      content = await callOpenAI(
        input.userPrompt,
        input.systemPrompt,
        requestedModel,
        env.OPENAI_API_KEY,
        timeoutMs
      );
    } else if (target.slug === "anthropic" && env.ANTHROPIC_API_KEY) {
      content = await callAnthropic(
        input.userPrompt,
        input.systemPrompt,
        requestedModel,
        env.ANTHROPIC_API_KEY,
        timeoutMs
      );
    } else if (target.slug === "gemini" && env.GEMINI_API_KEY) {
      content = await callGemini(
        input.userPrompt,
        input.systemPrompt,
        requestedModel,
        env.GEMINI_API_KEY,
        timeoutMs
      );
    } else if (target.slug === "ollama" && env.OLLAMA_BASE_URL) {
      content = await callOllama(
        input.userPrompt,
        input.systemPrompt,
        requestedModel,
        env.OLLAMA_BASE_URL,
        timeoutMs
      );
    } else {
      fallbackUsed = target.slug !== "local-deterministic";
      providerUsed = "local-deterministic";
      modelUsed = "nexora-local-v1";
      content = synthesizeLocalDeterministic(input.agentName, input.userPrompt);
    }
  } catch {
    fallbackUsed = true;
    providerUsed = "local-deterministic";
    modelUsed = "nexora-local-v1";
    content = synthesizeLocalDeterministic(input.agentName, input.userPrompt);
  }

  const modelMeta = AI_MODEL_CATALOG.find((m) => m.id === modelUsed);
  const usedProviderMeta = providers.find((p) => p.slug === providerUsed) ?? providers[0]!;
  const inputRate = modelMeta?.costPer1kInputUsd ?? usedProviderMeta.costPer1kInputUsd;
  const outputRate = modelMeta?.costPer1kOutputUsd ?? usedProviderMeta.costPer1kOutputUsd;

  const inputTokens = estimateTokens(input.systemPrompt + input.userPrompt);
  const outputTokens = estimateTokens(content);
  const totalTokens = inputTokens + outputTokens;
  const estimatedCostUsd = Number(
    ((inputTokens / 1000) * inputRate + (outputTokens / 1000) * outputRate).toFixed(6)
  );

  return {
    content,
    providerUsed,
    modelUsed,
    inputTokens,
    outputTokens,
    totalTokens,
    estimatedCostUsd,
    latencyMs: Date.now() - start,
    fallbackUsed,
  };
}
