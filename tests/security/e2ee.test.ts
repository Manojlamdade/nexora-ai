import { describe, it, expect } from "vitest";
import {
  generateDeviceKeyBundle,
  encryptE2EEMessage,
  decryptE2EEMessage,
  formatSafetyNumber,
} from "@/features/encryption/e2ee-webcrypto";

describe("E2EE Web Crypto Protocol (ECDH-P256 + HKDF + AES-256-GCM + ECDSA)", () => {
  it("encrypts on sender and decrypts on authorized recipient device", async () => {
    const alice = await generateDeviceKeyBundle(false);
    const bob = await generateDeviceKeyBundle(false);

    const secretText = "NEXORA E2EE confidential payload — server cannot read this.";
    const envelope = await encryptE2EEMessage({
      plaintext: secretText,
      conversationId: "conv-alice-bob",
      recipientAgreementPublicJwk: bob.agreementPublicJwk,
      senderIdentityPrivateKey: alice.identityKeyPair.privateKey,
      sequenceNumber: 1,
    });

    expect(envelope.ciphertext).not.toContain(secretText);

    const seenNonces = new Set<string>();
    const decrypted = await decryptE2EEMessage({
      envelope,
      recipientAgreementPrivateKey: bob.agreementKeyPair.privateKey,
      senderIdentityPublicJwk: alice.identityPublicJwk,
      seenNonces,
      minSequenceNumber: 1,
    });

    expect(decrypted).toBe(secretText);
    expect(formatSafetyNumber(alice.fingerprint).split(" ").length).toBeGreaterThanOrEqual(5);
  });

  it("rejects tampered ciphertext via ECDSA signature verification", async () => {
    const alice = await generateDeviceKeyBundle(false);
    const bob = await generateDeviceKeyBundle(false);

    const envelope = await encryptE2EEMessage({
      plaintext: "Integrity test",
      conversationId: "conv-tamper",
      recipientAgreementPublicJwk: bob.agreementPublicJwk,
      senderIdentityPrivateKey: alice.identityKeyPair.privateKey,
      sequenceNumber: 1,
    });

    const tampered = { ...envelope, ciphertext: envelope.ciphertext.slice(0, -2) + "AA" };
    await expect(
      decryptE2EEMessage({
        envelope: tampered,
        recipientAgreementPrivateKey: bob.agreementKeyPair.privateKey,
        senderIdentityPublicJwk: alice.identityPublicJwk,
      })
    ).rejects.toThrow(/Integrity verification failed/);
  });

  it("rejects replayed nonces and stale sequence numbers", async () => {
    const alice = await generateDeviceKeyBundle(false);
    const bob = await generateDeviceKeyBundle(false);

    const envelope = await encryptE2EEMessage({
      plaintext: "Replay test",
      conversationId: "conv-replay",
      recipientAgreementPublicJwk: bob.agreementPublicJwk,
      senderIdentityPrivateKey: alice.identityKeyPair.privateKey,
      sequenceNumber: 5,
    });

    const seenNonces = new Set<string>();
    await decryptE2EEMessage({
      envelope,
      recipientAgreementPrivateKey: bob.agreementKeyPair.privateKey,
      senderIdentityPublicJwk: alice.identityPublicJwk,
      seenNonces,
      minSequenceNumber: 1,
    });

    await expect(
      decryptE2EEMessage({
        envelope,
        recipientAgreementPrivateKey: bob.agreementKeyPair.privateKey,
        senderIdentityPublicJwk: alice.identityPublicJwk,
        seenNonces,
      })
    ).rejects.toThrow(/Replay detected/);

    await expect(
      decryptE2EEMessage({
        envelope,
        recipientAgreementPrivateKey: bob.agreementKeyPair.privateKey,
        senderIdentityPublicJwk: alice.identityPublicJwk,
        minSequenceNumber: 6,
      })
    ).rejects.toThrow(/sequence number/);
  });
});
