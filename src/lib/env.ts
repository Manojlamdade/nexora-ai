import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_APP_NAME: z.string().default("NEXORA AI"),

  DATABASE_URL: z.string().optional(),
  DIRECT_URL: z.string().optional(),

  AUTH_SESSION_SECRET: z
    .string()
    .min(16, "AUTH_SESSION_SECRET must be at least 16 characters")
    .default("dev-only-change-in-production-nexora-ai-secret-key"),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(168),
  COOKIE_SECURE: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),

  ALLOWED_ORIGINS: z.string().default("http://localhost:3000"),

  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default("claude-3-5-sonnet-20241022"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-2.0-flash"),
  OLLAMA_BASE_URL: z.string().optional(),
  OLLAMA_MODEL: z.string().default("llama3.2"),
  DEFAULT_AI_PROVIDER: z
    .enum(["local-deterministic", "openai", "anthropic", "gemini", "ollama"])
    .default("local-deterministic"),

  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),

  REDIS_URL: z.string().optional(),
  WORKER_AUTH_TOKEN: z.string().optional(),

  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().min(10).default(120),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(60000),
  ENCRYPTION_KEY_ROTATION_DAYS: z.coerce.number().int().min(1).max(365).default(30),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

function normalizeProcessEnv(): Record<string, string | undefined> {
  const normalized: Record<string, string | undefined> = {};
  for (const [key, val] of Object.entries(process.env)) {
    if (typeof val === "string") {
      const trimmed = val.trim();
      normalized[key] = trimmed.length > 0 ? trimmed : undefined;
    } else {
      normalized[key] = undefined;
    }
  }

  // Fallback to Vercel's automatic VERCEL_URL if NEXT_PUBLIC_APP_URL is unset,
  // and ensure scheme is present so z.string().url() never fails on bare domains.
  if (!normalized.NEXT_PUBLIC_APP_URL && normalized.VERCEL_URL) {
    normalized.NEXT_PUBLIC_APP_URL = `https://${normalized.VERCEL_URL}`;
  } else if (
    normalized.NEXT_PUBLIC_APP_URL &&
    !/^https?:\/\//i.test(normalized.NEXT_PUBLIC_APP_URL)
  ) {
    normalized.NEXT_PUBLIC_APP_URL = `https://${normalized.NEXT_PUBLIC_APP_URL}`;
  }

  return normalized;
}

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse(normalizeProcessEnv());
  if (!parsed.success) {
    // Do not dump secret values; only report invalid field names.
    const fields = Object.keys(parsed.error.flatten().fieldErrors).join(", ");
    throw new Error(`Invalid environment configuration for fields: ${fields}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  return Boolean(url && url.trim().length > 0 && url.startsWith("postgres"));
}
