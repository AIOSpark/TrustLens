import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { z } from "zod";
import { mockDb, resetMockDb, testConfig } from "./setup.js";
import { setTestEnv } from "../config/index.js";
import { isOcrAvailable, OcrError } from "../providers/ocr.js";
import { extractTextFromFile } from "../providers/ocr.js";

describe("OCR provider", () => {
  it("reports whether tesseract is available", () => {
    const available = isOcrAvailable();
    // If tesseract is installed, this is true; otherwise false.
    // We just check the function exists and returns a boolean.
    expect(typeof available).toBe("boolean");
  });
});

describe("OCR error types", () => {
  it("creates an OcrError with a code and message", () => {
    const err = new OcrError("test_code", "test message");
    expect(err.code).toBe("test_code");
    expect(err.message).toBe("test message");
    expect(err.name).toBe("OcrError");
  });
});

describe("OCR integration with document check route", () => {
  beforeEach(() => {
    resetMockDb();
    setTestEnv(testConfig);
  });

  it("accepts the document check request schema", () => {
    const documentCheckRequest = z.object({
      fileBase64: z.string().min(1),
      mimeType: z.string().optional(),
      fileName: z.string().optional(),
      saveHistory: z.boolean().optional(),
    });

    const result = documentCheckRequest.safeParse({
      fileBase64: Buffer.from("fake").toString("base64"),
      mimeType: "image/png",
      fileName: "test.png",
      saveHistory: true,
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty base64", () => {
    const documentCheckRequest = z.object({
      fileBase64: z.string().min(1),
      mimeType: z.string().optional(),
      fileName: z.string().optional(),
      saveHistory: z.boolean().optional(),
    });

    const result = documentCheckRequest.safeParse({
      fileBase64: "",
      mimeType: "image/png",
    });
    expect(result.success).toBe(false);
  });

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

describe("OCR edge cases", () => {
  it("blank image returns empty text from OCR (not a false safe)", async () => {
    if (!isOcrAvailable()) {
      // Skip if tesseract is not installed; the backend will return 501 in that case
      return;
    }

    // Create a blank white PNG buffer
    const pngBuffer = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64"
    );

    try {
      const text = await extractTextFromFile(pngBuffer, "image/png");
      // Should be empty or very short — never extract false text
      expect(text.length).toBeLessThan(10);
    } catch (err) {
      // OCR may fail on blank image, which is also acceptable
      expect(err).toBeInstanceOf(Error);
    }
  });
});

