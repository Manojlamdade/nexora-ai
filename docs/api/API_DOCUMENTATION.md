# API Documentation — NEXORA AI (`/api/v1`)

All endpoints return a standardized envelope with `X-Request-Id` and `Cache-Control: no-store`:

- Success: `{ "ok": true, "data": { ... }, "meta": { "requestId": "..." } }`
- Error: `{ "ok": false, "error": { "code": "...", "message": "..." }, "meta": { "requestId": "..." } }`

## Endpoints

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/v1/health` | GET | Service, database, agent, and provider health check |
| `/api/v1/auth` | GET, POST | Session status, register, login, logout, MFA setup & verify |
| `/api/v1/users` | GET, PATCH | Authenticated user profile |
| `/api/v1/devices` | GET, POST, PATCH | Device public-key registration, verification & revocation |
| `/api/v1/agents` | GET | 8-agent registry with capabilities and permissions |
| `/api/v1/tasks` | GET, POST | List saved tasks / execute live multi-agent orchestration |
| `/api/v1/executions` | GET | Agent execution history & telemetry |
| `/api/v1/messages` | GET, POST | Ciphertext-only E2EE message relay with replay checks |
| `/api/v1/encryption` | GET, POST | E2EE protocol metadata & public key rotation |
| `/api/v1/consent` | GET, POST | Explicit consent audit records |
| `/api/v1/providers` | GET | Configured AI providers, models, costs & privacy policy notes |
| `/api/v1/usage` | GET | Token and cost analytics |
| `/api/v1/notifications` | GET, PATCH | Read & acknowledge notifications |
| `/api/v1/settings` | GET, PUT | User settings key/value store |
