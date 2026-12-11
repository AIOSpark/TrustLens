import type { RiskSignal } from "@trustlens/risk-engine";

function makeSignal(
  type: string,
  severity: "low" | "medium" | "high",
  explanation: string,
  sourceReference?: string,
  observedAt?: string
): RiskSignal {
  return {
    type,
    severity,
    source: "content_analysis",
    explanation,
    sourceReference,
    observedAt: observedAt ?? new Date().toISOString(),
  };
}

function isPrivateIp(host: string): boolean {
  // Check for IPv4 private ranges
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    const parts = host.split(".").map(Number);
    if (parts.length === 4) {
      const [a, b] = parts;
      if (a === 10 || a === 127 || (a === 169 && b === 254) ||
          (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) {
        return true;
      }
    }
  }
  // Check for IPv6 loopback
  if (host === "::1" || host === "localhost") return true;
  return false;
}

interface FetchResult {
  finalUrl: string;
  redirectChain: string[];
  contentLength: number;
  contentType: string;
  error?: { code: string; message: string };
}

async function safeFetchUrl(url: string): Promise<FetchResult> {
  const MAX_REDIRECTS = 5;
  const MAX_RESPONSE_SIZE = 1_000_000; // 1 MB
  const TIMEOUT_MS = 10_000;

  let currentUrl = url;
  const redirectChain: string[] = [];
  let redirectCount = 0;

  while (redirectCount <= MAX_REDIRECTS) {
    const parsed = new URL(currentUrl);

    // Block private IPs
    if (isPrivateIp(parsed.hostname)) {
      return {
        finalUrl: currentUrl,
        redirectChain,
        contentLength: 0,
        contentType: "",
        error: { code: "PRIVATE_IP_BLOCKED", message: "The URL resolves to a private address." },
      };
    }

    // Block non-http(s) schemes
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        finalUrl: currentUrl,
        redirectChain,
        contentLength: 0,
        contentType: "",
        error: { code: "UNSUPPORTED_SCHEME", message: "Only http and https URLs are supported." },
      };
    }

    // Enforce timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(currentUrl, {
        method: "GET",
        headers: { "User-Agent": "TrustLens/1.0 (security checker)" },
        signal: controller.signal,
        redirect: "manual", // We handle redirects ourselves
      });
      clearTimeout(timeoutId);

      const statusCode = response.status;

      // Handle redirects manually
      if (statusCode >= 300 && statusCode < 400 && response.redirected) {
        const location = response.headers.get("location");
        if (location) {
          const redirectUrl = new URL(location, currentUrl).href;
          // Check redirect target is not private
          const redirectParsed = new URL(redirectUrl);
          if (isPrivateIp(redirectParsed.hostname)) {
            return {
              finalUrl: currentUrl,
              redirectChain,
              contentLength: 0,
              contentType: "",
              error: { code: "PRIVATE_IP_BLOCKED", message: "A redirect target resolves to a private address." },
            };
          }
          redirectChain.push(redirectUrl);
          currentUrl = redirectUrl;
          redirectCount++;
          continue;
        }
      }

      // Check content length
      const contentLength = parseInt(response.headers.get("content-length") ?? "0", 10);
      if (contentLength > MAX_RESPONSE_SIZE) {
        return {
          finalUrl: currentUrl,
          redirectChain,
          contentLength,
          contentType: response.headers.get("content-type") ?? "",
          error: { code: "RESPONSE_TOO_LARGE", message: "The response is too large to analyze." },
        };
      }

      // Read a small portion to check content type (but don't store full content)
      const body = await response.body?.getReader().read().catch(() => null);
      const actualSize = body && body.value ? body.value.byteLength : 0;

      return {
        finalUrl: currentUrl,
        redirectChain,
        contentLength: actualSize,
        contentType: response.headers.get("content-type") ?? "",
      };
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === "AbortError") {
        return {
          finalUrl: currentUrl,
          redirectChain,
          contentLength: 0,
          contentType: "",
          error: { code: "TIMEOUT", message: "The URL took too long to respond." },
        };
      }
      return {
        finalUrl: currentUrl,
        redirectChain,
        contentLength: 0,
        contentType: "",
        error: { code: "FETCH_ERROR", message: `Could not fetch the URL: ${err.message}` },
      };
    }
  }

  return {
    finalUrl: currentUrl,
    redirectChain,
    contentLength: 0,
    contentType: "",
    error: { code: "TOO_MANY_REDIRECTS", message: "The URL redirected too many times." },
  };
}

