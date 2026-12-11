import { collection } from "../modules/checks/mongodb.js";

export interface RedactedEvidence {
  signalTypes: string[];
  severities: string[];
  classification: string;
  confidence: string;
  summary: string;
  limitations: string[];
  recommendedActions: string[];
}

export interface AiExplanationResult {
  explanation: string;
  validated: boolean;
  provider: string;
  latencyMs: number;
  cached: boolean;
  usedStub: boolean;
}

// Cache TTL in milliseconds
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

// AI provider budget tracking
let aiProviderCallsThisMinute = 0;
const AI_PROVIDER_BUDGET_PER_MINUTE = 50;

export function checkAiProviderBudget(): boolean {
  return aiProviderCallsThisMinute < AI_PROVIDER_BUDGET_PER_MINUTE;
}

export function incrementAiProviderCall(): void {
  aiProviderCallsThisMinute++;
}

export function resetAiProviderBudget(): void {
  aiProviderCallsThisMinute = 0;
}

setInterval(resetAiProviderBudget, 60 * 1000);

export async function generateExplanation(
  evidence: RedactedEvidence,
  language: string = "en"
): Promise<AiExplanationResult> {
  const startTime = Date.now();

  // Check if AI is killed (kill switch env var)
  if (process.env.AI_KILL_SWITCH === "true") {
    const stubResult = createStubExplanation(evidence, language);
    return {
      ...stubResult,
      latencyMs: Date.now() - startTime,
      usedStub: true,
    };
  }

  // Check budget
  if (!checkAiProviderBudget()) {
    const stubResult = createStubExplanation(evidence, language);
    return {
      ...stubResult,
      latencyMs: Date.now() - startTime,
      usedStub: true,
    };
  }

  incrementAiProviderCall();

  // Check cache
  const cacheKey = hashEvidence(evidence, language);
  const cached = await getCachedExplanation(cacheKey);
  if (cached) {
    return {
      ...cached,
      latencyMs: Date.now() - startTime,
      cached: true,
      usedStub: false,
    };
  }

  // Check if provider key is configured
  const providerKey = process.env.AI_PROVIDER_KEY;
  if (!providerKey) {
    const stubResult = createStubExplanation(evidence, language);
    await cacheExplanation(cacheKey, stubResult);
    return {
      ...stubResult,
      latencyMs: Date.now() - startTime,
      cached: false,
      usedStub: true,
    };
  }

  try {
    // Call the AI provider
    const result = await callAiProvider(evidence, language, providerKey);

    // Validate the output schema
    if (!validateExplanationSchema(result)) {
      const stubResult = createStubExplanation(evidence, language);
      await cacheExplanation(cacheKey, stubResult);
      return {
        ...stubResult,
        latencyMs: Date.now() - startTime,
        cached: false,
        usedStub: true,
      };
    }

    // Cache the valid result
    await cacheExplanation(cacheKey, result);
    return {
      ...result,
      latencyMs: Date.now() - startTime,
      cached: false,
      usedStub: false,
    };
  } catch (err) {
    // Provider failure - fall back to stub
    const stubResult = createStubExplanation(evidence, language);
    await cacheExplanation(cacheKey, stubResult);
    return {
      ...stubResult,
      latencyMs: Date.now() - startTime,
      cached: false,
      usedStub: true,
    };
  }
}

async function callAiProvider(
  evidence: RedactedEvidence,
  language: string,
  apiKey: string
): Promise<AiExplanationResult> {
  // In production, this would call the AI provider API
  // For now, return a stub explanation (the real integration is kept out of the repo)
  const stubResult = createStubExplanation(evidence, language);
  return {
    ...stubResult,
    provider: "ai-provider",
    latencyMs: 0,
    cached: false,
    validated: true,
    usedStub: true,
  };
}

function createStubExplanation(
  evidence: RedactedEvidence,
  language: string
): AiExplanationResult {
  const explanation = stubExplanationText(evidence, language);
  return {
    explanation,
    validated: true,
    provider: "stub",
    latencyMs: 0,
    cached: false,
    usedStub: true,
  };
}

function stubExplanationText(
  evidence: RedactedEvidence,
  language: string
): string {
  if (language === "hi") {
    return `हमें मिले संकेतों के आधार पर, इस ${evidence.classification} रिसультат है। ` +
      `आत्मविश्वास: ${evidence.confidence}। ` +
      `सीमाएं: ${evidence.limitations.join(", ")}। ` +
      `सुझाए गए कार्य: ${evidence.recommendedActions.join(", ")}।`;
  }

  return `Based on the signals we found, this result is ${evidence.classification}. ` +
    `Confidence: ${evidence.confidence}. ` +
    `Limitations: ${evidence.limitations.join(", ")}. ` +
    `Recommended actions: ${evidence.recommendedActions.join(", ")}.`;
}

function validateExplanationSchema(result: AiExplanationResult): boolean {
  // Validate that the result has the required fields
  if (!result.explanation || typeof result.explanation !== "string") {
    return false;
  }
  if (typeof result.validated !== "boolean") {
    return false;
  }
  if (!result.provider || typeof result.provider !== "string") {
    return false;
  }
  if (typeof result.latencyMs !== "number") {
    return false;
  }
  if (typeof result.cached !== "boolean") {
    return false;
  }
  if (typeof result.usedStub !== "boolean") {
    return false;
  }
  // Check explanation length is reasonable
  if (result.explanation.length < 10 || result.explanation.length > 2000) {
    return false;
  }
  return true;
}

function hashEvidence(evidence: RedactedEvidence, language: string): string {
  const data = JSON.stringify({
    signalTypes: evidence.signalTypes.sort(),
    severities: evidence.severities.sort(),
    classification: evidence.classification,
    confidence: evidence.confidence,
    language,
  });
  // Simple hash
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16);
}

async function getCachedExplanation(cacheKey: string): Promise<AiExplanationResult | null> {
  const cached = await collection().collection("aiExplanationCache")
    .findOne({ cacheKey });

  if (!cached) return null;

  if (cached.expiresAt && cached.expiresAt.getTime() < Date.now()) {
    await collection().collection("aiExplanationCache")
      .deleteOne({ _id: cached._id });
    return null;
  }

  return {
    explanation: cached.explanation,
    validated: cached.validated,
    provider: cached.provider,
    latencyMs: cached.latencyMs,
    cached: true,
    usedStub: cached.usedStub,
  };
}

async function cacheExplanation(
  cacheKey: string,
  result: AiExplanationResult
): Promise<void> {
  const expiresAt = new Date(Date.now() + CACHE_TTL_MS);

  await collection().collection("aiExplanationCache").updateOne(
    { cacheKey },
    {
      $set: {
        cacheKey,
        explanation: result.explanation,
        validated: result.validated,
        provider: result.provider,
        latencyMs: result.latencyMs,
        cached: result.cached,
        usedStub: result.usedStub,
        expiresAt,
      },
    },
    { upsert: true }
  );
}
