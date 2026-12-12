import { z } from "zod";

const envSchema = z.object({
  MONGODB_URI: z.string().optional().default("mongodb://127.0.0.1:27017/trustlens"),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL_SECONDS: z
    .string()
    .regex(/^\d+$/)
    .transform((s) => parseInt(s, 10))
    .default("900"),
  JWT_REFRESH_TTL_DAYS: z
    .string()
    .regex(/^\d+$/)
    .transform((s) => parseInt(s, 10))
    .default("7"),
  // PORT is set by the hosting platform (Render). API_PORT is the local default.
  PORT: z
    .string()
    .regex(/^\d+$/)
    .transform((s) => parseInt(s, 10))
    .optional(),
  API_PORT: z
    .string()
    .regex(/^\d+$/)
    .transform((s) => parseInt(s, 10))
    .default("3000"),
  API_HOST: z.string().default("127.0.0.1"),
  // Comma-separated list of browser origins allowed to call the API.
  CORS_ORIGINS: z.string().default(""),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  RATE_LIMIT_MAX: z
    .string()
    .regex(/^\d+$/)
    .transform((s) => parseInt(s, 10))
    .default("100"),
  RATE_LIMIT_WINDOW_MS: z
    .string()
    .regex(/^\d+$/)
    .transform((s) => parseInt(s, 10))
    .default("60000"),
  BODY_SIZE_LIMIT: z
    .string()
    .regex(/^\d+$/)
    .transform((s) => parseInt(s, 10))
    .default("1048576"),
  MAX_FILE_SIZE_BYTES: z
    .string()
    .regex(/^\d+$/)
    .transform((s) => parseInt(s, 10))
    .default("5242880"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
});

// AppConfig is the shape the rest of the app uses (camelCase).
export interface AppConfig {
  mongodbUri: string;
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  jwtAccessTtlSeconds: number;
  jwtRefreshTtlDays: number;
  apiPort: number;
  apiHost: string;
  corsOrigins?: string[];
  nodeEnv: string;
  rateLimitMax: number;
  rateLimitWindowMs: number;
  bodySizeLimit: number;
  maxFileSizeBytes: number;
  logLevel: string;
}

let configInstance: AppConfig | null = null;

function getConfigInner(): AppConfig {
  if (configInstance) return configInstance;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors;
    const missingFields = errors && Object.keys(errors).length > 0 ? Object.keys(errors) : [];
    if (missingFields.length === 0) {
      console.error("Invalid API environment variables:", errors);
      process.exit(1);
    }
    throw new Error(`Missing API environment variables: ${missingFields.join(", ")}`);
  }
  const isProduction = parsed.data.NODE_ENV === "production";
  // A server on 127.0.0.1 cannot be reached from outside the container.
  const apiHost =
    isProduction && !process.env.API_HOST ? "0.0.0.0" : parsed.data.API_HOST;

  configInstance = {
    mongodbUri: parsed.data.MONGODB_URI,
    jwtAccessSecret: parsed.data.JWT_ACCESS_SECRET,
    jwtRefreshSecret: parsed.data.JWT_REFRESH_SECRET,
    jwtAccessTtlSeconds: parsed.data.JWT_ACCESS_TTL_SECONDS,
    jwtRefreshTtlDays: parsed.data.JWT_REFRESH_TTL_DAYS,
    apiPort: parsed.data.PORT ?? parsed.data.API_PORT,
    apiHost,
    corsOrigins: [
      ...new Set([
        ...(isProduction ? [] : ["http://localhost:3000", "http://127.0.0.1:3000"]),
        ...parsed.data.CORS_ORIGINS.split(",")
          .map((origin) => origin.trim())
          .filter((origin) => origin.length > 0),
      ]),
    ],
    nodeEnv: parsed.data.NODE_ENV,
    rateLimitMax: parsed.data.RATE_LIMIT_MAX,
    rateLimitWindowMs: parsed.data.RATE_LIMIT_WINDOW_MS,
    bodySizeLimit: parsed.data.BODY_SIZE_LIMIT,
    maxFileSizeBytes: parsed.data.MAX_FILE_SIZE_BYTES,
    logLevel: parsed.data.LOG_LEVEL,
  };
  return configInstance;
}

export function setTestEnv(env: AppConfig) {
  configInstance = env;
}

export function getConfig(): AppConfig {
  return getConfigInner();
}

// Config object with getters that read from getConfig() on each access.
// This lets setTestEnv() in tests take effect immediately.
export const config: AppConfig = new (class {
  get mongodbUri() { return getConfig().mongodbUri; }
  get jwtAccessSecret() { return getConfig().jwtAccessSecret; }
  get jwtRefreshSecret() { return getConfig().jwtRefreshSecret; }
  get jwtAccessTtlSeconds() { return getConfig().jwtAccessTtlSeconds; }
  get jwtRefreshTtlDays() { return getConfig().jwtRefreshTtlDays; }
  get apiPort() { return getConfig().apiPort; }
  get apiHost() { return getConfig().apiHost; }
  get corsOrigins() { return getConfig().corsOrigins ?? []; }
  get nodeEnv() { return getConfig().nodeEnv; }
  get rateLimitMax() { return getConfig().rateLimitMax; }
  get rateLimitWindowMs() { return getConfig().rateLimitWindowMs; }
  get bodySizeLimit() { return getConfig().bodySizeLimit; }
  get maxFileSizeBytes() { return getConfig().maxFileSizeBytes; }
  get logLevel() { return getConfig().logLevel; }
})();
