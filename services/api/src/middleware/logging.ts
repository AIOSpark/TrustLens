import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { redactLogObject, redactString } from "../plugins/logging.js";

// Correlation ID generator
function generateCorrelationId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function loggingMiddleware(app: FastifyInstance): void {
  app.addHook("onRequest", async (request: FastifyRequest, _reply: FastifyReply) => {
    // Generate or extract correlation ID
    const correlationId = request.headers["x-correlation-id"] as string ||
      generateCorrelationId();
    request.headers["x-correlation-id"] = correlationId;
    (request as any).correlationId = correlationId;

    // Add timestamp
    (request as any).startTime = Date.now();

    // Only metadata is logged. The request body is never written to logs.
    app.log.info(redactLogObject({
      event: "request_started",
      method: request.method,
      path: request.routerPath || request.url,
      correlationId,
      ip: request.ip,
      userAgent: request.headers["user-agent"],
      userId: (request as any).user?.sub,
    }));
  });

  app.addHook("onResponse", async (request: FastifyRequest, reply: FastifyReply) => {
    const startTime = (request as any).startTime || Date.now();
    const latencyMs = Date.now() - startTime;
    const correlationId = (request as any).correlationId;

    // Only metadata is logged. The request body is never written to logs.
    app.log.info(redactLogObject({
      event: "request_completed",
      method: request.method,
      path: request.routerPath || request.url,
      statusCode: reply.statusCode,
      correlationId,
      latencyMs,
    }));
  });

  app.addHook("onError", async (request: FastifyRequest, reply: FastifyReply, error: Error) => {
    const correlationId = (request as any).correlationId;
    const startTime = (request as any).startTime || Date.now();
    const latencyMs = Date.now() - startTime;

    // Only metadata is logged. The error text is redacted as an extra guard.
    app.log.error(redactLogObject({
      event: "request_error",
      method: request.method,
      path: request.routerPath || request.url,
      statusCode: reply.statusCode || 500,
      correlationId,
      latencyMs,
      errorName: error.name,
      errorMessage: redactString(error.message),
    }));
  });
}
