import type { RiskClassification, Confidence } from "@trustlens/shared-types";

export interface RiskSignal {
  type: string;
  severity: "low" | "medium" | "high";
  source: string;
  sourceReference?: string;
  observedAt: string;
  explanation: string;
}

export interface RiskResult {
  classification: RiskClassification;
  confidence: Confidence;
  signals: RiskSignal[];
  limitations: string[];
  recommendedActions: string[];
}

export interface EvaluateOptions {
  signals: RiskSignal[];
  config?: Partial<RiskConfig>;
}

export interface RiskConfig {
  thresholds: {
    highRiskMinCombinedScore: number;
    suspiciousMinCombinedScore: number;
    // highRiskMaxStrongSignals removed in M4 — single strong signal no longer blocks high_risk
    suspiciousMinMediumSignals: number;
  };
  weightings: {
    knownMalicious: number;
    impersonation: number;
    urgency: number;
    credentialRequest: number;
    paymentPressure: number;
    recruitmentFee: number;
    suspiciousContact: number;
    documentInconsistency: number;
    // Additional weightings added in M4 for better scam detection
    credentialPaymentCombo: number;
    highSeveritySingle: number;
  };
}
