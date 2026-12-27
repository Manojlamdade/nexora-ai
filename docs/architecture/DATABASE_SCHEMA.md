# Database Schema — NEXORA AI

Managed PostgreSQL schema defined in `prisma/schema.prisma` (21 models + 10 enums):

- **Identity**: `User`, `UserProfile`, `PasskeyCredential`, `Session`
- **Device & E2EE Keys**: `Device`, `DevicePublicKey` (public JWK only; private keys NEVER stored)
- **Agents**: `Agent`, `AgentCapability`, `AgentPermission`
- **Orchestration**: `AgentTask` (`prompt` is NULL in `PRIVATE_E2EE` mode), `AgentExecution`, `TaskEvent`, `TaskDependency`
- **Encrypted Messaging**: `EncryptedMessage` (ciphertext, IV, ephemeral JWK, ECDSA signature, unique nonce, monotonic sequence), `EncryptedAttachment`
- **Governance & Usage**: `ConsentRecord`, `AIProvider`, `UsageRecord`, `AuditEvent`, `Notification`, `KnowledgeSource`, `SystemSetting`

## Migrations

```bash
npx prisma migrate deploy
npm run db:seed
```
