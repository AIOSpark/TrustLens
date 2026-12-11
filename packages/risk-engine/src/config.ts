import type { RiskConfig } from "./types.js";

export const defaultConfig: RiskConfig = {
  thresholds: {
    highRiskMinCombinedScore: 5,
    suspiciousMinCombinedScore: 2,
    suspiciousMinMediumSignals: 1,
  },
  weightings: {
    knownMalicious: 6,
    impersonation: 5,
    urgency: 4,
    credentialRequest: 5,
    paymentPressure: 5,
    recruitmentFee: 4,
    suspiciousContact: 5,
    documentInconsistency: 2,
    credentialPaymentCombo: 2,
    highSeveritySingle: 4,
  },
};
