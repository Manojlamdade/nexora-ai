import type { AgentDefinition } from "@/types";

export const AGENT_REGISTRY: AgentDefinition[] = [
  {
    id: "agent-01-master",
    slug: "master-orchestrator",
    name: "Master Orchestrator",
    role: "Central Coordinator & Planner",
    description:
      "Understands user requests, classifies tasks, builds DAG execution plans, selects least-privilege agents, enforces recursion and resource limits, tracks execution, handles retries/failures, and synthesizes the final response.",
    capabilities: [
      { key: "classify_task", label: "Task Classification", description: "Routes intent to optimal specialist agents." },
      { key: "plan_execution", label: "DAG Planning", description: "Creates parallel and sequential step plans." },
      { key: "aggregate_results", label: "Result Synthesis", description: "Merges and validates outputs from sub-agents." },
      { key: "enforce_guardrails", label: "Guardrail Enforcement", description: "Prevents unbounded recursion and privacy leaks." },
    ],
    permissions: [
      { scope: "agents:delegate", level: "EXECUTE", description: "Delegate subtasks up to maxRecursionDepth=3." },
      { scope: "tasks:read", level: "READ", description: "Read status and events for owned tasks." },
      { scope: "shell:execute", level: "DENY", description: "Unrestricted shell commands are strictly forbidden." },
      { scope: "e2ee:plaintext", level: "DENY", description: "Cannot decrypt PRIVATE_E2EE payloads." },
    ],
    defaultTimeoutMs: 45000,
    maxRetries: 2,
    maxRecursionDepth: 3,
    inputSchema: { type: "object", required: ["prompt", "privacyMode"] },
    outputSchema: { type: "object", required: ["plan", "summary", "executions"] },
    accentColor: "#6366f1",
  },
  {
    id: "agent-02-research",
    slug: "research-agent",
    name: "Research Agent",
    role: "Approved-Source Analyst",
    description:
      "Researches approved sources, analyzes technical and domain documentation, summarizes findings with clear references, and explicitly flags uncertainty and knowledge gaps.",
    capabilities: [
      { key: "source_synthesis", label: "Source Synthesis", description: "Distills multi-document insights." },
      { key: "citation_tracking", label: "Citation Tracking", description: "Maintains traceable reference notes." },
      { key: "uncertainty_flagging", label: "Uncertainty Detection", description: "Highlights assumptions and open questions." },
    ],
    permissions: [
      { scope: "knowledge:read", level: "READ", description: "Read approved knowledge sources." },
      { scope: "network:approved_only", level: "READ", description: "No arbitrary SSRF or internal IP access." },
      { scope: "files:write", level: "DENY", description: "Read-only research sandbox." },
    ],
    defaultTimeoutMs: 30000,
    maxRetries: 2,
    maxRecursionDepth: 1,
    inputSchema: { type: "object", required: ["objective"] },
    outputSchema: { type: "object", required: ["summary", "findings", "uncertainties"] },
    accentColor: "#38bdf8",
  },
  {
    id: "agent-03-coding",
    slug: "coding-agent",
    name: "Coding Agent",
    role: "Architecture & Code Engineer",
    description:
      "Generates strict TypeScript and production code, analyzes project structure, detects bugs, proposes minimal refactors, and outputs structured implementation reports.",
    capabilities: [
      { key: "code_generation", label: "Code Generation", description: "Produces clean, typed implementations." },
      { key: "bug_detection", label: "Bug Analysis", description: "Identifies defects and edge cases." },
      { key: "architecture_review", label: "Refactor Advice", description: "Recommends maintainable patterns." },
    ],
    permissions: [
      { scope: "code:analyze", level: "READ", description: "Analyze user-provided snippets and specs." },
      { scope: "code:propose", level: "WRITE", description: "Produce code diffs and implementation guides." },
      { scope: "shell:execute", level: "DENY", description: "No unrestricted host shell access." },
    ],
    defaultTimeoutMs: 35000,
    maxRetries: 2,
    maxRecursionDepth: 1,
    inputSchema: { type: "object", required: ["objective"] },
    outputSchema: { type: "object", required: ["summary", "recommendations"] },
    accentColor: "#818cf8",
  },
  {
    id: "agent-04-analysis",
    slug: "analysis-agent",
    name: "Analysis Agent",
    role: "Data & KPI Specialist",
    description:
      "Analyzes structured datasets, performs deterministic calculations, uncovers trends and anomalies, and delivers concise analytical briefings.",
    capabilities: [
      { key: "dataset_profiling", label: "Dataset Profiling", description: "Extracts distributions and outliers." },
      { key: "metric_modeling", label: "KPI Modeling", description: "Computes ratios, growth, and forecasts." },
      { key: "anomaly_detection", label: "Pattern Detection", description: "Flags unexpected metric shifts." },
    ],
    permissions: [
      { scope: "analytics:read", level: "READ", description: "Read authorized usage/dataset metrics." },
      { scope: "compute:sandbox", level: "EXECUTE", description: "Deterministic in-memory calculations." },
    ],
    defaultTimeoutMs: 25000,
    maxRetries: 2,
    maxRecursionDepth: 1,
    inputSchema: { type: "object", required: ["objective"] },
    outputSchema: { type: "object", required: ["summary", "metrics"] },
    accentColor: "#2dd4bf",
  },
  {
    id: "agent-05-writing",
    slug: "writing-agent",
    name: "Writing Agent",
    role: "Communications & Documentation",
    description:
      "Drafts executive reports, technical specifications, user guides, and polished emails adapted to audience, tone, and clarity standards.",
    capabilities: [
      { key: "technical_docs", label: "Technical Writing", description: "Structured specs, READMEs, and SOPs." },
      { key: "executive_briefs", label: "Executive Reports", description: "Concise decision-ready summaries." },
      { key: "email_drafting", label: "Email Drafting", description: "Clear, polite external communications." },
    ],
    permissions: [
      { scope: "documents:draft", level: "WRITE", description: "Generate draft text returned to user." },
      { scope: "email:send", level: "DENY", description: "Never sends external emails autonomously.", requiresAuth: true },
    ],
    defaultTimeoutMs: 25000,
    maxRetries: 2,
    maxRecursionDepth: 1,
    inputSchema: { type: "object", required: ["objective"] },
    outputSchema: { type: "object", required: ["summary", "draft"] },
    accentColor: "#a78bfa",
  },
  {
    id: "agent-06-security",
    slug: "security-agent",
    name: "Security Agent",
    role: "AppSec & Threat Modeling",
    description:
      "Audits code and architecture for OWASP vulnerabilities, secret exposure, auth bypasses, prompt injection, SSRF, and dependency risks.",
    capabilities: [
      { key: "owasp_review", label: "OWASP Review", description: "Checks injection, XSS, CSRF, and access control." },
      { key: "threat_modeling", label: "Threat Modeling", description: "Maps trust boundaries and mitigations." },
      { key: "secret_scanning", label: "Secret Detection", description: "Flags hardcoded tokens and unsafe logging." },
    ],
    permissions: [
      { scope: "security:audit", level: "READ", description: "Inspect code and policies for weaknesses." },
      { scope: "secrets:read", level: "DENY", description: "Never reads production credentials." },
    ],
    defaultTimeoutMs: 30000,
    maxRetries: 1,
    maxRecursionDepth: 1,
    inputSchema: { type: "object", required: ["objective"] },
    outputSchema: { type: "object", required: ["summary", "findings", "severity"] },
    accentColor: "#f43f5e",
  },
  {
    id: "agent-07-qa",
    slug: "qa-agent",
    name: "QA Agent",
    role: "Verification & Test Engineer",
    description:
      "Designs test matrices, validates acceptance criteria, identifies regressions and responsive UI edge cases, and produces actionable defect reports.",
    capabilities: [
      { key: "test_planning", label: "Test Planning", description: "Covers unit, integration, E2E, and security checks." },
      { key: "regression_checks", label: "Regression Detection", description: "Spots behavioral drift across changes." },
      { key: "responsive_audit", label: "Responsive Audit", description: "Validates 360px–1920px viewport standards." },
    ],
    permissions: [
      { scope: "tests:propose", level: "EXECUTE", description: "Generate and evaluate authorized test assertions." },
      { scope: "prod:mutate", level: "DENY", description: "No mutating access to production databases." },
    ],
    defaultTimeoutMs: 25000,
    maxRetries: 2,
    maxRecursionDepth: 1,
    inputSchema: { type: "object", required: ["objective"] },
    outputSchema: { type: "object", required: ["summary", "testCases"] },
    accentColor: "#34d399",
  },
  {
    id: "agent-08-knowledge",
    slug: "knowledge-agent",
    name: "Knowledge Agent",
    role: "Permission-Aware Retrieval",
    description:
      "Manages approved internal knowledge sources, performs permission-aware document search, and strictly honors user privacy mode boundaries.",
    capabilities: [
      { key: "permission_retrieval", label: "Permission-Aware RAG", description: "Filters results by user and agent scope." },
      { key: "knowledge_curation", label: "Source Curation", description: "Indexes tags, summaries, and retention rules." },
    ],
    permissions: [
      { scope: "knowledge:read", level: "READ", description: "Only accesses user-authorized sources." },
      { scope: "knowledge:private_override", level: "DENY", description: "Cannot expose private E2EE documents to cloud agents." },
    ],
    defaultTimeoutMs: 20000,
    maxRetries: 2,
    maxRecursionDepth: 1,
    inputSchema: { type: "object", required: ["objective"] },
    outputSchema: { type: "object", required: ["summary", "matchedSources"] },
    accentColor: "#fbbf24",
  },
];

export function getAgentBySlug(slug: string): AgentDefinition | undefined {
  return AGENT_REGISTRY.find((agent) => agent.slug === slug);
}

export function getSpecialistAgents(): AgentDefinition[] {
  return AGENT_REGISTRY.filter((agent) => agent.slug !== "master-orchestrator");
}
