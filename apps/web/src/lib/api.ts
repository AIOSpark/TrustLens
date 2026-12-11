const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api/v1";

async function fetchApi(path: string, options: RequestInit = {}) {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...options.headers,
  };
  if (options.body && typeof options.body === "object") {
    options.body = JSON.stringify(options.body);
  }
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = json?.error ?? { code: "UNKNOWN_ERROR", message: "An unexpected error occurred." };
    throw new ApiError(error.code, error.message, res.status);
  }

  return json;
}

export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number) {
    super(message);
    this.name = "ApiError";
  }
}

export async function checkMessage(text: string, language = "en", saveHistory = false): Promise<CheckResult> {
  // M1: replace with real POST /api/v1/checks/message
  // The backend returns 501 until M1, so this is a placeholder.
  return {
    checkId: `check-web-${Date.now()}`,
    classification: "suspicious",
    confidence: "medium",
    summary:
      "This message uses urgency and asks you to act about your account. That is a common pattern in scam messages, but we cannot confirm who sent it.",
    signals: [
      {
        type: "urgent_account_claim",
        severity: "medium",
        explanation: "The message says your account may be blocked and asks you to act now.",
        source: "rules_engine",
      },
      {
        type: "credential_request",
        severity: "medium",
        explanation:
          "The message asks for an OTP or verification code. A real bank usually does not ask for these in a message.",
        source: "rules_engine",
      },
    ],
    limitations: [
      "The sender's identity has not been independently verified.",
      "This check does not confirm that the message is from your bank.",
    ],
    recommendedActions: [
      "Do not use links supplied in the message.",
      "Contact your bank through its official website or phone number that you verify yourself.",
      "Do not share any OTP, PIN, password or CVV with anyone.",
    ],
    language,
    createdAt: new Date().toISOString(),
  };
}

export interface CheckResult {
  checkId: string;
  classification: string;
  confidence: string;
  summary: string;
  signals: Array<{
    type: string;
    severity: string;
    explanation: string;
    source: string;
  }>;
  limitations: string[];
  recommendedActions: string[];
  language: string;
  createdAt: string;
}

