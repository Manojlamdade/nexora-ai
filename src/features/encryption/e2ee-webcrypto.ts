/**
 * NEXORA AI — Standards-Based End-to-End Encryption (Web Crypto API)
 *
 * Protocol:
 * - Identity Signing: ECDSA (P-256) with SHA-256
 * - Key Agreement: Ephemeral ECDH (P-256) per message (forward secrecy)
 * - Key Derivation: HKDF-SHA256 with domain-separated salt & info
 * - Authenticated Encryption: AES-256-GCM with 96-bit random IV
 * - Replay Protection: Unique 128-bit nonce + monotonic sequenceNumber signed inside envelope
 *
 * Works identically in modern browsers (desktop, laptop, Android Chrome) and Node.js 20+ (globalThis.crypto.subtle).
 * Private keys NEVER leave the client device.
 */

export const E2EE_ALGORITHM = "ECDH-P256+HKDF-SHA256+AES-256-GCM" as const;

export interface DeviceKeyBundle {
  identityKeyPair: CryptoKeyPair; // ECDSA P-256
  agreementKeyPair: CryptoKeyPair; // ECDH P-256
  identityPublicJwk: JsonWebKey;
  agreementPublicJwk: JsonWebKey;
  fingerprint: string; // SHA-256 hex digest of identity public key
}

export interface EncryptedEnvelope {
  algorithm: typeof E2EE_ALGORITHM;
  conversationId: string;
  keyVersion: number;
  ciphertext: string; // Base64
  iv: string; // Base64 (12 bytes)
  senderEphemeralKey: JsonWebKey; // Ephemeral ECDH public JWK
  signature: string; // Base64 ECDSA P-256 signature
  sequenceNumber: number;
  nonce: string; // Hex (16 random bytes)
  sentAtIso: string;
}

function getSubtle(): SubtleCrypto {
  const c = globalThis.crypto;
  if (!c?.subtle) {
    throw new Error("Web Crypto API (SubtleCrypto) is unavailable in this environment.");
  }
  return c.subtle;
}

export function bytesToBase64(bytes: Uint8Array): string {
  const NodeBuffer = Reflect.get(globalThis, "Buffer") as
    | { from(data: Uint8Array): { toString(enc: string): string } }
    | undefined;
  if (NodeBuffer) {
    return NodeBuffer.from(bytes).toString("base64");
  }
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const NodeBuffer = Reflect.get(globalThis, "Buffer") as
    | { from(data: string, enc: string): Uint8Array }
    | undefined;
  if (NodeBuffer) {
    return new Uint8Array(NodeBuffer.from(b64, "base64"));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function canonicalizeJwk(jwk: JsonWebKey): string {
  return JSON.stringify({
    kty: jwk.kty,
    crv: jwk.crv,
    x: jwk.x,
    y: jwk.y,
  });
}

export async function computeKeyFingerprint(publicJwk: JsonWebKey): Promise<string> {
  const subtle = getSubtle();
  const data = new TextEncoder().encode(canonicalizeJwk(publicJwk));
  const digest = await subtle.digest("SHA-256", data);
  return bytesToHex(new Uint8Array(digest));
}

/**
 * Human-readable safety number grouped into 5-char chunks for out-of-band device verification.
 */
export function formatSafetyNumber(fingerprintHex: string): string {
  const upper = fingerprintHex.toUpperCase().slice(0, 30);
  return upper.match(/.{1,5}/g)?.join(" ") ?? upper;
}

/**
 * Generate a fresh device identity (ECDSA P-256) and static key agreement pair (ECDH P-256).
 * Note: extractable=false can be used in IndexedDB browser storage; here we keep extractable=false
 * for private keys when storing CryptoKey objects directly in IndexedDB.
 */
export async function generateDeviceKeyBundle(extractable = false): Promise<DeviceKeyBundle> {
  const subtle = getSubtle();
  const identityKeyPair = await subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    extractable,
    ["sign", "verify"]
  );
  const agreementKeyPair = await subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    extractable,
    ["deriveBits"]
  );

  const identityPublicJwk = await subtle.exportKey("jwk", identityKeyPair.publicKey);
  const agreementPublicJwk = await subtle.exportKey("jwk", agreementKeyPair.publicKey);
  const fingerprint = await computeKeyFingerprint(identityPublicJwk);

  return {
    identityKeyPair,
    agreementKeyPair,
    identityPublicJwk,
    agreementPublicJwk,
    fingerprint,
  };
}

