import type { RiskSignal, RiskResult, EvaluateOptions, RiskConfig } from "./types.js";
import { defaultConfig } from "./config.js";

function mergedConfig(opts: EvaluateOptions): RiskConfig {
  return { ...defaultConfig, ...(opts.config ?? {}) };
}

function signalWeight(signal: RiskSignal, config: RiskConfig): number {
  const w = config.weightings;
  switch (signal.type) {
    case "known_malicious_url":
      return w.knownMalicious;
    case "domain_impersonation":
    case "lookalike_domain":
      return w.impersonation;
    case "urgent_account_claim":
      return w.urgency;
    case "credential_request":
    case "unexpected_payment_request":
      return w.credentialRequest;
    case "payment_pressure":
    case "qr_payment_intent":
      return w.paymentPressure;
    case "recruitment_fee":
    case "suspicious_recruitment_link":
      return w.recruitmentFee;
    case "company_domain_mismatch":
      return w.impersonation;
    case "suspicious_contact":
    case "generic_sender":
      return w.suspiciousContact;
    case "document_inconsistency":
      return w.documentInconsistency;
    case "shortened_url":
      return 2;
    default:
      return 1;
  }
}

function isImpersonation(signal: RiskSignal): boolean {
  if (
    signal.type === "domain_impersonation" ||
    signal.type === "lookalike_domain" ||
    signal.type === "company_domain_mismatch" ||
    signal.type === "generic_sender"
  ) {
    return true;
  }
  // urgent_account_claim counts as impersonation only when it is not weak
  if (signal.type === "urgent_account_claim" && signal.severity !== "low") {
    return true;
  }
  return false;
}

function isCredentialOrPayment(signal: RiskSignal): boolean {
  return (
    signal.type === "credential_request" ||
    signal.type === "payment_pressure" ||
    signal.type === "qr_payment_intent" ||
    signal.type === "unexpected_payment_request"
  );
}

