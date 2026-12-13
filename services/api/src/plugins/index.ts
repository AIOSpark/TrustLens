import Fastify, { FastifyInstance, FastifyPluginCallback, FastifyRequest, FastifyReply } from "fastify";
import { config } from "../config/index.js";
import { loggingPlugin } from "./logging.js";

// Simple in-memory rate limiter registry keyed by IP.
// Production should use a shared cache (Redis) and consider authenticated limits.
export const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function rateLimitMiddleware(configValues: typeof config) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const ip = request.ip;
    const now = Date.now();
    const entry = rateLimitStore.get(ip);
    if (!entry || now > entry.resetAt) {
      const resetAt = now + configValues.rateLimitWindowMs;
      rateLimitStore.set(ip, { count: 1, resetAt });
      reply.header("x-ratelimit-limit", String(configValues.rateLimitMax));
      reply.header("x-ratelimit-remaining", String(Math.max(0, configValues.rateLimitMax - 1)));
      reply.header("x-ratelimit-reset", String(resetAt));
      return;
    }
    entry.count += 1;
    if (entry.count > configValues.rateLimitMax) {
      const limit = configValues.rateLimitMax;
      const remaining = 0;
      const resetAt = new Date(entry.resetAt).toISOString();
      const retryAfter = Math.max(0, Math.ceil((entry.resetAt - now) / 1000));
      reply.header("retry-after", String(retryAfter));
      reply.header("x-ratelimit-limit", String(limit));
      reply.header("x-ratelimit-remaining", String(remaining));
      reply.header("x-ratelimit-reset", String(entry.resetAt));
      return reply.code(429).send({
        success: false,
        error: {
          code: "RATE_LIMITED",
          message: "Too many requests. Please try again later.",
          limit,
          remaining,
          resetAt,
        },
      });
    }
    reply.header("x-ratelimit-limit", String(configValues.rateLimitMax));
    reply.header("x-ratelimit-remaining", String(Math.max(0, configValues.rateLimitMax - entry.count)));
    reply.header("x-ratelimit-reset", String(entry.resetAt));
  };
}

export function registerPlugins(
  app: FastifyInstance,
  cfg: typeof config,
  done?: () => void
): void {
  // Request logging with correlation IDs. Every payload is redacted.
  loggingPlugin(app);

  // Secure headers via onRequest hook
  app.addHook("onRequest", async (request: FastifyRequest, reply: FastifyReply) => {
    reply.header("x-frame-options", "DENY");
    reply.header("x-xss-protection", "1; mode=block");
    reply.header("x-content-type-options", "nosniff");
    reply.header("referrer-policy", "strict-origin-when-cross-origin");
    reply.header(
      "permissions-policy",
      "camera=(), microphone=(), geolocation=()"
    );
  });

  // Per-IP rate limiting
  app.addHook("onRequest", rateLimitMiddleware(cfg));

  // CORS. Requests with no Origin header (the mobile app) are not affected.
  // Only the configured web origins get CORS headers, and credentials are
  // never combined with a wildcard origin.
  const allowedOrigins = new Set(
    (cfg.corsOrigins ?? []).map((origin) => origin.replace(/\/$/, ""))
  );

  app.addHook("onRequest", async (request: FastifyRequest, reply: FastifyReply) => {
    const origin = request.headers.origin;
    if (!origin) return;
    if (!allowedOrigins.has(origin.replace(/\/$/, ""))) return;

    reply.header("access-control-allow-origin", origin);
    reply.header("vary", "Origin");
    reply.header("access-control-allow-credentials", "true");
    reply.header("access-control-allow-methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    reply.header(
      "access-control-allow-headers",
      request.headers["access-control-request-headers"] ?? "content-type,authorization"
    );
    reply.header("access-control-max-age", "86400");
  });

  // Answer CORS preflight requests from the web app.
  app.options("/*", async (_request: FastifyRequest, reply: FastifyReply) => {
    return reply.code(204).send();
  });

  if (done) {
    done();
  }
}
