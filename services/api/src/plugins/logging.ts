import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";

// ---------------------------------------------------------------------------
// Log redaction
//
// Logs must never hold raw user content. These helpers mask check text, URLs,
// phone numbers, document text, job-offer text, tokens and similar fields.
// `redactLogObject` is also installed as the pino `formatters.log` hook, so
// every log line from every logger (including req.log) is masked.
// ---------------------------------------------------------------------------

export const REDACTED = "[redacted]";

const SENSITIVE_KEYS = new Set([
  "text",
  "textPreview",
  "url",
  "urlPreview",
  "finalUrl",
  "phoneNumber",
  "phoneNumberPreview",
  "payload",
  "qrPayloadPreview",
  "documentText",
  "jobOfferText",
  "fileBase64",
  "fileName",
  "content",
  "body",
  "message",
  "password",
  "token",
  "accessToken",
  "refreshToken",
  "authorization",
  "cookie",
  "secret",
  "apiKey",
  "api_key",
  "key",
]);

const URL_PATTERN = /https?:\/\/[^\s"'<>]+/gi;
const EMAIL_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/g;
const LONG_NUMBER_PATTERN = /\+?\d[\d\s().-]{7,}\d/g;
const MAX_RAW_STRING_LENGTH = 300;

/** Mask any raw content inside a free-text string. */
export function redactString(value: string): string {
  const originalLength = value.length;
  const masked = value
    .replace(URL_PATTERN, "[redacted-url]")
    .replace(EMAIL_PATTERN, "[redacted-email]")
    .replace(LONG_NUMBER_PATTERN, "[redacted-number]");
  if (masked.length > MAX_RAW_STRING_LENGTH) {
    return `[redacted text: ${originalLength} chars]`;
  }
  return masked;
}

/** Replace a user-content preview with a fixed marker. */
export function maskContentPreview(value: string | null | undefined): string {
  return value && value.length > 0 ? REDACTED : "";
}

/** Redact every argument passed to a logger call, including the message text. */
export function redactLogArguments(args: unknown[]): unknown[] {
  return args.map((arg) =>
    typeof arg === "string" ? redactString(arg) : redactLogObject(arg)
  );
}

/** Deep-copy a log payload with every known content field masked. */
export function redactLogObject<T>(input: T, depth = 0): T {
  if (typeof input === "string") {
    return redactString(input) as unknown as T;
  }
  if (input === null || typeof input !== "object") {
    return input;
  }
  if (input instanceof Error) {
    return {
      name: input.name,
      message: redactString(input.message),
    } as unknown as T;
  }
  if (depth > 8) {
    return REDACTED as unknown as T;
  }
  if (Array.isArray(input)) {
    return input.map((item) => redactLogObject(item, depth + 1)) as unknown as T;
  }
  const prototype = Object.getPrototypeOf(input);
  if (prototype !== Object.prototype && prototype !== null) {
    // Leave Fastify request/reply objects and other class instances to pino.
    return input;
  }

  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(key)) {
      output[key] = maskContentPreview(
        typeof value === "string" ? value : value == null ? "" : String(value)
      );
      continue;
    }
    output[key] = redactLogObject(value, depth + 1);
  }
  return output as T;
}

// ---------------------------------------------------------------------------
// Request logging
// ---------------------------------------------------------------------------

function generateCorrelationId(): string {
  return `${Math.floor(Date.now() / 1000)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function loggingPlugin(app: FastifyInstance): void {
  app.addHook("onRequest", async (request: FastifyRequest, _reply: FastifyReply) => {
    // Generate or extract correlation ID
    const correlationId =
      (request.headers["x-correlation-id"] as string) || generateCorrelationId();
    request.headers["x-correlation-id"] = correlationId;
    (request as any).correlationId = correlationId;

    // Add timestamp
    (request as any).startTime = Date.now();

    // Only metadata is logged. The request body is never written to logs.
    app.log.info({
      event: "request_started",
      method: request.method,
      path: request.routerPath || request.url,
      correlationId,
      ip: request.ip,
      userAgent: request.headers["user-agent"],
      userId: (request as any).user?.sub,
    });
  });

  app.addHook("onResponse", async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = (request as any).startTime || Date.now();
    const latencyMs = Date.now() - startTime;
    const correlationId = (request as any).correlationId;

    // Only metadata is logged. The request body is never written to logs.
    app.log.info({
      event: "request_completed",
      method: request.method,
      path: request.routerPath || request.url,
      statusCode: reply.statusCode,
      correlationId,
      latencyMs,
      userAgent: request.headers["user-agent"],
    });
  });

  app.addHook("onError", async (request: FastifyRequest, reply: FastifyReply, error: Error) => {
    const correlationId = (request as any).correlationId;
    const startTime = (request as any).startTime || Date.now();
    const latencyMs = Date.now() - startTime;

    // Only metadata is logged. The error text is redacted as an extra guard.
    app.log.error({
      event: "request_error",
      method: request.method,
      path: request.routerPath || request.url,
      statusCode: reply.statusCode || 500,
      correlationId,
      latencyMs,
      errorName: error.name,
      errorMessage: redactString(error.message),
    });
  });
}