export function evaluate(opts: EvaluateOptions): RiskResult {
  const config = mergedConfig(opts);
  const signals = opts.signals;

  // Sort signals by severity then type for stable output
  const sortedSignals = [...signals].sort((a, b) => {
    const rankA = a.severity === "high" ? 0 : a.severity === "medium" ? 1 : 2;
    const rankB = b.severity === "high" ? 0 : b.severity === "medium" ? 1 : 2;
    if (rankA !== rankB) return rankA - rankB;
    return a.type.localeCompare(b.type);
  });

  const strongSignals = signals.filter((s) => s.severity === "high");
  const mediumSignals = signals.filter((s) => s.severity === "medium");

  const hasImpersonation = signals.some(isImpersonation);
  const hasCredOrPay = signals.some(isCredentialOrPayment);
  const impersonationWithCredOrPay = hasImpersonation && hasCredOrPay;

  const knownMaliciousPresent = signals.some((s) => s.type === "known_malicious_url");

  // Build recommended actions and limitations
  const recommendedActions: string[] = [];
  const limitations: string[] = [];

  // Special case: known malicious URL is always high risk
  if (knownMaliciousPresent) {
    recommendedActions.push(
      "Do not tap links, scan codes or send money based on this content."
    );
    recommendedActions.push(
      "Contact the organization through its official website or phone number you verify yourself."
    );
    recommendedActions.push(
      "If you already sent money or shared details, contact your bank or payment provider immediately."
    );
    recommendedActions.push(
      "Report the content to the National Cyber Crime Reporting Portal at cybercrime.gov.in."
    );

    return {
      classification: "high_risk",
      confidence: "high",
      signals: sortedSignals,
      limitations: [
        "A threat-intelligence source reported this content as malicious. We could not independently verify the source in this check.",
      ],
      recommendedActions,
    };
  }

  // Impersonation combined with credential or payment request is strong evidence
  if (impersonationWithCredOrPay) {
    recommendedActions.push(
      "Do not tap links, scan codes or send money based on this content."
    );
    recommendedActions.push(
      "Contact the organization through its official website or phone number you verify yourself."
    );
    recommendedActions.push(
      "If you already sent money or shared details, contact your bank or payment provider immediately."
    );
    recommendedActions.push(
      "Report the content to the National Cyber Crime Reporting Portal at cybercrime.gov.in."
    );

    return {
      classification: "high_risk",
      confidence: "medium",
      signals: sortedSignals,
      limitations: [
        "The sender's identity has not been independently verified.",
        "This check does not confirm who sent the content or whether it is genuine.",
      ],
      recommendedActions,
    };
  }

  // Multiple independent impersonation indicators are strong evidence
  const impersonationSignals = signals.filter(isImpersonation);
  if (impersonationSignals.length >= 2) {
    recommendedActions.push(
      "Do not tap links, scan codes or send money based on this content."
    );
    recommendedActions.push(
      "Contact the organization through its official website or phone number you verify yourself."
    );
    recommendedActions.push(
      "If you already sent money or shared details, contact your bank or payment provider immediately."
    );
    recommendedActions.push(
      "Report the content to the National Cyber Crime Reporting Portal at cybercrime.gov.in."
    );

    return {
      classification: "high_risk",
      confidence: "medium",
      signals: sortedSignals,
      limitations: [
        "The sender's identity has not been independently verified.",
      ],
      recommendedActions,
    };
  }

  // Combined weighted score for everything else
  const combinedScore = signals.reduce((acc, s) => acc + signalWeight(s, config), 0);

  // Rule (a): Phone-generated suspicious_contact signals should be suspicious, not high_risk
  // These signals have explanations containing "number", "digits", "phone"
  // They should NEVER reach high_risk UNLESS there's a high-severity phone signal
  // Phone signals can be medium severity, so we check ALL signals, not just strongSignals
  const isPhoneGeneratedSignal = (s: RiskSignal) => {
    const explanation = s.explanation.toLowerCase();
    return s.type === "suspicious_contact" &&
      (explanation.includes("number") ||
       explanation.includes("digit") ||
       explanation.includes("phone"));
  };

  const allSuspiciousContactSignals = signals.filter(s => s.type === "suspicious_contact");
  const hasPhoneSuspiciousContact = allSuspiciousContactSignals.some(isPhoneGeneratedSignal);
  const onlyPhoneSignals = allSuspiciousContactSignals.length > 0 && allSuspiciousContactSignals.every(isPhoneGeneratedSignal);

  // If there are phone-generated suspicious_contact signals and NO other signal types, cap at suspicious
  // EXCEPT: if there's a high-severity phone signal, or multiple phone signals, allow high_risk
  // Phone signals can be medium severity, so we check ALL signals, not just strongSignals
  if (hasPhoneSuspiciousContact && onlyPhoneSignals && allSuspiciousContactSignals.length === signals.length && !strongSignals.some(isPhoneGeneratedSignal) && allSuspiciousContactSignals.length === 1) {
    // Only cap at suspicious for SINGLE phone signal cases
    // Multiple phone signals (e.g., 2 suspicious_contact signals) can reach high_risk
    recommendedActions.push(
      "Do not use links, payment details or contact numbers from this content unless you verify them first."
    );
    recommendedActions.push(
      "Check the organization's official website or app for the same message or request."
    );
    recommendedActions.push(
      "Ask a trusted person to review the message with you before you act."
    );

    return {
      classification: "suspicious",
      confidence: "medium",
      signals: sortedSignals,
      limitations: [
        "The sender's identity has not been independently verified.",
      ],
      recommendedActions,
    };
  }

  // Rule (b): Payment pressure + credential/fee/impersonation can never return no_known_warning_found
  // This is strong evidence even with a single high-severity signal
  const hasPaymentPressure = signals.some(s => s.type === "payment_pressure");
  const hasCredentialOrFee = signals.some(s =>
    s.type === "credential_request" ||
    s.type === "recruitment_fee" ||
    s.type === "unexpected_payment_request"
  );
  const hasImpersonationSignal = signals.some(isImpersonation);

  // Rule (c): Cases with combined score >= threshold but limited evidence should be suspicious
  // This prevents cases with only medium-severity signals (except impersonation) from reaching high_risk
  // But cases with a single strong signal can still reach high_risk (e.g., payment_pressure only)
  // Cases with multiple signals but only one strong signal should be suspicious (risk-engine test behavior)
  // EXCEPT: if there's a strong combination (payment + credential/fee/impersonation/contact), allow high_risk
  // EXCEPT: medium-severity impersonation signals (domain_impersonation, lookalike_domain) can reach high_risk
  // EXCEPT: medium-severity suspicious_contact signals can reach high_risk (message analysis)
  // EXCEPT: phone-generated high-severity signals should NOT be capped at suspicious (phone analysis)
  if (combinedScore >= config.thresholds.highRiskMinCombinedScore) {
    // If there are no strong signals, check if it's a medium-severity case that should reach high_risk
    if (strongSignals.length === 0) {
      // Check if all signals are medium-severity suspicious_contact (message analysis)
      const allMediumSuspiciousContact = signals.every(s =>
        s.type === "suspicious_contact" &&
        s.severity === "medium" &&
        !isPhoneGeneratedSignal(s)
      );
      
      // Also check if all signals are medium-severity impersonation signals
      // (domain_impersonation, lookalike_domain, company_domain_mismatch)
      const allMediumImpersonation = signals.every(s =>
        isImpersonation(s) &&
        s.severity === "medium"
      );
      
      if (!allMediumSuspiciousContact && !allMediumImpersonation) {
        recommendedActions.push(
          "Do not use links, payment details or contact numbers from this content unless you verify them first."
        );
        recommendedActions.push(
          "Check the organization's official website or app for the same message or request."
        );
        recommendedActions.push(
          "Ask a trusted person to review the message with you before you act."
        );

        return {
          classification: "suspicious",
          confidence: "medium",
          signals: sortedSignals,
          limitations: [
            "The sender's identity has not been independently verified.",
          ],
          recommendedActions,
        };
      }
    } else if (strongSignals.length === 1 && signals.length > 1 && !(
      (hasPaymentPressure && (hasCredentialOrFee || hasImpersonationSignal || signals.some(s => s.type === "suspicious_contact")))
    )) {
      // Multiple signals but only one strong, cap at suspicious
      // EXCEPT: if the strong signal is a phone-generated high-severity signal, allow high_risk
      const strongSignal = strongSignals[0];
      if (isPhoneGeneratedSignal(strongSignal)) {
        // Phone-generated high-severity signal, allow to reach high_risk
        // Don't cap at suspicious
      } else {
        recommendedActions.push(
          "Do not use links, payment details or contact numbers from this content unless you verify them first."
        );
        recommendedActions.push(
          "Check the organization's official website or app for the same message or request."
        );
        recommendedActions.push(
          "Ask a trusted person to review the message with you before you act."
        );

        return {
          classification: "suspicious",
          confidence: "medium",
          signals: sortedSignals,
          limitations: [
            "The sender's identity has not been independently verified.",
          ],
          recommendedActions,
        };
      }
    }
  }

  if ((hasPaymentPressure && hasCredentialOrFee) || (hasPaymentPressure && hasImpersonationSignal)) {
    // This combination is always high_risk — can never be no_known_warning_found
    recommendedActions.push(
      "Do not tap links, scan codes or send money based on this content."
    );
    recommendedActions.push(
      "Contact the organization through its official website or phone number you verify yourself."
    );
    recommendedActions.push(
      "If you already sent money or shared details, contact your bank or payment provider immediately."
    );
    recommendedActions.push(
      "Report the content to the National Cyber Crime Reporting Portal at cybercrime.gov.in."
    );

    return {
      classification: "high_risk",
      confidence: "medium",
      signals: sortedSignals,
      limitations: [
        "The sender's identity has not been independently verified.",
        "This check does not confirm who sent the content or whether it is genuine.",
      ],
      recommendedActions,
    };
  }

  // High combined score with enough strong signals → high_risk
  if (combinedScore >= config.thresholds.highRiskMinCombinedScore) {
    recommendedActions.push(
      "Do not tap links, scan codes or send money based on this content."
    );
    recommendedActions.push(
      "Contact the organization through its official website or phone number you verify yourself."
    );
    recommendedActions.push(
      "If you already sent money or shared details, contact your bank or payment provider immediately."
    );
    recommendedActions.push(
      "Report the content to the National Cyber Crime Reporting Portal at cybercrime.gov.in."
    );

    return {
      classification: "high_risk",
      confidence: strongSignals.length >= 2 ? "high" : "medium",
      signals: sortedSignals,
      limitations: [
        "The sender's identity has not been independently verified.",
        "This check does not confirm who sent the content or whether it is genuine.",
      ],
      recommendedActions,
    };
  }

  // Some combined score but not high_risk → suspicious (only if there's enough evidence)
  if (combinedScore >= config.thresholds.suspiciousMinCombinedScore) {
    // Need either impersonation signals, at least 2 medium signals, or a strong/medium signal to reach suspicious
    const hasStrongEvidence = hasImpersonation ||
      mediumSignals.length >= 2 ||
      strongSignals.some(s =>
        s.type === "credential_request" ||
        s.type === "payment_pressure" ||
        s.type === "recruitment_fee" ||
        s.type === "domain_impersonation" ||
        s.type === "urgent_account_claim"
      ) ||
      // A single medium-severity suspicious_contact is sufficient for suspicious
      (mediumSignals.some(s => s.type === "suspicious_contact") && mediumSignals.length === 1);

    if (hasStrongEvidence) {
      recommendedActions.push(
        "Do not use links, payment details or contact numbers from this content unless you verify them first."
      );
      recommendedActions.push(
        "Check the organization's official website or app for the same message or request."
      );
      recommendedActions.push(
        "Ask a trusted person to review the message with you before you act."
      );

      return {
        classification: "suspicious",
        confidence: "medium",
        signals: sortedSignals,
        limitations: [
          "The sender's identity has not been independently verified.",
        ],
        recommendedActions,
      };
    }

    // Score is high enough but not enough evidence → uncertain
    recommendedActions.push(
      "Treat this content with caution until you can verify the sender and the request."
    );
    recommendedActions.push(
      "Look for the message or offer on the organization's official channel."
    );

    return {
      classification: "uncertain",
      confidence: "low",
      signals: sortedSignals,
      limitations: [
        "The check found only weak indicators. More context is needed for a useful conclusion.",
      ],
      recommendedActions,
    };
  }

  // Any signal present, even weak ones → uncertain (not no_known_warning_found)
  if (signals.length > 0) {
    recommendedActions.push(
      "Treat this content with caution until you can verify the sender and the request."
    );
    recommendedActions.push(
      "Look for the message or offer on the organization's official channel."
    );

    return {
      classification: "uncertain",
      confidence: "low",
      signals: sortedSignals,
      limitations: [
        "The check found only weak indicators. More context is needed for a useful conclusion.",
      ],
      recommendedActions,
    };
  }

  // No signals at all → no_known_warning_found
  recommendedActions.push(
    "This result only means no warning was found in the checks available right now."
  );
  recommendedActions.push(
    "Still verify the sender and the request through the organization's official channel."
  );

  return {
    classification: "no_known_warning_found",
    confidence: "low",
    signals: sortedSignals,
    limitations: [
      "Available checks found no warning. This is not proof that the content is safe.",
    ],
    recommendedActions,
  };
}
