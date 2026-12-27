# System Architecture — NEXORA AI

## High-Level Layers

1. **Responsive Web Client (Next.js App Router + React 19 + Tailwind v4)**
   - Desktop-first collapsible sidebar + mobile/tablet slide-over drawer.
   - Installable PWA with safe static-only Service Worker (`public/sw.js`).
   - Client-side Web Crypto E2EE engine and IndexedDB non-extractable keystore.

2. **Serverless API Layer (`/api/v1/*`)**
   - 14 versioned REST route handlers with Zod validation, request IDs, standardized JSON envelopes, CSRF checks, and rate limiting.
   - Designed for Vercel serverless compatibility (zero local filesystem persistence).

3. **Orchestration Engine (`src/server/orchestration/engine.ts`)**
   - Screens prompts for injection/tool abuse, enforces privacy & consent boundaries, classifies intent, builds parallel/sequential DAG plans, enforces `maxRecursionDepth=3`, executes with timeout & retries, and synthesizes results.

4. **Data & External Worker Readiness**
   - PostgreSQL via Prisma ORM (`prisma/schema.prisma`, 21 normalized models).
   - Distributed background queues (`REDIS_URL` / external worker service) should be used for long-running persistent jobs outside Vercel serverless execution limits.
