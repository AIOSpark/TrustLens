import { createMessageSignal as createSignal, type SignalType } from "./helpers.js";

export function analyzePhone(phoneNumber: string): import("@trustlens/risk-engine").RiskSignal[] {
  const signals: import("@trustlens/risk-engine").RiskSignal[] = [];
  const normalized = normalizePhoneNumber(phoneNumber);

  // 1. Short-code lookalike: numbers that look like 10-digit but are actually short codes
  //    In India, common short codes: 1800 (toll-free), 1900 (premium), 5-7 digit codes
  if (/^\d{5,7}$/.test(normalized)) {
    signals.push(createSignal(
      "suspicious_contact",
      "medium",
      "This number has only 5 to 7 digits. Short codes are sometimes used by scammers to look like official numbers. Verify before calling."
    ));
  } else if (/^1800\d{6}$/.test(normalized) || /^1900\d{6}$/.test(normalized)) {
    signals.push(createSignal(
      "suspicious_contact",
      "medium",
      "This 10-digit number starts with 1800 or 1900, which is a short code pattern. Short codes are sometimes used by scammers to look like official numbers. Verify before calling."
    ));
  }

  // 2. Indian mobile number patterns: +91 followed by 10 digits
  //    Check if it looks like a mobile number but has suspicious patterns
  // Check for suspicious patterns in the 10-digit mobile number
  // normalized is already stripped of +91 and leading 0, so it's 10 digits
  const digitsOnly = normalized;
  if (digitsOnly.length === 10) {
    // Repeated digits (e.g., 9999999999)
    if (/^(\d)\1{9}$/.test(digitsOnly)) {
      signals.push(createSignal(
        "suspicious_contact",
        "medium",
        "This phone number has a repeating pattern. It may be a fake number used for spam or fraud."
      ));
    }
    // Patterned digits (e.g., 1234567890)
    if (/^1234567890$/.test(digitsOnly) || /^0987654321$/.test(digitsOnly)) {
      signals.push(createSignal(
        "suspicious_contact",
        "medium",
        "This phone number has a sequential pattern. It may be a fake number used for spam or fraud."
      ));
    }
  }

  // 3. Landline-like but with too many digits (fake number)
  if (/^\+91\d{11,}$/.test(normalized) || /^\d{11,}$/.test(normalized.replace(/^\+91/, ""))) {
    signals.push(createSignal(
      "suspicious_contact",
      "medium",
      "This number has more than 10 digits after the country code. Indian mobile numbers have exactly 10 digits. This may be a fake number."
    ));
  }

  // 4. Numbers starting with 0 after +91 (not valid)
  //    Check the original string: +91 followed by 0 is not valid
  const original = phoneNumber.trim();
  if (/^\+910/.test(original) || /^910\d{9,}$/.test(original.replace(/^\+/, ""))) {
    signals.push(createSignal(
      "suspicious_contact",
      "high",
      "Indian numbers after +91 should not start with 0. This may be a fake number."
    ));
  }

  // 5. WhatsApp/Telegram-only contact pattern: number given with "WhatsApp only" or similar
  //    This is checked by the caller, not here, but we note the pattern

  // 6. Check if number is in our spam/fraud store (stub — production would query a store)
  //    In production, this would check a store of reported numbers

  return signals;
}

export function normalizePhoneNumber(phoneNumber: string): string {
  let n = phoneNumber.trim();

  // Remove leading +
  if (n.startsWith("+")) {
    n = n.slice(1);
  }

  // Remove all non-digits
  n = n.replace(/\D/g, "");

  // If it starts with 91 and has 12 digits (91 + 10), remove the 91
  if (n.startsWith("91") && n.length === 12) {
    n = n.slice(2);
  }

  // If it starts with 0 and has 11 digits, remove the 0
  if (n.startsWith("0") && n.length === 11) {
    n = n.slice(1);
  }

  return n;
}

export function describePhoneNumber(phoneNumber: string): string {
  const normalized = normalizePhoneNumber(phoneNumber);
  const original = phoneNumber.trim();

  if (/^\+91[6-9]\d{9}$/.test(original)) {
    return `Indian mobile number (+91)`;
  }
  if (/^\+91\d{10}$/.test(original)) {
    return `Indian number (+91)`;
  }
  if (/^\d{10}$/.test(normalized)) {
    if (/^[6-9]/.test(normalized)) {
      return `Indian mobile number (national format)`;
    }
    return `10-digit Indian number`;
  }
  if (/^\d{5,6}$/.test(normalized)) {
    return `Short code (5-6 digits)`;
  }
  return `Phone number (${original.length} digits)`;
}
