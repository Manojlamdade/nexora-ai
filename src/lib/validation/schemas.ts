import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(128)
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/[a-z]/, "Password must contain a lowercase letter")
    .regex(/[0-9]/, "Password must contain a number"),
  displayName: z.string().min(2).max(80).trim(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(128),
  totpCode: z.string().regex(/^\d{6}$/).optional(),
});

export const deviceRegisterSchema = z.object({
  name: z.string().min(2).max(80).trim(),
  platform: z
    .enum(["DESKTOP_WEB", "LAPTOP_WEB", "ANDROID_WEB", "ANDROID_TABLET_WEB", "OTHER_WEB"])
    .default("DESKTOP_WEB"),
  fingerprint: z.string().regex(/^[a-fA-F0-9]{32,128}$/),
  identityPublicKeyJwk: z.record(z.unknown()),
  agreementPublicKeyJwk: z.record(z.unknown()),
});

export const keyRotateSchema = z.object({
  deviceId: z.string().min(1).max(64),
  newAgreementPublicKeyJwk: z.record(z.unknown()),
  newFingerprint: z.string().regex(/^[a-fA-F0-9]{32,128}$/),
});

export const createTaskSchema = z.object({
  title: z.string().min(3).max(140).trim(),
  prompt: z.string().min(3).max(12000).optional(),
  privacyMode: z
    .enum(["PRIVATE_E2EE", "CLOUD_AI_CONSENTED", "LOCAL_AI_ONLY"])
    .default("CLOUD_AI_CONSENTED"),
  executionMode: z.enum(["SEQUENTIAL", "PARALLEL"]).default("PARALLEL"),
  providerSlug: z
    .enum(["local-deterministic", "openai", "anthropic", "gemini", "ollama"])
    .default("local-deterministic"),
  model: z.string().min(2).max(100).optional(),
  selectedAgents: z.array(z.string().min(2).max(64)).max(8).optional(),
  consentConfirmed: z.boolean().default(false),
  requiresApproval: z.boolean().default(false),
});

export const taskActionSchema = z.object({
  action: z.enum(["cancel", "approve", "retry"]),
});

export const consentRecordSchema = z.object({
  privacyMode: z.enum(["PRIVATE_E2EE", "CLOUD_AI_CONSENTED", "LOCAL_AI_ONLY"]),
  providerSlug: z.string().min(2).max(64),
  dataCategories: z.array(z.string().min(2).max(48)).min(1).max(10),
  granted: z.boolean(),
  purpose: z.string().min(5).max(500),
});

export const encryptedMessageSchema = z.object({
  conversationId: z.string().min(3).max(128),
  senderDeviceId: z.string().min(3).max(64),
  recipientUserId: z.string().min(3).max(64),
  recipientDeviceId: z.string().min(3).max(64).optional(),
  keyVersion: z.number().int().min(1).max(10000).default(1),
  algorithm: z
    .literal("ECDH-P256+HKDF-SHA256+AES-256-GCM")
    .default("ECDH-P256+HKDF-SHA256+AES-256-GCM"),
  ciphertext: z.string().min(1).max(200000),
  iv: z.string().min(12).max(64),
  senderEphemeralKey: z.record(z.unknown()),
  signature: z.string().min(16).max(1024),
  sequenceNumber: z.number().int().min(0),
  nonce: z.string().min(16).max(128),
});

export const updateProfileSchema = z.object({
  displayName: z.string().min(2).max(80).trim().optional(),
  bio: z.string().max(400).optional(),
  timezone: z.string().min(2).max(64).optional(),
  preferredTheme: z.enum(["dark", "light", "system"]).optional(),
  defaultPrivacyMode: z
    .enum(["PRIVATE_E2EE", "CLOUD_AI_CONSENTED", "LOCAL_AI_ONLY"])
    .optional(),
});

export const updateSettingsSchema = z.object({
  key: z.string().min(2).max(80).regex(/^[a-zA-Z0-9._-]+$/),
  value: z.union([z.string(), z.number(), z.boolean(), z.record(z.unknown()), z.array(z.unknown())]),
  description: z.string().max(240).optional(),
});
