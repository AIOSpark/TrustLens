import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { setTestEnv } from "../config/index.js";
import { resetMockDb, testConfig } from "./setup.js";
import { rateLimitStore } from "../plugins/index.js";

async function buildApp() {
  const fastify = (await import("fastify")).fastify({ logger: false });
  const { registerPlugins } = await import("../plugins/index.js");
  registerPlugins(fastify, testConfig as any);
  fastify.get("/api/v1/health", async () => ({ status: "ok" }));
  return fastify;
}

describe("rate limit", () => {
  beforeEach(() => {
    resetMockDb();
    setTestEnv(testConfig);
    rateLimitStore.clear();
  });

  afterEach(() => {
    rateLimitStore.clear();
  });

  it("includes quota headers on every response within the limit", async () => {
    const app = await buildApp();
    rateLimitStore.clear();
    const res = await app.inject({ method: "GET", url: "/api/v1/health" });

    expect(res.statusCode).toBe(200);
    // Headers from fastify inject are a plain object; access directly
    const headers = res.headers as Record<string, string>;
    expect(headers["x-ratelimit-limit"]).toBe(String(testConfig.rateLimitMax));
    expect(headers["x-ratelimit-remaining"] !== undefined).toBe(true);
    const remaining = parseInt(headers["x-ratelimit-remaining"] ?? "0", 10);
    expect(remaining).toBeGreaterThanOrEqual(0);
    expect(headers["x-ratelimit-reset"] !== undefined).toBe(true);
    const retryAfter = headers["retry-after"];
    expect(retryAfter === undefined || retryAfter === null).toBe(true);
  });

  it("returns 429 with quota info in the body and headers when over the limit", async () => {
    const app = await buildApp();
    const limit = testConfig.rateLimitMax;

    // Reset the rate limit store to start fresh
    rateLimitStore.clear();

    // Hit the rate limit using any endpoint
    let hit429 = false;
    for (let i = 0; i <= limit; i++) {
      const res = await app.inject({ method: "GET", url: "/api/v1/health" });
      if (res.statusCode === 429) {
        hit429 = true;
        const headers = res.headers as Record<string, string>;
        // Headers from fastify inject are a plain object; access directly
        expect(headers["retry-after"] !== undefined).toBe(true);
        expect(headers["x-ratelimit-limit"]).toBe(String(limit));
        expect(headers["x-ratelimit-remaining"]).toBe("0");
        expect(headers["x-ratelimit-reset"] !== undefined).toBe(true);
        const json = res.json() as any;
        expect(json.error.limit).toBe(limit);
        expect(json.error.remaining).toBe(0);
        expect(json.error.resetAt !== undefined).toBe(true);
        expect(json.error.resetAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
        break;
      }
    }

    if (!hit429) {
      throw new Error("Did not hit rate limit");
    }
  });
});
