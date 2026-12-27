# Threat Model (STRIDE) — NEXORA AI

| Threat Category | Attack Vector | Mitigation |
| --- | --- | --- |
| Spoofing | Credential stuffing / session theft | `scrypt` salted hashes, SHA-256 hashed session tokens, HttpOnly/SameSite/Secure cookies, TOTP MFA |
| Tampering | Ciphertext modification / CSRF | ECDSA-P256 envelope signatures, AES-256-GCM auth tag, same-origin CSRF verification |
| Repudiation | Denied consent or security actions | Append-only `AuditEvent` table without sensitive plaintext/secrets |
| Information Disclosure | Plaintext leakage to server/cloud/logs | E2EE ciphertext-only DB storage, strict consent gate, automatic log redaction, safe SW cache policy |
| Denial of Service | API flooding / recursive agent loops | Sliding-window rate limiting, `maxRecursionDepth = 3`, `maxSteps = 8`, per-agent timeouts |
| Elevation of Privilege | Prompt injection / tool abuse / SSRF | `inspectPromptSecurity`, denied `shell:execute` & arbitrary FS permissions, Zod validation |
