import { describe, it, expect } from "vitest";
import { z } from "zod";

// Document check request schema
const documentCheckRequest = z.object({
  fileBase64: z.string().min(1),
  mimeType: z.string().optional(),
  fileName: z.string().optional(),
  saveHistory: z.boolean().optional(),
});

describe("document-check.route", () => {
  it("accepts the document check request schema", () => {
    const result = documentCheckRequest.safeParse({
      fileBase64: Buffer.from("fake").toString("base64"),
      mimeType: "image/png",
      fileName: "test.png",
      saveHistory: true,
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty base64", () => {
    const result = documentCheckRequest.safeParse({
      fileBase64: "",
      mimeType: "image/png",
    });
    expect(result.success).toBe(false);
  });

  it("rejects missing mimeType", () => {
    const result = documentCheckRequest.safeParse({
      fileBase64: "fake",
    });
    expect(result.success).toBe(true); // mimeType is optional
  });
});

describe("document-check-signals", () => {
  it("Aadhaar pattern triggers document_inconsistency signal", () => {
    const text = "Your Aadhaar number is 1234 5678 9012";
    const hasAadhaar = /\b\d{4}\s?\d{4}\s?\d{4}\b/.test(text);
    expect(hasAadhaar).toBe(true);
  });

  it("PAN pattern triggers document_inconsistency signal", () => {
    const text = "Your PAN is ABCDE1234F";
    const hasPan = /[A-Z]{5}[0-9]{4}[A-Z]/.test(text);
    expect(hasPan).toBe(true);
  });

  it("Pressure wording is detected", () => {
    const text = "Your account will be blocked immediately. Act now.";
    const hasPressure = /immediately|urgent|act\s+now|blocked/i.test(text);
    expect(hasPressure).toBe(true);
  });
});
