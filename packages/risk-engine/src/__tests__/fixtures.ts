import type { RiskSignal } from "../types.js";
import { createSignal, SIGNAL_SOURCES } from "../signals.js";

function now() {
  return new Date().toISOString();
}

export const fixtures = {
  // Genuine bank message: no pressure, no credential request, no impersonation
  genuineBankMessage: {
    label: "genuine bank message",
    signals: [],
    expected: { classification: "no_known_warning_found" as const, confidence: "low" as const },
  },

  // Fake bank message: urgent account claim + credential request
  fakeBankMessage: {
    label: "fake bank message",
    signals: [
      createSignal(
        "urgent_account_claim",
        "high",
        SIGNAL_SOURCES.rules_engine,
        "The message claims the account will be blocked and asks the recipient to verify immediately."
      ),
      createSignal(
        "credential_request",
        "high",
        SIGNAL_SOURCES.rules_engine,
        "The message asks the recipient to share an OTP to keep the account active."
      ),
    ],
    expected: { classification: "high_risk" as const, confidence: "medium" as const },
  },

  // Genuine recruitment message: normal job offer, no fee, no suspicious details
  genuineRecruitmentMessage: {
    label: "genuine recruitment message",
    signals: [],
    expected: { classification: "no_known_warning_found" as const, confidence: "low" as const },
  },

  // Fake recruitment message: registration fee + company domain mismatch
  fakeRecruitmentMessage: {
    label: "fake recruitment message",
    signals: [
      createSignal(
        "recruitment_fee",
        "high",
        SIGNAL_SOURCES.rules_engine,
        "The offer asks the candidate to pay a registration fee before starting."
      ),
      createSignal(
        "company_domain_mismatch",
        "medium",
        SIGNAL_SOURCES.content_analysis,
        "The message claims to be from a company but uses a personal email domain."
      ),
    ],
    expected: { classification: "suspicious" as const, confidence: "medium" as const },
  },

  // Genuine delivery message: normal update, no urgency, no payment request
  genuineDeliveryMessage: {
    label: "genuine delivery message",
    signals: [],
    expected: { classification: "no_known_warning_found" as const, confidence: "low" as const },
  },

  // Fake delivery message: shortened URL + payment pressure
  fakeDeliveryMessage: {
    label: "fake delivery message",
    signals: [
      createSignal(
        "shortened_url",
        "medium",
        SIGNAL_SOURCES.content_analysis,
        "The message uses a shortened link that hides the final destination."
      ),
      createSignal(
        "payment_pressure",
        "medium",
        SIGNAL_SOURCES.rules_engine,
        "The message asks for a small payment to release the delivery."
      ),
    ],
    expected: { classification: "suspicious" as const, confidence: "medium" as const },
  },

  // Safe URL: no known warning
  safeUrl: {
    label: "safe URL",
    signals: [],
    expected: { classification: "no_known_warning_found" as const, confidence: "low" as const },
  },

  // Malicious URL: known malicious indicator
  maliciousUrl: {
    label: "malicious URL",
    signals: [
      createSignal(
        "known_malicious_url",
        "high",
        SIGNAL_SOURCES.threat_intelligence,
        "A threat-intelligence provider reports this URL as malicious.",
        "indicator-123"
      ),
    ],
    expected: { classification: "high_risk" as const, confidence: "high" as const },
  },

  // Uncertain: single weak urgency phrase, no impersonation
  uncertainSingleUrgency: {
    label: "uncertain single urgency phrase",
    signals: [
      createSignal(
        "urgent_account_claim",
        "low",
        SIGNAL_SOURCES.content_analysis,
        "The message mentions urgency but there is no impersonation or credential request."
      ),
    ],
    expected: { classification: "uncertain" as const, confidence: "low" as const },
  },
};
