// Public config for the TrustLens web app.
// These values are baked into the client bundle. Do not put secrets here.

/** URL of the Google Play store listing for the app. */
export const PLAY_STORE_URL =
  process.env.NEXT_PUBLIC_PLAY_STORE_URL ??
  "https://play.google.com/store/apps/details?id=in.aiospark.trustlens";

/** Email address shown on the support page. */
export const SUPPORT_EMAIL = process.env.NEXT_SUPPORT_EMAIL ?? "support@aiospark.in";

/** Email address shown for privacy and legal questions. */
export const PRIVACY_EMAIL = process.env.NEXT_PRIVACY_EMAIL ?? "privacy@aiospark.in";

/** Effective date of the current privacy policy and terms. */
export const DOCUMENT_DATE = "10 December 2026";
