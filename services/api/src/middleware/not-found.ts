import { FastifyRequest, FastifyReply } from "fastify";

export function notFoundHandler(request: FastifyRequest, reply: FastifyReply) {
  reply.code(404).send({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "The requested resource was not found.",
    },
  });
}
