import { describe, it, expect } from "vitest";
import { z, ZodError } from "zod";
import { errorHandler } from "../middleware/error.js";

// Fastify calls an error handler as (error, request, reply). If the handler
// declares an extra leading argument, every error becomes an unhandled
// TypeError and the client sees a bare 500.
function fakeRequest() {
  const lines: unknown[] = [];
  return {
    lines,
    method: "POST",
    url: "/api/v1/checks/phone",
    ip: "127.0.0.1",
    log: { error: (...args: unknown[]) => lines.push(args) },
  };
}

function fakeReply() {
  const reply = {
    status: 0,
    body: undefined as any,
    code(status: number) {
      reply.status = status;
      return reply;
    },
    send(body: any) {
      reply.body = body;
      return reply;
    },
  };
  return reply;
}

describe("error handler", () => {
  it("is registered with the three-argument Fastify signature", () => {
    expect(errorHandler.length).toBe(3);
  });

  it("answers a Zod validation error with 400 and a safe body", () => {
    const request = fakeRequest();
    const reply = fakeReply();
    const parsed = z.object({ phoneNumber: z.string() }).safeParse({ foo: 1 });
    const error = (parsed as any).error as ZodError;

    errorHandler(error, request as any, reply as any);

    expect(reply.status).toBe(400);
    expect(reply.body.success).toBe(false);
    expect(reply.body.error.code).toBe("VALIDATION_ERROR");
    expect(reply.body.error.message).toBe("The request data is not valid.");
    expect(request.lines.length).toBe(1);
  });

  it("keeps the status of a client error and hides the message shape", () => {
    const request = fakeRequest();
    const reply = fakeReply();
    const error = Object.assign(new Error("A valid access token is required."), {
      statusCode: 401,
      code: "UNAUTHENTICATED",
    });

    errorHandler(error as any, request as any, reply as any);

    expect(reply.status).toBe(401);
    expect(reply.body.error.code).toBe("UNAUTHENTICATED");
    expect(reply.body.error.message).toBe("A valid access token is required.");
  });

  it("does not leak an internal message on a 500", () => {
    const request = fakeRequest();
    const reply = fakeReply();

    errorHandler(new Error("ECONNREFUSED 10.0.0.1") as any, request as any, reply as any);

    expect(reply.status).toBe(500);
    expect(reply.body.error.message).toBe(
      "An unexpected error occurred. Please try again later."
    );
    expect(JSON.stringify(reply.body)).not.toContain("10.0.0.1");
  });

  it("redacts secrets from a logged error message", () => {
    const request = fakeRequest();
    const reply = fakeReply();

    errorHandler(new Error("bad token=abc123secret") as any, request as any, reply as any);

    const logged = JSON.stringify(request.lines);
    expect(logged).not.toContain("abc123secret");
    expect(logged).toContain("[redacted]");
  });
});
