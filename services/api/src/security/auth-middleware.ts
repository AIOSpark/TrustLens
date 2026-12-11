import { config } from "../config/index.js";
import jwt from "jsonwebtoken";
import { FastifyRequest, FastifyReply } from "fastify";

export interface AuthPayload {
  sub: string;
  email: string;
}

// Extend FastifyRequest to include the user property
declare module "fastify" {
  interface FastifyRequest {
    user?: AuthPayload;
  }
}

export function verifyAccessToken(token: string): AuthPayload | null {
  try {
    const payload = jwt.verify(token, config.jwtAccessSecret) as AuthPayload;
    return payload;
  } catch {
    return null;
  }
}

export function buildAuthHook() {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const header = request.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return reply.code(401).send({
        success: false,
        error: { code: "UNAUTHENTICATED", message: "A valid access token is required." },
      });
    }
    const token = header.slice(7);
    const payload = verifyAccessToken(token);
    if (!payload) {
      return reply.code(401).send({
        success: false,
        error: { code: "UNAUTHENTICATED", message: "The access token is invalid or expired." },
      });
    }
    request.user = payload;
  };
}
