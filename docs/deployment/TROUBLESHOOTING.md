# Troubleshooting — NEXORA AI

- **Auth / DB routes return `503 DATABASE_NOT_CONFIGURED`**: Set `DATABASE_URL` and `DIRECT_URL` in `.env.local`, then run `npx prisma db push && npm run db:seed`.
- **Cloud provider falls back to Local Engine**: Expected behavior when the corresponding API key (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, or `OLLAMA_BASE_URL`) is empty.
- **Task returns `AWAITING_CONSENT`**: Either `privacyMode` is `PRIVATE_E2EE` with a cloud provider, or explicit consent checkbox was not checked.
- **Prisma client missing**: Run `npx prisma generate`.