async function deriveAesKeyFromEcdh(
  privateEcdhKey: CryptoKey,
  peerPublicEcdhKey: CryptoKey,
  conversationId: string,
  nonce: string
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const sharedBits = await subtle.deriveBits(
    { name: "ECDH", public: peerPublicEcdhKey },
    privateEcdhKey,
    256
  );

  const hkdfBaseKey = await subtle.importKey("raw", sharedBits, "HKDF", false, ["deriveKey"]);
  const enc = new TextEncoder();

  return subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: enc.encode(`nexora-e2ee-salt:${conversationId}`),
      info: enc.encode(`nexora-e2ee-aes256gcm:${nonce}`),
    },
    hkdfBaseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function buildSignaturePayload(params: {
  conversationId: string;
  keyVersion: number;
  sequenceNumber: number;
  nonce: string;
  iv: string;
  ciphertext: string;
  senderEphemeralKey: JsonWebKey;
  sentAtIso: string;
}): ArrayBuffer {
  const canonical = JSON.stringify({
    alg: E2EE_ALGORITHM,
    conversationId: params.conversationId,
    keyVersion: params.keyVersion,
    sequenceNumber: params.sequenceNumber,
    nonce: params.nonce,
    iv: params.iv,
    ciphertext: params.ciphertext,
    epk: canonicalizeJwk(params.senderEphemeralKey),
    sentAtIso: params.sentAtIso,
  });
  const encoded = new TextEncoder().encode(canonical);
  return encoded.buffer.slice(encoded.byteOffset, encoded.byteOffset + encoded.byteLength);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

/**
 * Encrypt a plaintext message on the sender's device using an ephemeral ECDH key pair
 * (providing forward secrecy per message) and sign the envelope with the sender's identity key.
 */
export async function encryptE2EEMessage(params: {
  plaintext: string;
  conversationId: string;
  recipientAgreementPublicJwk: JsonWebKey;
  senderIdentityPrivateKey: CryptoKey;
  sequenceNumber: number;
  keyVersion?: number;
}): Promise<EncryptedEnvelope> {
  const subtle = getSubtle();
  const keyVersion = params.keyVersion ?? 1;

  // Ephemeral key pair per message for forward secrecy
  const ephemeralPair = await subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"]
  );
  const senderEphemeralJwk = await subtle.exportKey("jwk", ephemeralPair.publicKey);
  const recipientPubKey = await subtle.importKey(
    "jwk",
    params.recipientAgreementPublicJwk,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );

  const nonceBytes = new Uint8Array(16);
  const ivBytes = new Uint8Array(12);
  globalThis.crypto.getRandomValues(nonceBytes);
  globalThis.crypto.getRandomValues(ivBytes);
  const nonce = bytesToHex(nonceBytes);
  const iv = bytesToBase64(ivBytes);

  const aesKey = await deriveAesKeyFromEcdh(
    ephemeralPair.privateKey,
    recipientPubKey,
    params.conversationId,
    nonce
  );

  const encodedPlaintext = new TextEncoder().encode(params.plaintext);
  const ciphertextBuf = await subtle.encrypt(
    { name: "AES-GCM", iv: ivBytes, tagLength: 128 },
    aesKey,
    encodedPlaintext
  );
  const ciphertext = bytesToBase64(new Uint8Array(ciphertextBuf));
  const sentAtIso = new Date().toISOString();

  const sigPayload = buildSignaturePayload({
    conversationId: params.conversationId,
    keyVersion,
    sequenceNumber: params.sequenceNumber,
    nonce,
    iv,
    ciphertext,
    senderEphemeralKey: senderEphemeralJwk,
    sentAtIso,
  });

  const signatureBuf = await subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    params.senderIdentityPrivateKey,
    sigPayload
  );

  return {
    algorithm: E2EE_ALGORITHM,
    conversationId: params.conversationId,
    keyVersion,
    ciphertext,
    iv,
    senderEphemeralKey: senderEphemeralJwk,
    signature: bytesToBase64(new Uint8Array(signatureBuf)),
    sequenceNumber: params.sequenceNumber,
    nonce,
    sentAtIso,
  };
}

/**
 * Verify signature, replay protection, and decrypt an E2EE envelope on the recipient device.
 */
export async function decryptE2EEMessage(params: {
  envelope: EncryptedEnvelope;
  recipientAgreementPrivateKey: CryptoKey;
  senderIdentityPublicJwk: JsonWebKey;
  seenNonces?: Set<string>;
  minSequenceNumber?: number;
}): Promise<string> {
  const { envelope } = params;
  const subtle = getSubtle();

  if (envelope.algorithm !== E2EE_ALGORITHM) {
    throw new Error(`Unsupported E2EE algorithm: ${envelope.algorithm}`);
  }
  if (params.seenNonces?.has(envelope.nonce)) {
    throw new Error("Replay detected: nonce has already been processed.");
  }
  if (
    params.minSequenceNumber !== undefined &&
    envelope.sequenceNumber < params.minSequenceNumber
  ) {
    throw new Error("Replay detected: sequence number is older than expected.");
  }

  // 1. Verify ECDSA signature over envelope metadata + ciphertext
  const senderIdentityPub = await subtle.importKey(
    "jwk",
    params.senderIdentityPublicJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["verify"]
  );

  const sigPayload = buildSignaturePayload({
    conversationId: envelope.conversationId,
    keyVersion: envelope.keyVersion,
    sequenceNumber: envelope.sequenceNumber,
    nonce: envelope.nonce,
    iv: envelope.iv,
    ciphertext: envelope.ciphertext,
    senderEphemeralKey: envelope.senderEphemeralKey,
    sentAtIso: envelope.sentAtIso,
  });

  const sigValid = await subtle.verify(
    { name: "ECDSA", hash: "SHA-256" },
    senderIdentityPub,
    toArrayBuffer(base64ToBytes(envelope.signature)),
    sigPayload
  );

  if (!sigValid) {
    throw new Error("Integrity verification failed: invalid envelope signature.");
  }

  // 2. Derive symmetric key using recipient static private key + sender ephemeral public key
  const senderEphemeralPub = await subtle.importKey(
    "jwk",
    envelope.senderEphemeralKey,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );

  const aesKey = await deriveAesKeyFromEcdh(
    params.recipientAgreementPrivateKey,
    senderEphemeralPub,
    envelope.conversationId,
    envelope.nonce
  );

  // 3. Decrypt and authenticate ciphertext via AES-256-GCM
  const plaintextBuf = await subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(base64ToBytes(envelope.iv)), tagLength: 128 },
    aesKey,
    toArrayBuffer(base64ToBytes(envelope.ciphertext))
  );

  params.seenNonces?.add(envelope.nonce);
  return new TextDecoder().decode(plaintextBuf);
}
