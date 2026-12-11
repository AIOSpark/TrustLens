import { collection } from "../modules/checks/mongodb.js";

export interface ThreatIndicator {
  indicator: string;
  value: string;
  classification: "malicious" | "suspicious" | "safe";
  confidence: "high" | "medium" | "low";
  source: string;
  sourceReference?: string;
  observedAt: Date;
  expiresAt: Date;
}

export interface ThreatProviderResult {
  indicators: ThreatIndicator[];
  cached: boolean;
  provider: string;
  latencyMs: number;
}

// Cache TTL in milliseconds
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export async function checkThreatIndicator(
  provider: string,
  indicator: string,
  value: string
): Promise<ThreatProviderResult> {
  const startTime = Date.now();

  // Check cache first
  const cached = await getCachedResult(provider, indicator, value);
  if (cached) {
    return {
      indicators: cached.indicators,
      cached: true,
      provider,
      latencyMs: Date.now() - startTime,
    };
  }

  // Check if provider key is configured
  const providerKey = process.env[`THREAT_${provider.toUpperCase()}_KEY`];
  if (!providerKey) {
    // No key - return empty result (fallback)
    const result: ThreatProviderResult = {
      indicators: [],
      cached: false,
      provider,
      latencyMs: Date.now() - startTime,
    };
    await cacheResult(provider, indicator, value, result);
    return result;
  }

  try {
    // Call the provider (mock implementation for now)
    const result = await callProvider(provider, indicator, value, providerKey);

    // Cache the result
    await cacheResult(provider, indicator, value, result);

    return {
      indicators: result.indicators,
      cached: false,
      provider,
      latencyMs: Date.now() - startTime,
    };
  } catch (err) {
    // Provider failure - return empty result, don't change class
    const result: ThreatProviderResult = {
      indicators: [],
      cached: false,
      provider,
      latencyMs: Date.now() - startTime,
    };
    await cacheResult(provider, indicator, value, result);
    return result;
  }
}

async function getCachedResult(
  provider: string,
  indicator: string,
  value: string
): Promise<ThreatProviderResult | null> {
  const cacheKey = `${provider}:${indicator}:${value}`;
  const cached = await collection().collection("threatIndicatorCache")
    .findOne({ provider, key: cacheKey });

  if (!cached) return null;

  // Check if expired
  if (cached.expiresAt && cached.expiresAt.getTime() < Date.now()) {
    await collection().collection("threatIndicatorCache")
      .deleteOne({ _id: cached._id });
    return null;
  }

  return {
    indicators: cached.indicators,
    cached: true,
    provider,
    latencyMs: 0,
  };
}

async function cacheResult(
  provider: string,
  indicator: string,
  value: string,
  result: ThreatProviderResult
): Promise<void> {
  const cacheKey = `${provider}:${indicator}:${value}`;
  const expiresAt = new Date(Date.now() + CACHE_TTL_MS);

  await collection().collection("threatIndicatorCache").updateOne(
    { provider, key: cacheKey },
    {
      $set: {
        provider,
        key: cacheKey,
        indicators: result.indicators,
        cached: result.cached,
        latencyMs: result.latencyMs,
        expiresAt,
      },
    },
    { upsert: true }
  );
}

async function callProvider(
  provider: string,
  indicator: string,
  value: string,
  apiKey: string
): Promise<ThreatProviderResult> {
  // In production, this would call the actual provider API
  // For now, return empty result (the real integration is kept out of the repo)
  // This is a placeholder that can be replaced with the actual provider call
  return {
    indicators: [],
    cached: false,
    provider,
    latencyMs: 0,
  };
}

// Global budget tracking
let threatProviderCallsThisMinute = 0;
const THREAT_PROVIDER_BUDGET_PER_MINUTE = 100;

export function checkThreatProviderBudget(): boolean {
  return threatProviderCallsThisMinute < THREAT_PROVIDER_BUDGET_PER_MINUTE;
}

export function incrementThreatProviderCall(): void {
  threatProviderCallsThisMinute++;
}

// Reset counter periodically (simplified)
setInterval(() => {
  threatProviderCallsThisMinute = 0;
}, 60 * 1000);
