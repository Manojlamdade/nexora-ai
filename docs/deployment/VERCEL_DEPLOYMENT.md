# Vercel Deployment Guide — NEXORA AI

1. **Provision Managed PostgreSQL** (e.g., Neon, Supabase, or Railway) compatible with Vercel.
2. **Import Repository to Vercel** (GitHub integration).
3. **Configure Environment Variables** in Vercel Project Settings (mirroring `.env.example`):
   - `DATABASE_URL` and `DIRECT_URL`
   - `AUTH_SESSION_SECRET` (generate with `openssl rand -hex 32`)
   - `ALLOWED_ORIGINS` (your production domain, e.g., `https://nexora.yourdomain.com`)
   - Optional server-side AI keys: `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `OLLAMA_BASE_URL`
4. **Run Migrations & Seed**:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
5. **External Workers**: Do not run long-lived queues inside Vercel serverless functions; attach an external worker service authenticated via `WORKER_AUTH_TOKEN` and `REDIS_URL`.
6. **Verify**: Check `https://<your-domain>/api/v1/health`.

> Do not deploy to production until you have reviewed environment secrets and approved deployment.
