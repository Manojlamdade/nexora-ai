import { NextRequest } from "next/server";
import { apiError, apiSuccess, getRequestId } from "@/lib/security/api-helpers";
import { getCurrentUser } from "@/lib/security/session";
import { isDatabaseConfigured } from "@/lib/env";
import { prisma } from "@/lib/database/prisma";

export async function GET(req: NextRequest) {
  const requestId = getRequestId(req);
  if (!isDatabaseConfigured()) {
    return apiSuccess(
      {
        summary: { totalTokens: 0, totalCostUsd: 0, recordCount: 0 },
        records: [],
        databaseConfigured: false,
      },
      requestId
    );
  }

  const user = await getCurrentUser();
  if (!user) return apiError("UNAUTHORIZED", "Authentication required.", requestId, 401);

  const records = await prisma.usageRecord.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const totalTokens = records.reduce((sum, r) => sum + r.totalTokens, 0);
  const totalCostUsd = Number(records.reduce((sum, r) => sum + r.costUsd, 0).toFixed(6));

  return apiSuccess(
    {
      summary: { totalTokens, totalCostUsd, recordCount: records.length },
      records,
      databaseConfigured: true,
    },
    requestId
  );
}
