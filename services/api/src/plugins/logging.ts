import Fastify, { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";

// Correlation ID generator
function generateCorrelationId(): string {
  return `${Math.floor(Date.now() / 1000)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function loggingPlugin(app: FastifyInstance): Promise<void> {
  app.addHook("onRequest", async (request: FastifyRequest, reply: FastifyReply) => {
    // Generate or extract correlation ID
    const correlationId = request.headers["x-correlation-id"] as string ||
      generateCorrelationId();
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

    // Only metadata is logged. The request body is never written to logs.
    app.log.error({
      event: "request_error",
      method: request.method,
      path: request.routerPath || request.url,
      statusCode: reply.statusCode || 500,
      correlationId,
      latencyMs,
      errorName: error.name,
      errorMessage: error.message,
    });
  });
}
