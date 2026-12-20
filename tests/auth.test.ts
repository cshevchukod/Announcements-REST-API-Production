import { describe, it, expect } from "vitest";
import { RegisterSchema } from "../src/validators/auth.validator.ts";

describe("RegisterSchema", () => {
  const validData = {
    username: "test_user",
    email: "test@example.com",
    password: "password123",
    name: "Test User",
  };

  it("accepts valid registration data", () => {
    const result = RegisterSchema.safeParse(validData);

    expect(result.success).toBe(true);
  });

  it("rejects an invalid email", () => {
    const result = RegisterSchema.safeParse({
      ...validData,
      email: "invalid-email",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a password shorter than 6 characters", () => {
    const result = RegisterSchema.safeParse({
      ...validData,
      password: "123",
    });

    expect(result.success).toBe(false);
  });
});
