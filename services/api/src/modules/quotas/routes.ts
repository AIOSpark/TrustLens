import Fastify, { FastifyInstance, FastifyRequest } from "fastify";

interface QuotaConfig {
  perUser: Record<string, number>;
  perIp: Record<string, number>;
  windowMs: number;
}

const defaultQuota: QuotaConfig = {
  perUser: {
    message: 100,
    url: 100,
    phone: 50,
    qr: 100,
    document: 20,
    jobOffer: 50,
  },
  perIp: {
    message: 200,
    url: 200,
    phone: 100,
    qr: 200,
    document: 50,
    jobOffer: 100,
  },
  windowMs: 60000, // 1 minute
};

interface QuotaState {
  userQuotas: Record<string, { count: number; windowStart: number }>;
  ipQuotas: Record<string, { count: number; windowStart: number }>;
}

const quotaState: QuotaState = {
  userQuotas: {},
  ipQuotas: {},
};

export function quotaRoutes(app: FastifyInstance): void {
  // Set quota config from env - use a plain object, not decoration
  const quotaConfig = {
    perUser: {
      message: parseInt(process.env.QUOTA_MESSAGE_PER_USER || "100", 10),
      url: parseInt(process.env.QUOTA_URL_PER_USER || "100", 10),
      phone: parseInt(process.env.QUOTA_PHONE_PER_USER || "50", 10),
      qr: parseInt(process.env.QUOTA_QR_PER_USER || "100", 10),
      document: parseInt(process.env.QUOTA_DOCUMENT_PER_USER || "20", 10),
      jobOffer: parseInt(process.env.QUOTA_JOB_OFFER_PER_USER || "50", 10),
    },
    perIp: {
      message: parseInt(process.env.QUOTA_MESSAGE_PER_IP || "200", 10),
      url: parseInt(process.env.QUOTA_URL_PER_IP || "200", 10),
      phone: parseInt(process.env.QUOTA_PHONE_PER_IP || "100", 10),
      qr: parseInt(process.env.QUOTA_QR_PER_IP || "200", 10),
      document: parseInt(process.env.QUOTA_DOCUMENT_PER_IP || "50", 10),
      jobOffer: parseInt(process.env.QUOTA_JOB_OFFER_PER_IP || "100", 10),
    },
    windowMs: 60000,
  };


  app.decorate("checkQuota", async (
    request: FastifyRequest,
    checkType: string
  ): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> => {
    const userId = (request as any).user?.sub;
    const ip = request.ip;

    const userQuota = userId ? (quotaConfig.perUser as any)[checkType] || 100 : Infinity;
    const ipQuota = (quotaConfig.perIp as any)[checkType] || 200;
    const windowMs = quotaConfig.windowMs;

    const now = Date.now();

    // Check user quota
    if (userId) {
      const userKey = `${userId}:${checkType}`;
      const userRecord = quotaState.userQuotas[userKey];

      if (!userRecord || now - userRecord.windowStart > windowMs) {
        // Reset window
        quotaState.userQuotas[userKey] = { count: 1, windowStart: now };
        return { allowed: true, remaining: userQuota - 1, resetAt: new Date(now + windowMs) };
      }

      if (userRecord.count >= userQuota) {
        return {
          allowed: false,
          remaining: 0,
          resetAt: new Date(userRecord.windowStart + windowMs),
        };
      }

      userRecord.count++;
    }

    // Check IP quota
    const ipKey = `${ip}:${checkType}`;
    const ipRecord = quotaState.ipQuotas[ipKey];

    if (!ipRecord || now - ipRecord.windowStart > windowMs) {
      quotaState.ipQuotas[ipKey] = { count: 1, windowStart: now };
      return { allowed: true, remaining: ipQuota - 1, resetAt: new Date(now + windowMs) };
    }

    if (ipRecord.count >= ipQuota) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: new Date(ipRecord.windowStart + windowMs),
      };
    }

    ipRecord.count++;

    return {
      allowed: true,
      remaining: Math.min(
        (userId ? userQuota - (quotaState.userQuotas[`${userId}:${checkType}`]?.count || 0) : ipQuota),
        ipQuota - ipRecord.count
      ),
      resetAt: new Date(now + windowMs),
    };
  });
}
