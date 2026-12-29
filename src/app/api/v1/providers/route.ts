import { NextRequest } from "next/server";
import { apiSuccess, getRequestId } from "@/lib/security/api-helpers";
import { AI_MODEL_CATALOG, listConfiguredProviders } from "@/lib/ai-providers";
import { getEnv } from "@/lib/env";
import { getOrSetCache } from "@/lib/cache/redis";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  const env = getEnv();

  const { value, cacheHit, backend } = await getOrSetCache(
    "nexora:providers:list:v1",
    60,
    async () => ({
      defaultProvider: env.DEFAULT_AI_PROVIDER,
      providers: listConfiguredProviders(),
      models: AI_MODEL_CATALOG,
    })
  );

  return apiSuccess(
    {
      ...value,
      cache: { hit: cacheHit, backend },
    },
    requestId,
    { total: value.models.length }
  );
}
