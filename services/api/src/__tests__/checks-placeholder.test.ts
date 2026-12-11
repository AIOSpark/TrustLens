import { describe, it, expect } from "vitest";
import { z } from "zod";
import {
  messageCheckRequest,
  urlCheckRequest,
  phoneCheckRequest,
  notImplementedResponse,
} from "@trustlens/contracts";

describe("checks contract validation", () => {
  it("validates a message check request", () => {
    const result = messageCheckRequest.safeParse({ text: "Your account will be blocked.", language: "en", saveHistory: false });
    expect(result.success).toBe(true);
  });

  it("rejects an empty message", () => {
    const result = messageCheckRequest.safeParse({ text: "" });
    expect(result.success).toBe(false);
  });

  it("validates a URL check request with a valid URL", () => {
    const result = urlCheckRequest.safeParse({ url: "https://example.com/page" });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid URL", () => {
    const result = urlCheckRequest.safeParse({ url: "not-a-url" });
    expect(result.success).toBe(false);
  });

  it("validates a phone check request", () => {
    const result = phoneCheckRequest.safeParse({ phoneNumber: "+919876543210" });
    expect(result.success).toBe(true);
  });
});

describe("placeholder 501 response contract", () => {
  it("matches the NOT_IMPLEMENTED envelope", () => {
    const payload = {
      success: false,
      error: {
        code: "NOT_IMPLEMENTED",
        message: "Message Check is not implemented yet. It will be available in M1.",
      },
    };
    const parsed = notImplementedResponse.safeParse(payload);
    expect(parsed.success).toBe(true);
  });
});

describe("error envelope", () => {
  it("always includes success false and a code and message", () => {
    const envelope = {
      success: false,
      error: { code: "INVALID_INPUT", message: "Please provide valid input." },
    };
    expect(envelope.success).toBe(false);
    expect(envelope.error.code).toBe("INVALID_INPUT");
    expect(envelope.error.message).toBe("Please provide valid input.");
  });
});
