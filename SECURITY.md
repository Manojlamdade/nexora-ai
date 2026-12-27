# Security Policy — NEXORA AI

## Reporting a Vulnerability

Please report suspected security vulnerabilities privately to the repository maintainers with reproduction steps and impact details. Do not disclose active vulnerabilities publicly before a fix is released.

## Security Architecture Highlights

- **Passwords**: Hashed with Node.js `crypto.scrypt` using a unique 16-byte random salt and verified with `crypto.timingSafeEqual`.
- **Sessions**: Opaque 256-bit tokens hashed with SHA-256 before PostgreSQL storage. Delivered in `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookies.
- **MFA**: RFC 6238 TOTP seeds encrypted at rest using HKDF-derived AES-256-GCM.
- **E2EE**: Client-side Web Crypto API (`ECDH-P256 + HKDF-SHA256 + AES-256-GCM` with per-message ephemeral keys and `ECDSA-P256` signatures). Private keys stay in browser IndexedDB and never leave the device.
- **Privacy Boundary**: Cloud AI providers receive plaintext only in `CLOUD_AI_CONSENTED` mode after explicit user confirmation. They never receive `PRIVATE_E2EE` payloads.
- **Transport & Web Defenses**: HSTS, strict CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, same-origin CSRF checks, sliding-window rate limiting, and structured log redaction.
- **Agent Safety**: Least-privilege permissions, denied unrestricted shell/FS access, prompt-injection screening, and bounded recursion (`maxRecursionDepth = 3`).