function buildUrlSignals(fetchResult: FetchResult, originalUrl: string): RiskSignal[] {
  const signals: RiskSignal[] = [];
  const parsed = new URL(originalUrl);
  const hostname = parsed.hostname;

  // Check for shortener domains
  const shortenerDomains = ["bit.ly", "tinyurl.com", "goo.gl", "t.co", "tiny.cc", "shorturl.at", "is.gd", "buff.ly", "ow.ly", "dlvr.it", "rb.gy", "cli.gs", "tr.im", "v.gd", "bc.vc"];
  const domainLower = hostname.toLowerCase();
  for (const shortener of shortenerDomains) {
    if (domainLower === shortener || domainLower.endsWith("." + shortener)) {
      signals.push(makeSignal(
        "shortened_url",
        "medium",
        "The link uses a URL shortener, which hides the final destination.",
      ));
      break;
    }
  }

  // Check for lookalike domains (homoglyphs, extra subdomains, etc.)
  const knownDomains = ["paypal.com", "amazon.com", "google.com", "apple.com", "microsoft.com", "facebook.com", "instagram.com", "whatsapp.com", "chase.com", "bankofamerica.com", "wellsfargo.com", "citi.com"];
  for (const known of knownDomains) {
    if (domainLower.includes(known.toLowerCase()) && domainLower !== known.toLowerCase()) {
      signals.push(makeSignal(
        "lookalike_domain",
        "high",
        `The domain "${hostname}" resembles "${known}" but is not the official domain.`,
      ));
      break;
    }
  }

  // Check for IP literal host
  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    signals.push(makeSignal(
      "suspicious_contact",
      "medium",
      "The URL uses an IP address instead of a domain name.",
    ));
  }

  // Check for credential-path keywords
  const credentialPathKeywords = ["login", "signin", "auth", "verify", "confirm", "password", "otp", "cvv", "banking", "account", "secure", "update", "profile"];
  const pathLower = parsed.pathname.toLowerCase();
  for (const keyword of credentialPathKeywords) {
    if (pathLower.includes(keyword)) {
      signals.push(makeSignal(
        "credential_request",
        "medium",
        `The URL path contains "${keyword}", which may indicate a login or credential page.`,
      ));
      break;
    }
  }

  // Check TLS status (if https)
  if (parsed.protocol === "https:") {
    // In a real implementation, we'd check cert validity
    // For now, note that TLS is used but we can't verify cert details
  }

  return signals;
}

function buildSummary(result: {
  classification: string;
  confidence: string;
  signals: RiskSignal[];
  limitations: string[];
  recommendedActions: string[];
}): string {
  const classificationLabels: Record<string, string> = {
    high_risk: "High risk",
    suspicious: "Suspicious",
    uncertain: "Uncertain",
    no_known_warning_found: "No known warning found",
  };
  const confidenceLabels: Record<string, string> = {
    high: "high confidence",
    medium: "medium confidence",
    low: "low confidence",
  };
  const label = classificationLabels[result.classification] ?? result.classification;
  const conf = confidenceLabels[result.confidence] ?? result.confidence;

  if (result.signals.length === 0) {
    return `${label} with ${conf}. No warning signals were found.`;
  }

  const signalTypes = result.signals.map((s) => s.type).join(", ");
  return `${label} with ${conf}. Signals: ${signalTypes}.`;
}

export { safeFetchUrl, buildUrlSignals, buildSummary, makeSignal as createMessageSignal, isPrivateIp };

export type { RiskSignal };

export { SIGNAL_SOURCES, SIGNAL_EXPLANATIONS, type SignalType } from "@trustlens/risk-engine";

