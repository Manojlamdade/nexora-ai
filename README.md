# NEXORA AI

**One Intelligence. Multiple Agents. Unlimited Possibilities.**

NEXORA AI is a desktop-first, fully responsive Progressive Web App (PWA) autonomous multi-agent AI platform built with **Next.js App Router**, **TypeScript (strict)**, **Tailwind CSS**, **PostgreSQL + Prisma ORM**, and **Web Crypto API End-to-End Encryption (E2EE)**.

## Key Features

- **8 Specialized Least-Privilege Agents**: Master Orchestrator, Research, Coding, Analysis, Writing, Security, QA, and Knowledge agents with strict schemas, timeouts, retries, and recursion limits (`maxRecursionDepth = 3`).
- **Real Multi-Agent Orchestration Engine**: Parallel & sequential DAG execution, prompt-injection screening, explicit cloud-AI consent enforcement, and zero-egress local deterministic fallback.
- **Genuine Client-Side E2EE**: Ephemeral ECDH P-256 + HKDF-SHA256 + AES-256-GCM + ECDSA P-256 signatures. Private keys are stored only in browser IndexedDB (never transmitted to the server).
- **Clear Privacy Boundaries**: `PRIVATE_E2EE` messages are never decrypted by servers or sent to cloud AI providers. Cloud inference requires explicit user consent.
- **Desktop-First Responsive PWA**: Adapts smoothly from 360px Android mobile through tablet, laptop, and 1920px desktop. Safe Service Worker never caches API responses or encryption keys.
- **Vercel Deployment Ready**: Stateless serverless API routes (`/api/v1/*`), managed PostgreSQL via Prisma, `.env.example`, `vercel.json`, `Dockerfile`, and GitHub Actions CI.

## Quick Start

```bash
npm install
cp .env.example .env.local
npx prisma generate
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Database Setup (Optional for Local Workspace Preview, Required for Accounts & Persistence)

```bash
npx prisma db push
npm run db:seed
```

## Verification Commands

```bash
npm run typecheck
npm test
npm run build
```

## Documentation

All engineering, security, cryptography, and deployment guides live in [`docs/`](./docs/) and [`SECURITY.md`](./SECURITY.md).

## Milestone Progress

- [x] M1: Workspace inspection, architecture, and schema design
- [x] M2: Project init, design system, and responsive navigation
- [x] M3: PostgreSQL Prisma schema (21 models), auth, and 14 versioned API routes
- [x] M4: Genuine Web Crypto E2EE protocol and IndexedDB device keystore
- [x] M5–M6: 8-agent registry and live Master Orchestrator engine
- [x] M7: All 16 responsive screens including live AI Workspace and Device Manager
- [x] M8: Installable PWA manifest, safe Service Worker, offline fallback, and icons
- [x] M9: Automated unit + security tests and defensive hardening
- [x] M10: Vercel deployment configuration, CI workflow, and documentation
