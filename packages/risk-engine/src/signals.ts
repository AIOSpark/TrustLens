import type { RiskSignal } from "./types.js";

export type SignalType =
  | "known_malicious_url"
  | "domain_impersonation"
  | "credential_request"
  | "payment_pressure"
  | "recruitment_fee"
  | "qr_payment_intent"
  | "suspicious_contact"
  | "document_inconsistency"
  | "urgent_account_claim"
  | "lookalike_domain"
  | "shortened_url"
  | "unexpected_payment_request"
  | "suspicious_recruitment_link"
  | "company_domain_mismatch"
  | "generic_sender";

export const SIGNAL_SOURCES = {
  rules_engine: "rules_engine",
  threat_intelligence: "threat_intelligence",
  domain_data: "domain_data",
  user_report: "user_report",
  ocr_extraction: "ocr_extraction",
  content_analysis: "content_analysis",
} as const;

export function createSignal(
  type: SignalType,
  severity: "low" | "medium" | "high",
  source: keyof typeof SIGNAL_SOURCES,
  explanation: string,
  sourceReference?: string,
  observedAt = new Date().toISOString()
): RiskSignal {
  return {
    type,
    severity,
    source,
    sourceReference,
    observedAt,
    explanation,
  };
}

export const SIGNAL_EXPLANATIONS: Record<SignalType, string> = {
  known_malicious_url:
    "A trusted threat-intelligence source reports this URL as malicious.",
  domain_impersonation:
    "The domain resembles a trusted organization but is not the official domain.",
  credential_request:
    "The content asks for an OTP, PIN, password, CVV or other credential.",
  payment_pressure:
    "The content tries to force a fast payment or transfer.",
  recruitment_fee:
    "The offer asks for a registration, training, processing, security deposit or similar fee.",
  qr_payment_intent:
    "The QR code asks the user to make a payment or authorize a money transfer.",
  suspicious_contact:
    "The sender or phone number has reports or unusual patterns worth checking.",
  document_inconsistency:
    "The document has wording, formatting or claims that do not match a typical official notice.",
  urgent_account_claim:
    "The message claims an account will be blocked or limited and demands immediate action.",
  lookalike_domain:
    "The domain uses characters or segments intended to look like a trusted domain.",
  shortened_url:
    "The link is shortened, which hides the final destination.",
  unexpected_payment_request:
    "The message asks for money in a way the recipient did not expect.",
  suspicious_recruitment_link:
    "The application link points to a non-company domain or an unusual service.",
  company_domain_mismatch:
    "The message claims to be from a company but uses a personal or unrelated email domain.",
  generic_sender:
    "The sender identity is generic or cannot be matched to a real organization.",
};
