import Fastify, { FastifyInstance, FastifyPluginCallback } from "fastify";
import { config } from "../config/index.js";
import { healthRoutes } from "../modules/health/routes.js";
import { authRoutes } from "../modules/auth/routes.js";
import { checksRoutes } from "../modules/checks/routes.js";
import { familyRoutes } from "../modules/family/routes.js";
import { errorHandler } from "../middleware/error.js";
import { notFoundHandler } from "../middleware/not-found.js";

export async function registerRoutes(app: FastifyInstance, cfg: typeof config): Promise<void> {
  app.setErrorHandler(errorHandler as unknown as Parameters<typeof app.setErrorHandler>[0]);

  app.get("/", async () => {
    return {
      name: "AIOSpark TrustLens API",
      version: "1.0.0",
      docs: "/api/v1/docs",
    };
  });

  // Global 404 for unknown routes
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  app.setNotFoundHandler(notFoundHandler as any);

  // Versioned routes
  const plugin: FastifyPluginCallback = async (child: FastifyInstance, _opts, done) => {
    try {
      // Health
      healthRoutes(child);

      // Auth
      authRoutes(child, cfg);

      // Checks
      checksRoutes(child, cfg);

      // Family
      familyRoutes(child);
    } catch (err) {
      console.error('Error registering routes:', err);
    }
    done();
  };
  const v1 = app.register(plugin, { prefix: "/api/v1" });

  await v1;
}
