import Fastify, { FastifyInstance } from "fastify";
import { registerPlugins } from "./plugins/index.js";
import { registerRoutes } from "./routes/index.js";
import { config } from "./config/index.js";
import { connect } from "./providers/mongodb.js";
import { serializerCompiler, validatorCompiler } from "fastify-type-provider-zod";

const fastify: FastifyInstance = Fastify({
  logger: {
    level: config.logLevel,
  },
  bodyLimit: config.bodySizeLimit,
  connectionTimeout: 10_000,
  requestTimeout: 30_000,
});

fastify.setValidatorCompiler(validatorCompiler);
fastify.setSerializerCompiler(((schema: any) => {
  // Zod schemas get the Zod serializer. Plain JSON schemas fall back to JSON.
  if (schema && typeof schema.safeParse === "function") {
    return serializerCompiler(schema);
  }
  return (data: any) => JSON.stringify(data);
}) as any);

await registerPlugins(fastify, config);

// Connect to the database before registering routes so db is available.
await connect();

await registerRoutes(fastify, config);

const port = config.apiPort;
const host = config.apiHost;

try {
  await fastify.listen({ port, host });
  const dbMode = useInMemory() ? "in-memory" : "MongoDB";
  fastify.log.info(`API listening on ${host}:${port} -- database: ${dbMode}`);
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}

function useInMemory(): boolean {
  const uri = config.mongodbUri;
  return !uri || uri.trim().length === 0 || uri === "mongodb://127.0.0.1:27017/trustlens";
}
