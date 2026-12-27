import { NextRequest } from "next/server";
import { apiSuccess, getRequestId } from "@/lib/security/api-helpers";
import { AI_MODEL_CATALOG, listConfiguredProviders } from "@/lib/ai-providers";
import { getEnv } from "@/lib/env";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  const env = getEnv();
  const providers = listConfiguredProviders();
  return apiSuccess(
    {
      defaultProvider: env.DEFAULT_AI_PROVIDER,
      providers,
      models: AI_MODEL_CATALOG,
    },
    requestId,
    { total: AI_MODEL_CATALOG.length }
  );
}
