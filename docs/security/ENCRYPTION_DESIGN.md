# End-to-End Encryption Design — NEXORA AI

Implemented in `src/features/encryption/e2ee-webcrypto.ts` and `src/features/encryption/key-store.ts` using standard Web Crypto API primitives only (no custom crypto algorithms).

- **Identity Signing**: ECDSA (P-256) with SHA-256
- **Forward Secrecy**: Ephemeral ECDH (P-256) key pair generated per message
- **Key Derivation**: HKDF-SHA256 with domain-separated salt (`conversationId`) and info (`nonce`)
- **AEAD Cipher**: AES-256-GCM with random 96-bit IV and 128-bit authentication tag
- **Replay Protection**: Unique 128-bit nonce + monotonic `sequenceNumber` signed in envelope
- **Key Storage**: Non-extractable `CryptoKey` objects in browser IndexedDB

## Privacy Boundary

- `PRIVATE_E2EE`: Server stores ciphertext only; cloud AI providers cannot decrypt it.
- `CLOUD_AI_CONSENTED`: Explicit consent required before sending plaintext to OpenAI, Anthropic, or Gemini. Never labeled as E2EE.
