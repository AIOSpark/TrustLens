import Fastify, { FastifyInstance } from "fastify";

interface Metrics {
  requestsTotal: number;
  requestsByCheckType: Record<string, number>;
  providerOutcomes: Record<string, number>;
  responseTimes: Record<string, number[]>;
  errorsTotal: number;
  errorTypes: Record<string, number>;
  activeConnections: number;
  startTime: Date;
}

const metrics: Metrics = {
  requestsTotal: 0,
  requestsByCheckType: {},
  providerOutcomes: {},
  responseTimes: {},
  errorsTotal: 0,
  errorTypes: {},
  activeConnections: 0,
  startTime: new Date(),
};

export function metricsRoutes(app: FastifyInstance): void {
  // Increment metrics
  app.decorate("incrementMetric", (key: string, value: number = 1) => {
    (metrics as any)[key] = ((metrics as any)[key] || 0) + value;
  });

  app.decorate("recordCheckType", (checkType: string) => {
    metrics.requestsByCheckType[checkType] = (metrics.requestsByCheckType[checkType] || 0) + 1;
  });

  app.decorate("recordProviderOutcome", (provider: string, success: boolean) => {
    const key = `${provider}:${success ? "success" : "failure"}`;
    metrics.providerOutcomes[key] = (metrics.providerOutcomes[key] || 0) + 1;
  });

  app.decorate("recordResponseTime", (checkType: string, latencyMs: number) => {
    if (!metrics.responseTimes[checkType]) {
      metrics.responseTimes[checkType] = [];
    }
    metrics.responseTimes[checkType].push(latencyMs);
    // Keep only last 1000 samples
    if (metrics.responseTimes[checkType].length > 1000) {
      metrics.responseTimes[checkType].shift();
    }
  });

  app.decorate("recordError", (errorType: string) => {
    metrics.errorsTotal++;
    metrics.errorTypes[errorType] = (metrics.errorTypes[errorType] || 0) + 1;
  });

  // Metrics endpoint
  app.get("/metrics", async () => {
    // Calculate uptime
    const uptimeMs = Date.now() - metrics.startTime.getTime();

    // Calculate average response times
    const avgResponseTimes: Record<string, number> = {};
    for (const [checkType, times] of Object.entries(metrics.responseTimes)) {
      if (times.length > 0) {
        avgResponseTimes[checkType] = Math.round(
          times.reduce((a, b) => a + b, 0) / times.length
        );
      }
    }

    return {
      timestamp: new Date().toISOString(),
      uptimeMs,
      requestsTotal: metrics.requestsTotal,
      requestsByCheckType: metrics.requestsByCheckType,
      providerOutcomes: metrics.providerOutcomes,
      avgResponseTimes,
      errorsTotal: metrics.errorsTotal,
      errorTypes: metrics.errorTypes,
      activeConnections: metrics.activeConnections,
    };
  });
}
