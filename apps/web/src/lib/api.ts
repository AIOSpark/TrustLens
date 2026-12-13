// Client for the TrustLens API.
// The base URL is public config, baked into the bundle at build time.

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api/v1";

const REQUEST_TIMEOUT_MS = 20_000;
const SESSION_STORAGE_KEY = "trustlens_access_token";

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

async function postCheck(
  path: string,
  body: Record<string, unknown>
): Promise<CheckResult> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = getAccessToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(
      "NETWORK_ERROR",
      `Could not reach the server at ${API_BASE_URL}. Check your connection and try again.`,
      0
    );
  } finally {
    clearTimeout(timer);
  }

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    const code = json?.error?.code ?? "UNKNOWN_ERROR";
    const message =
      json?.error?.message ?? "The server could not complete this check.";
    throw new ApiError(code, message, res.status);
  }

  return json as CheckResult;
}

export function checkMessage(
  text: string,
  language = "en",
  saveHistory = false
): Promise<CheckResult> {
  return postCheck("/checks/message", { text, language, saveHistory });
}

export function checkUrl(
  url: string,
  language = "en",
  saveHistory = false
): Promise<CheckResult> {
  return postCheck("/checks/url", { url, language, saveHistory });
}

export function checkPhone(
  phoneNumber: string,
  language = "en",
  saveHistory = false
): Promise<CheckResult> {
  return postCheck("/checks/phone", { phoneNumber, language, saveHistory });
}

export function checkQr(
  payload: string,
  language = "en",
  saveHistory = false
): Promise<CheckResult> {
  return postCheck("/checks/qr", { payload, language, saveHistory });
}

/** Plain text for the user. Never shows a raw exception. */
export function friendlyErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return "Too many checks. Try again in a minute.";
    }
    if (error.status === 401) {
      return "Web checks need a signed-in TrustLens account. Use the TrustLens app to run this check.";
    }
    if (error.status === 0) {
      return error.message;
    }
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

export interface CheckResult {
  checkId: string;
  type?: string;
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
