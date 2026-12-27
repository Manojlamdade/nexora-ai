import { describe, it, expect } from "vitest";
import { registerSchema, createTaskSchema } from "@/lib/validation/schemas";

describe("Input Validation Schemas", () => {
  it("normalizes email and rejects weak passwords", () => {
    const weak = registerSchema.safeParse({
      email: "User@Example.com",
      password: "weak",
      displayName: "Alex",
    });
    expect(weak.success).toBe(false);

    const strong = registerSchema.safeParse({
      email: "  USER@Example.com ",
      password: "StrongPassword1",
      displayName: "Alex Mercer",
    });
    expect(strong.success).toBe(true);
    if (strong.success) {
      expect(strong.data.email).toBe("user@example.com");
    }
  });

  it("validates task payloads with safe defaults", () => {
    const parsed = createTaskSchema.safeParse({
      title: "Build dashboard",
      prompt: "Create responsive dashboard metrics.",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.privacyMode).toBe("CLOUD_AI_CONSENTED");
      expect(parsed.data.executionMode).toBe("PARALLEL");
    }
  });
});
