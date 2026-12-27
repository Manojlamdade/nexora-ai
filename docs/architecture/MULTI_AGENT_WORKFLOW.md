# Multi-Agent Workflow — NEXORA AI

Pipeline executed by `src/server/orchestration/engine.ts`:

1. User Request -> Authentication -> Privacy & Consent Validation
2. Prompt Injection & Tool-Abuse Screening (`inspectPromptSecurity`)
3. Task Classification & Least-Privilege Agent Selection
4. Execution Plan Generation (DAG groups for `PARALLEL` or `SEQUENTIAL` execution)
5. Bounded Execution with Timeout, Retry Policy, and `maxRecursionDepth = 3`
6. Result Validation, Aggregation & Final Synthesis by Master Orchestrator

All 8 agents are registered in `src/server/agents/registry.ts` with explicit capabilities, denied scopes (`shell:execute`, `e2ee:plaintext`, `prod:mutate`), and SLAs.
