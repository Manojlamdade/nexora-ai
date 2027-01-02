import crypto from "crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import {
  apiError,
  apiSuccess,
  enforceRateLimit,
  getRequestId,
  verifySameOriginCsrf,
} from "@/lib/security/api-helpers";
import { getCurrentUser } from "@/lib/security/session";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";

const ALLOWED_ACTIONS = [
  "OPEN_URL",
  "NOTIFY",
  "SPEAK",
  "VIBRATE",
  "SYSTEM_STATUS",
  "LOCK_SCREEN",
] as const;

const createCommandSchema = z.object({
  target: z.enum(["PHONE", "LAPTOP"]),
  action: z.enum(ALLOWED_ACTIONS),
  payload: z.string().max(1000).default(""),
});

const updateCommandSchema = z.object({
  id: z.string().min(1).max(128),
  status: z.enum(["COMPLETED", "FAILED"]),
  result: z.string().max(2000).optional(),
});

interface StoredCommand {
  id: string;
  target: "PHONE" | "LAPTOP";
  action: (typeof ALLOWED_ACTIONS)[number];
  payload: string;
  status: "PENDING" | "COMPLETED" | "FAILED";
  result?: string;
  createdAt: string;
  updatedAt: string;
}

const KEY_PREFIX = "device_cmd:";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!isDatabaseConfigured()) {
    return apiSuccess({ commands: [], databaseConfigured: false }, requestId);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Sign in required.", requestId, 401);

  const target = req.nextUrl.searchParams.get("target");
  const rows = await prisma.systemSetting.findMany({
    where: {
      userId: user.id,
      key: { startsWith: KEY_PREFIX },
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  const commands = rows
    .map((r: { value: unknown }) => r.value as StoredCommand)
    .filter((c: StoredCommand) => !target || c.target === target);

  return apiSuccess({ commands, databaseConfigured: true }, requestId);
}

export async function POST(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) return apiError("CSRF_REJECTED", "Origin denied.", requestId, 403);
  const rl = enforceRateLimit(req, "device-commands", 60);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Rate limit exceeded.", requestId, 429);

  if (!isDatabaseConfigured()) {
    return apiError("DATABASE_NOT_CONFIGURED", "PostgreSQL is not configured.", requestId, 503);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Sign in required.", requestId, 401);

  const parsed = createCommandSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid command.", requestId, 400, parsed.error.flatten());
  }

  // Validate URL safety for OPEN_URL
  if (parsed.data.action === "OPEN_URL") {
    try {
      const u = new URL(parsed.data.payload);
      if (u.protocol !== "https:" && u.protocol !== "http:") {
        return apiError("INVALID_URL", "Only http/https URLs are allowed.", requestId, 400);
      }
    } catch {
      return apiError("INVALID_URL", "Provide a valid URL (https://...).", requestId, 400);
    }
  }

  const now = new Date().toISOString();
  const id = `cmd_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const command: StoredCommand = {
    id,
    target: parsed.data.target,
    action: parsed.data.action,
    payload: parsed.data.payload,
    status: "PENDING",
    createdAt: now,
    updatedAt: now,
  };

  await prisma.systemSetting.create({
    data: {
      userId: user.id,
      key: `${KEY_PREFIX}${id}`,
      value: command as unknown as object,
      description: `Remote ${command.target} command: ${command.action}`,
    },
  });

  return apiSuccess({ command }, requestId, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!verifySameOriginCsrf(req)) return apiError("CSRF_REJECTED", "Origin denied.", requestId, 403);
  const rl = enforceRateLimit(req, "device-commands", 60);
  if (!rl.allowed) return apiError("RATE_LIMITED", "Rate limit exceeded.", requestId, 429);

  if (!isDatabaseConfigured()) {
    return apiError("DATABASE_NOT_CONFIGURED", "PostgreSQL is not configured.", requestId, 503);
  }
  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Sign in required.", requestId, 401);

  const parsed = updateCommandSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid update payload.", requestId, 400, parsed.error.flatten());
  }

  const key = `${KEY_PREFIX}${parsed.data.id}`;
  const existing = await prisma.systemSetting.findUnique({
    where: { userId_key: { userId: user.id, key } },
  });
  if (!existing) return apiError("NOT_FOUND", "Command not found.", requestId, 404);

  const current = existing.value as unknown as StoredCommand;
  const updated: StoredCommand = {
    ...current,
    status: parsed.data.status,
    result: parsed.data.result ?? current.result,
    updatedAt: new Date().toISOString(),
  };

  await prisma.systemSetting.update({
    where: { userId_key: { userId: user.id, key } },
    data: { value: updated as unknown as object },
  });

  return apiSuccess({ command: updated }, requestId);
}
