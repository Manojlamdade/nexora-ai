# Testing Guide — NEXORA AI

Run automated tests:
```bash
npm test
```

Run strict TypeScript verification:
```bash
npm run typecheck
```

Run full production build:
```bash
npm run build
```

## Test Coverage

- `tests/unit/orchestration.test.ts` — Classification, parallel/sequential DAG plans, local execution, privacy boundary, consent gate, recursion limit.
- `tests/security/e2ee.test.ts` — Real Web Crypto ECDH P-256 + HKDF + AES-256-GCM + ECDSA round-trip, tamper detection, replay rejection.
- `tests/security/security-controls.test.ts` — `scrypt` password hashing, server envelope AES-GCM, TOTP MFA, prompt injection guard, rate limiting.
- `tests/unit/validation.test.ts` — Zod input validation and defaults.

## Responsive Viewports to Check

360px, 390px, 430px (Android mobile), 768px (tablet), 1024px (laptop), 1280px, 1440px, 1920px (desktop).
