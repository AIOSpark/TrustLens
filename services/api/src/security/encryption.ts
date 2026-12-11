import { z } from "zod";

// Never log raw message text, documents or secrets.
// Parse JSON safely and redact obvious secret patterns before any logging.

const sensitiveKey = /^(password|secret|token|bearer|api[_-]?key|auth[_-]?token|refresh[_-]?token|otp|pin|cvv|card[_-]?number)$/i;
const sensitiveInline = /(password|secret|token|bearer|api[_-]?key|auth[_-]?token|refresh[_-]?token|otp|pin|cvv|card[_-]?number)[=:][^\s,}"]*/i;

export function redactForLog(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    // Redact obvious secret-bearing strings like 'Bearer abc123' or 'password=Hunter2'
    if (sensitiveInline.test(value)) {
      return "[redacted]";
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(redactForLog);
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      // Redact any value under a sensitive key
      if (sensitiveKey.test(k)) {
        out[k] = "[redacted]";
      } else {
        out[k] = redactForLog(v);
      }
    }
    return out;
  }
  return value;
}

export function parseJSONSafe(raw: string): { success: true; data: unknown } | { success: false; error: string } {
  try {
    const parsed = JSON.parse(raw);
    return { success: true, data: parsed };
  } catch {
    return { success: false, error: "Invalid JSON" };
  }
}

export const safeBodySchema = z.object({
  // broad catch for structured logging without exposing raw content
  method: z.string(),
  path: z.string(),
  statusCode: z.number().int().positive(),
  timestamp: z.string().datetime(),
});
