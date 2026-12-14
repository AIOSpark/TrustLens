import { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";

interface AppLikeError extends FastifyError {
  status?: number;
  publicMessage?: string;
}

function redact(text: string): string {
  return text.replace(/(password|secret|token|bearer)\s*[=:]\s*\S+/gi, "$1=[redacted]");
}

// Fastify calls an error handler as (error, request, reply). Keeping this shape
// is required: an extra leading argument shifts everything and every error
// becomes an unhandled TypeError.
export function errorHandler(
  error: AppLikeError | ZodError,
  request: FastifyRequest,
  reply: FastifyReply
): void {
  const isZod = error instanceof ZodError;
  const isValidation = isZod || Boolean((error as FastifyError).validation);

  const status = isValidation
    ? 400
    : (error as AppLikeError).statusCode ?? (error as AppLikeError).status ?? 500;

  const code = isValidation
    ? "VALIDATION_ERROR"
    : (error as AppLikeError).code ?? "INTERNAL_ERROR";

  const rawMessage = isZod
    ? "The request data is not valid."
    : error.message || "Internal server error";
  const safeMessage = redact(rawMessage);

  request.log.error({
    error: { code, message: safeMessage },
    method: request.method,
    url: request.url,
    remoteAddress: request.ip,
    timestamp: new Date().toISOString(),
  });

  // Do not leak stack traces or internal logic in production.
  const message = status === 500
    ? "An unexpected error occurred. Please try again later."
    : safeMessage;

  const body: {
    success: false;
    error: { code: string; message: string; details?: Array<{ path: string; message: string }> };
  } = {
    success: false,
    error: {
      code,
      message,
      ...(isZod
        ? {
            details: (error as ZodError).errors.map((issue) => ({
              path: issue.path.join("."),
              message: issue.message,
            })),
          }
        : {}),
    },
  };

  reply.code(status).send(body);
}
