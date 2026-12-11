export type RiskClassification =
  | "high_risk"
  | "suspicious"
  | "uncertain"
  | "no_known_warning_found";

export type Confidence = "low" | "medium" | "high";

export type CheckType = "message" | "url" | "phone" | "qr" | "document" | "job_offer";

export type Plan = "free" | "personal" | "family" | "annual_personal" | "annual_family";
export type SubscriptionStatus = "active" | "paused" | "cancelled" | "past_due";
export type AccountStatus = "active" | "suspended" | "deleted";

export interface UserSummary {
  id: string;
  email: string;
  phone?: string | null;
  displayName: string | null;
  preferredLanguage: string | null;
  accountStatus: AccountStatus;
  subscription: {
    plan: Plan;
    status: SubscriptionStatus;
  };
  createdAt: string;
}

export interface CheckSummary {
  checkId: string;
  type: CheckType;
  classification: RiskClassification;
  confidence: Confidence;
  summary: string;
  createdAt: string;
  expiresAt: string | null;
}
