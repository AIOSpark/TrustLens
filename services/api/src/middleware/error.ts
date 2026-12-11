import { FastifyError, FastifyInstance } from "fastify";

interface SafeError {
  code?: string;
  message?: string;
}

export function errorHandler(
  instance: FastifyInstance,
  error: FastifyError,
  request: Parameters<FastifyInstance["errorHandler"]>[1],
  reply: Parameters<FastifyInstance["errorHandler"]>[2]
): void {
  const status = error.statusCode ?? 500;

  // Redact anything that might contain raw user content or secrets in logs
  const safeError: SafeError = {
    code: error.code ?? "INTERNAL_ERROR",
    message: error.message ? error.message.replace(/(password|secret|token|bearer)[^,\s]*/gi, "[redacted]") : "Internal server error",
  };

  instance.log.error({
    error: safeError,
    method: request.method,
    url: request.url,
    remoteAddress: request.ip,
    timestamp: new Date().toISOString(),
  });

  // Do not leak stack traces or internal logic in production
  const message: string = status === 500
    ? "An unexpected error occurred. Please try again later."
    : (safeError.message ?? "An error occurred.");

  const body: {
    success: false;
    error: { code: string; message: string };
  } = {
    success: false,
    error: {
      code: safeError.code ?? "INTERNAL_ERROR",
      message,
    },
  };

  reply.code(status).send(body);
}
