import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  API_BASE_URL,
  ApiError,
  checkMessage,
  checkPhone,
  checkQr,
  checkUrl,
  friendlyErrorMessage,
} from "../api";

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const resultBody = {
  checkId: "check_1",
  type: "message",
  classification: "high_risk",
  confidence: "high",
  summary: "This message asks for an OTP.",
  signals: [],
  limitations: [],
  recommendedActions: [],
  language: "en",
  createdAt: "2026-12-13T00:00:00.000Z",
};

describe("web API client", () => {
  it("posts a message check to the real API", async () => {
    fetchMock.mockResolvedValue(jsonResponse(resultBody));

    const result = await checkMessage("Pay now or lose your account", "en", false);

    expect(result.classification).toBe("high_risk");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/checks/message`);
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({
      text: "Pay now or lose your account",
      language: "en",
      saveHistory: false,
    });
  });

  it("sends URL, phone and QR checks to their own routes", async () => {
    fetchMock.mockResolvedValue(jsonResponse(resultBody));

    await checkUrl("https://example.com", "en", false);
    await checkPhone("+919876543210", "en", false);
    await checkQr("upi://pay?pa=test@upi", "en", false);

    const urls = fetchMock.mock.calls.map((call) => call[0]);
    expect(urls).toEqual([
      `${API_BASE_URL}/checks/url`,
      `${API_BASE_URL}/checks/phone`,
      `${API_BASE_URL}/checks/qr`,
    ]);
  });

  it("shows a plain 429 message with the word minute", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        { success: false, error: { code: "RATE_LIMITED", message: "Too many requests." } },
        429
      )
    );

    const error = await checkMessage("hello").catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(429);
    const text = friendlyErrorMessage(error);
    expect(text.toLowerCase()).toContain("too many checks");
    expect(text.toLowerCase()).toContain("minute");
  });

  it("asks for a signed-in session on 401 without showing a raw exception", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        { success: false, error: { code: "UNAUTHENTICATED", message: "A valid access token is required." } },
        401
      )
    );

    const error = await checkMessage("hello").catch((e) => e);
    const text = friendlyErrorMessage(error);

    expect(text).toContain("TrustLens account");
    expect(text).not.toContain("UNAUTHENTICATED");
    expect(text).not.toContain("Error:");
  });

  it("shows the API address when the server cannot be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    const error = await checkMessage("hello").catch((e) => e);
    const text = friendlyErrorMessage(error);

    expect(text).toContain(API_BASE_URL);
    expect(text).not.toContain("TypeError");
    expect(text).not.toContain("Failed to fetch");
  });
});
