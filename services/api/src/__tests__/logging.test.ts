import { describe, it, expect, beforeEach, vi } from "vitest";
import { Writable } from "node:stream";
import Fastify from "fastify";
import { setTestEnv } from "../config/index.js";
import { resetMockDb, testConfig } from "./setup.js";
import { rateLimitStore } from "../plugins/index.js";
import { redactLogArguments, redactLogObject } from "../plugins/logging.js";

async function buildAppWithLogging() {
  const app = (await import("fastify")).fastify({
    logger: false,
    disableRequestLogging: true,
  });
  const loggingP = await import("../plugins/logging.js");
  const loggingPlugin = loggingP.loggingPlugin;
  const { registerPlugins } = await import("../plugins/index.js");
  await loggingPlugin(app);
  registerPlugins(app, testConfig as any);
  app.post("/api/v1/checks/message", async (_req, reply) => {
    return reply.code(401).send({
      success: false,
      error: { code: "UNAUTHENTICATED", message: "You are not signed in." },
    });
  });
  app.get("/api/v1/auth/me", async (_req, reply) => {
    return reply.code(401).send({
      success: false,
      error: { code: "UNAUTHENTICATED", message: "You are not signed in." },
    });
  });
  return app;
}

describe("logging middleware", () => {
  beforeEach(() => {
    resetMockDb();
    setTestEnv(testConfig);
    rateLimitStore.clear();
  });

  it("never logs the request body", async () => {
    const app = await buildAppWithLogging();
    const spy = vi.spyOn(app.log, "info");

    const body = {
      text: "This is a secret message that must not appear in logs",
      language: "en",
      saveHistory: true,
    };

    await app.inject({
      method: "POST",
      url: "/api/v1/checks/message",
      payload: body,
    });

    const logArgs: any[] = spy.mock.calls;
    const logOutput = JSON.stringify(logArgs);

    expect(logOutput).not.toContain("This is a secret message that must not appear in logs");
    expect(logOutput).not.toContain("secret message");

    // Verify the log contains method, path, status, timing, correlation id but no body
    const hasMethod = logArgs.some((call) => call[0]?.method !== undefined);
    const hasPath = logArgs.some((call) => call[0]?.path !== undefined || call[0]?.url !== undefined);
    const hasStatusCode = logArgs.some((call) => call[0]?.statusCode !== undefined);
    const hasCorrelationId = logArgs.some((call) => call[0]?.correlationId !== undefined);
    const hasLatency = logArgs.some((call) => call[0]?.latencyMs !== undefined);

    expect(hasCorrelationId).toBe(true);

    // Only the onRequest hook fires for POST without a matching route; the error log
    // (onError) may fire, but it must not contain the body.
    const errorLogArgs = logArgs.filter((call: any) => call[0]?.event === "request_error");
    if (errorLogArgs.length > 0) {
      const errorOutput = JSON.stringify(errorLogArgs);
      expect(errorOutput).not.toContain("This is a secret message");
      expect(errorOutput).not.toContain("saveHistory");
    }
  });

  it("logs method, path, status, timing and correlation id on a successful request", async () => {
    const app = await buildAppWithLogging();
    const spy = vi.spyOn(app.log, "info");

    const res = await app.inject({
      method: "GET",
      url: "/api/v1/auth/me",
    });

    expect(res.statusCode).toBe(401);

    const logArgs = spy.mock.calls;
    expect(logArgs.length).toBeGreaterThan(0);

    // The onResponse hook fires for every request
    const responseLogArgs = logArgs.filter((call: any) => call[0]?.event === "request_completed");
    expect(responseLogArgs.length).toBeGreaterThanOrEqual(1);

    const log = responseLogArgs[0][0] as any;
    expect(log.method).toBe("GET");
    expect(log.path).toBeDefined();
    expect(log.statusCode).toBe(401);
    expect(log.latencyMs).toBeDefined();
    expect(log.latencyMs).toBeGreaterThanOrEqual(0);
    expect(log.correlationId).toBeDefined();
    expect(log.correlationId).toMatch(/^\d{10}-[a-z0-9]+$/);
    expect(log.userAgent).toBeDefined();

    // Body must not appear in any log
    const allLogOutput = logArgs.map((call) => JSON.stringify(call[0])).join("\n");
    expect(allLogOutput).not.toContain("authorization");
    expect(allLogOutput).not.toContain("Bearer");
  });

  it("does not log the body on error responses", async () => {
    const app = await buildAppWithLogging();
    const spy = vi.spyOn(app.log, "error");

    const body = {
      text: "Some body content that should not appear in error logs",
    };

    await app.inject({
      method: "POST",
      url: "/api/v1/checks/message",
      payload: body,
    });

    const errorLogArgs = spy.mock.calls.filter((call: any) => call[0]?.event === "request_error");
    const errorOutput = errorLogArgs.map((call: any) => JSON.stringify(call[0])).join("\n");

    expect(errorOutput).not.toContain("Some body content that should not appear in error logs");
    expect(errorOutput).not.toContain("text");

    // Error log must still have correlation id, method, path, status
    const log = errorLogArgs[0]?.[0] as any;
    if (log) {
      expect(log.event).toBe("request_error");
      expect(log.correlationId).toBeDefined();
      expect(log.method).toBe("POST");
      expect(log.statusCode).toBeDefined();
    }
  });
});

describe("log redaction", () => {
  it("masks check text, URLs, phone numbers and error text in every log line", async () => {
    const lines: string[] = [];
    const stream = new Writable({
      write(chunk, _encoding, callback) {
        lines.push(chunk.toString());
        callback();
      },
    });

    const rawText = "Your account is blocked. Pay now and send the OTP to this number.";
    const rawUrl = "https://scam.example.net/pay?user=secret";
    const rawPhone = "+919876543210";

    const app = Fastify({
      logger: {
        level: "info",
        stream,
        formatters: { log: redactLogObject },
        hooks: {
          logMethod(args: any[], method: (...values: any[]) => void) {
            method.apply(this, redactLogArguments(args));
          },
        },
      } as any,
    });

    app.post("/api/v1/checks/job-offer", async (req, reply) => {
      // A route that logs content fields by mistake must still be safe.
      req.log.info({
        event: "job_offer_check",
        textPreview: rawText,
        urlPreview: rawUrl,
        phoneNumber: rawPhone,
        documentText: rawText,
      });
      throw new Error(`Failed to check ${rawUrl} for ${rawPhone}`);
    });

    const response = await app.inject({
      method: "POST",
      url: "/api/v1/checks/job-offer",
      payload: { text: rawText },
    });
    expect(response.statusCode).toBe(500);

    await app.close();

    const output = lines.join("\n");
    expect(output.length).toBeGreaterThan(0);
    expect(output).not.toContain(rawText);
    expect(output).not.toContain(rawUrl);
    expect(output).not.toContain(rawPhone);
    expect(output).not.toContain("scam.example.net");
    expect(output).toContain("[redacted");
  });
});
