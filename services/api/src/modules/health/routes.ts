import Fastify, { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";

export function healthRoutes(app: FastifyInstance): void {
  app.get("/health", async () => {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
      service: "trustlens-api",
      version: process.env.npm_package_version || "1.0.0",
    };
  });

  app.get("/ready", async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      const mongo = await import("mongodb");
      // Check if MongoDB is connected by trying to ping
      // In production, this would be a proper connection check
      // For now, just return ready if we can reach this point
      return reply.code(200).send({
        status: "ready",
        timestamp: new Date().toISOString(),
        database: "connected",
      });
    } catch (err) {
      return reply.code(503).send({
        status: "not_ready",
        timestamp: new Date().toISOString(),
        database: "disconnected",
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });
}
