export type PrivacyMode = "PRIVATE_E2EE" | "CLOUD_AI_CONSENTED" | "LOCAL_AI_ONLY";

export type ExecutionMode = "SEQUENTIAL" | "PARALLEL";

export type TaskStatus =
  | "PENDING"
  | "AWAITING_CONSENT"
  | "AWAITING_APPROVAL"
  | "QUEUED"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED"
  | "TIMED_OUT";

export type AgentStatus = "IDLE" | "RUNNING" | "DEGRADED" | "DISABLED";

export type DevicePlatform =
  | "DESKTOP_WEB"
  | "LAPTOP_WEB"
  | "ANDROID_WEB"
  | "ANDROID_TABLET_WEB"
  | "OTHER_WEB";

export type DeviceTrustStatus = "PENDING_VERIFICATION" | "VERIFIED" | "REVOKED";

export type UserRole = "USER" | "ADMIN" | "AUDITOR";

export type ProviderSlug =
  | "local-deterministic"
  | "openai"
  | "anthropic"
  | "gemini"
  | "ollama";

export interface AIModelDefinition {
  id: string;
  name: string;
  providerSlug: ProviderSlug;
  contextWindow: number;
  costPer1kInputUsd: number;
  costPer1kOutputUsd: number;
  tier: "fast" | "balanced" | "reasoning" | "local";
  description: string;
}

export interface AgentCapabilityDef {
  key: string;
  label: string;
  description: string;
}

export interface AgentPermissionDef {
  scope: string;
  level: "READ" | "WRITE" | "EXECUTE" | "DENY";
  description: string;
  requiresAuth?: boolean;
}

export interface AgentDefinition {
  id: string;
  slug: string;
  name: string;
  role: string;
  description: string;
  capabilities: AgentCapabilityDef[];
  permissions: AgentPermissionDef[];
  defaultTimeoutMs: number;
  maxRetries: number;
  maxRecursionDepth: number;
  inputSchema: Record<string, unknown>;
  outputSchema: Record<string, unknown>;
  accentColor: string;
}

export interface ExecutionStepPlan {
  stepOrder: number;
  agentSlug: string;
  objective: string;
  dependsOnSteps: number[];
  executionGroup: number;
  estimatedTimeoutMs: number;
  requiresApproval: boolean;
}

export interface OrchestrationPlan {
  taskId: string;
  classification: string;
  executionMode: ExecutionMode;
  privacyMode: PrivacyMode;
  providerSlug: ProviderSlug;
  reasoning: string;
  steps: ExecutionStepPlan[];
  maxRecursionDepth: number;
  createdAt: string;
}

export interface AgentExecutionResult {
  agentSlug: string;
  stepOrder: number;
  status: "COMPLETED" | "FAILED" | "TIMED_OUT";
  summary: string;
  artifacts?: Record<string, unknown>;
  warnings?: string[];
  tokensUsed: number;
  estimatedCostUsd: number;
  latencyMs: number;
  attempt: number;
  providerUsed: ProviderSlug;
  modelUsed: string;
}

export interface ApiSuccessResponse<T> {
  ok: true;
  data: T;
  meta?: {
    requestId: string;
    page?: number;
    limit?: number;
    total?: number;
    hasMore?: boolean;
  };
}

export interface ApiErrorResponse {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta: {
    requestId: string;
  };
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  displayName: string;
  mfaEnabled: boolean;
  sessionId: string;
  deviceId: string | null;
}
