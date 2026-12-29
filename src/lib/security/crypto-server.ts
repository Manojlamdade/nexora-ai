import crypto from "crypto";

const ARGON2_MEMORY_KIB = 19456; // OWASP recommended 19 MiB
const ARGON2_PASSES = 2;
const ARGON2_PARALLELISM = 1;
const ARGON2_TAG_LEN = 32;

const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_COST = 16384;
const SCRYPT_BLOCK_SIZE = 8;
const SCRYPT_PARALLEL = 1;

/**
 * Hash a password using Argon2id (OWASP recommended) via Node.js crypto.argon2Sync,
 * with scrypt fallback if running on a runtime without built-in Argon2id.
 * Format: argon2id$v=19$m=19456,t=2,p=1$<saltB64>$<hashB64>
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const argon2SyncFn = (crypto as unknown as {
    argon2Sync?: (
      alg: string,
      opts: {
        message: string;
        nonce: Buffer;
        parallelism: number;
        memory: number;
        passes: number;
        tagLength: number;
      }
    ) => Buffer;
  }).argon2Sync;

  if (typeof argon2SyncFn === "function") {
    const derived = argon2SyncFn("argon2id", {
      message: password,
      nonce: salt,
      parallelism: ARGON2_PARALLELISM,
      memory: ARGON2_MEMORY_KIB,
      passes: ARGON2_PASSES,
      tagLength: ARGON2_TAG_LEN,
    });
    return `argon2id$v=19$m=${ARGON2_MEMORY_KIB},t=${ARGON2_PASSES},p=${ARGON2_PARALLELISM}$${salt.toString("base64url")}$${derived.toString("base64url")}`;
  }

  const derived = crypto.scryptSync(password, salt, SCRYPT_KEY_LENGTH, {
    N: SCRYPT_COST,
    r: SCRYPT_BLOCK_SIZE,
    p: SCRYPT_PARALLEL,
  });
  return `scrypt$${SCRYPT_COST}$${SCRYPT_BLOCK_SIZE}$${SCRYPT_PARALLEL}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

/**
 * Verify a password against stored Argon2id (or legacy scrypt) hash using constant-time comparison.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (storedHash.startsWith("argon2id$")) {
    const parts = storedHash.split("$");
    if (parts.length !== 5) return false;
    const paramPairs = Object.fromEntries(
      (parts[2] ?? "").split(",").map((kv) => kv.split("="))
    );
    const memory = Number(paramPairs.m);
    const passes = Number(paramPairs.t);
    const parallelism = Number(paramPairs.p);
    const saltB64 = parts[3];
    const expectedB64 = parts[4];
    if (!memory || !passes || !parallelism || !saltB64 || !expectedB64) return false;

    const argon2SyncFn = (crypto as unknown as {
      argon2Sync?: (
        alg: string,
        opts: {
          message: string;
          nonce: Buffer;
          parallelism: number;
          memory: number;
          passes: number;
          tagLength: number;
        }
      ) => Buffer;
    }).argon2Sync;
    if (typeof argon2SyncFn !== "function") return false;

    const salt = Buffer.from(saltB64, "base64url");
    const expected = Buffer.from(expectedB64, "base64url");
    const actual = argon2SyncFn("argon2id", {
      message: password,
      nonce: salt,
      parallelism,
      memory,
      passes,
      tagLength: expected.length,
    });
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  }

  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const saltHex = parts[4];
  const expectedHex = parts[5];
  if (!n || !r || !p || !saltHex || !expectedHex) return false;

  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(expectedHex, "hex");
  const actual = crypto.scryptSync(password, salt, expected.length, { N: n, r, p });
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

/**
 * Generate a cryptographically secure opaque session token.
 */
export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

/**
 * Hash a token with SHA-256 before storing in PostgreSQL.
 */
export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

/**
 * Constant-time string equality check.
 */
export function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Derive a 32-byte server encryption key from AUTH_SESSION_SECRET for encrypting
 * server-side secrets (like TOTP MFA seeds — NEVER used for E2EE user messages).
 */
function deriveServerKey(secret: string): Buffer {
  return crypto.hkdfSync(
    "sha256",
    Buffer.from(secret, "utf8"),
    Buffer.from("nexora-ai-server-envelope-v1", "utf8"),
    Buffer.from("aes-256-gcm-key", "utf8"),
    32
  ) as unknown as Buffer;
}

export function encryptServerSecret(plaintext: string, secret: string): string {
  const key = deriveServerKey(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptServerSecret(envelope: string, secret: string): string {
  const [ivB64, tagB64, dataB64] = envelope.split(".");
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error("Invalid encrypted secret envelope");
  }
  const key = deriveServerKey(secret);
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64url")
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64url")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

// ==================================================
// RFC 6238 TOTP (MFA)
// ==================================================

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function generateTotpSecret(bytes = 20): string {
  const buf = crypto.randomBytes(bytes);
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32Decode(encoded: string): Buffer {
  const cleaned = encoded.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpCode(secretBase32: string, timestampMs = Date.now(), stepSeconds = 30): string {
  const key = base32Decode(secretBase32);
  const counter = Math.floor(timestampMs / 1000 / stepSeconds);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter), 0);
  const hmac = crypto.createHmac("sha1", key).update(counterBuf).digest();
  const offset = (hmac[hmac.length - 1] ?? 0) & 0x0f;
  const binCode =
    (((hmac[offset] ?? 0) & 0x7f) << 24) |
    (((hmac[offset + 1] ?? 0) & 0xff) << 16) |
    (((hmac[offset + 2] ?? 0) & 0xff) << 8) |
    ((hmac[offset + 3] ?? 0) & 0xff);
  return String(binCode % 1_000_000).padStart(6, "0");
}

export function verifyTotpCode(
  secretBase32: string,
  code: string,
  windowSteps = 1,
  timestampMs = Date.now()
): boolean {
  const normalized = code.trim();
  if (!/^\d{6}$/.test(normalized)) return false;
  for (let delta = -windowSteps; delta <= windowSteps; delta++) {
    const candidate = generateTotpCode(secretBase32, timestampMs + delta * 30_000);
    if (safeEqualStrings(candidate, normalized)) return true;
  }
  return false;
}
