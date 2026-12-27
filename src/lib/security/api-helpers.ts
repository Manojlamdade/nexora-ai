import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/types";
import { checkRateLimit } from "./rate-limit";
import { getEnv } from "../env";

export function getRequestId(req?: NextRequest): string {
  const headerId = req?.headers.get("x-request-id");
  if (headerId && /^[a-zA-Z0-9_-]{8,64}$/.test(headerId)) return headerId;
  return `req_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "unknown";
}

export function apiSuccess<T>(
  data: T,
  requestId: string,
  options?: {
    status?: number;
    page?: number;
    limit?: number;
    total?: number;
    hasMore?: boolean;
    headers?: Record<string, string>;
  }
): NextResponse<ApiSuccessResponse<T>> {
  const res = NextResponse.json<ApiSuccessResponse<T>>(
    {
      ok: true,
      data,
      meta: {
        requestId,
        ...(options?.page !== undefined ? { page: options.page } : {}),
        ...(options?.limit !== undefined ? { limit: options.limit } : {}),
        ...(options?.total !== undefined ? { total: options.total } : {}),
        ...(options?.hasMore !== undefined ? { hasMore: options.hasMore } : {}),
      },
    },
    { status: options?.status ?? 200 }
  );
  res.headers.set("X-Request-Id", requestId);
  res.headers.set("Cache-Control", "no-store, max-age=0");
  if (options?.headers) {
    for (const [k, v] of Object.entries(options.headers)) {
      res.headers.set(k, v);
    }
  }
  return res;
}

export function apiError(
  code: string,
  message: string,
  requestId: string,
  status = 400,
  details?: unknown
): NextResponse<ApiErrorResponse> {
  const res = NextResponse.json<ApiErrorResponse>(
    {
      ok: false,
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
      meta: { requestId },
    },
    { status }
  );
  res.headers.set("X-Request-Id", requestId);
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}

export function enforceRateLimit(req: NextRequest, scope: string, maxRequests?: number) {
  const env = getEnv();
  const ip = getClientIp(req);
  const limit = maxRequests ?? env.RATE_LIMIT_MAX_REQUESTS;
  const result = checkRateLimit(`${scope}:${ip}`, limit, env.RATE_LIMIT_WINDOW_MS);
  return result;
}

export function verifySameOriginCsrf(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const origin = req.headers.get("origin");
  if (!origin) return true; // Non-browser API clients without Origin header

  const env = getEnv();
  const allowed = env.ALLOWED_ORIGINS.split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  const requestOrigin = req.nextUrl.origin;

  return origin === requestOrigin || allowed.includes(origin);
}

export function parsePagination(searchParams: URLSearchParams) {
  const rawPage = Number(searchParams.get("page") ?? "1");
  const rawLimit = Number(searchParams.get("limit") ?? "20");
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 20;
  return { page, limit, skip: (page - 1) * limit };
}
