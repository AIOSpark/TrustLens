import { describe, it, expect } from "vitest";
import { z } from "zod";
import { analyzePhone, normalizePhoneNumber, describePhoneNumber } from "../modules/checks/phone.js";

describe("phone analysis", () => {
  it("normalizes Indian mobile numbers", () => {
    expect(normalizePhoneNumber("+919876543210")).toBe("9876543210");
    expect(normalizePhoneNumber("+91 98765 43210")).toBe("9876543210");
    expect(normalizePhoneNumber("09876543210")).toBe("9876543210");
  });

  it("detects short codes", () => {
    const signals = analyzePhone("1800123456");
    expect(signals.some(s => s.type === "suspicious_contact")).toBe(true);
  });

  it("detects numbers with too many digits", () => {
    const signals = analyzePhone("+91987654321012");
    expect(signals.some(s => s.type === "suspicious_contact")).toBe(true);
  });

  it("detects numbers starting with 0 after +91", () => {
    const signals = analyzePhone("+9109876543210");
    expect(signals.some(s => s.severity === "high")).toBe(true);
  });

  it("accepts valid Indian mobile numbers without signals", () => {
    const signals = analyzePhone("+919876543210");
    expect(signals.length).toBe(0);
  });

  it("describes Indian mobile numbers", () => {
    expect(describePhoneNumber("+919876543210")).toBe("Indian mobile number (+91)");
  });

  it("describes short codes", () => {
    expect(describePhoneNumber("180012")).toBe("Short code (5-6 digits)");
  });

  it("detects 1800-prefixed numbers as short codes", () => {
    const signals = analyzePhone("1800123456");
    expect(signals.some(s => s.type === "suspicious_contact")).toBe(true);
  });
});

describe("phone check request schema", () => {
  const phoneCheckRequest = z.object({
    phoneNumber: z.string().min(1).max(32),
    countryCode: z.string().optional(),
    language: z.string().optional(),
    saveHistory: z.boolean().default(false),
  });

  it("accepts a valid phone number", () => {
    const result = phoneCheckRequest.safeParse({ phoneNumber: "+919876543210" });
    expect(result.success).toBe(true);
  });

  it("accepts with optional fields", () => {
    const result = phoneCheckRequest.safeParse({
      phoneNumber: "+919876543210",
      countryCode: "IN",
      language: "en",
      saveHistory: true,
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty phone number", () => {
    const result = phoneCheckRequest.safeParse({ phoneNumber: "" });
    expect(result.success).toBe(false);
  });
});
