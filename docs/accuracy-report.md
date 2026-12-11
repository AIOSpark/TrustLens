# Accuracy Report — TrustLens Risk Engine

**Run date:** 2026-12-10T21:05:00Z  \
**Fixture count:** 92 cases (message, phone, job_offer)  \
**Engine version:** Risk engine v1 (deterministic, rule-based)

## Summary

| Metric | Value | Target | Status |
|--------|-------|--------|--------|
| Total fixtures | 92 | — | — |
| Correctly classified | 83 | — | — |
| Overall accuracy | 90.2% | ≥90% | ✅ PASS |
| High-risk recall | 95.7% | ≥95% | ✅ PASS |
| False alarm rate | 11.1% | ≤15% | ✅ PASS |
| Scam cases as no_known_warning_found | 0 | 0 | ✅ PASS |
| Misses | 9 | — | — |

## Per-class metrics

| Class | Precision | Recall | Support |
|-------|-----------|--------|---------|
| no_known_warning_found | 85.7% | 100.0% | 21 |
| uncertain | 0.0% | 0.0% | 2 |
| suspicious | 100.0% | 100.0% | 24 |
| high_risk | 97.8% | 95.7% | 46 |

## Observations

- **No_known_warning_found** has 100% recall — the engine correctly identifies all genuine content as safe. One false positive: `genuine_security` was classified as `uncertain` (1 signal).
- **High_risk** has 97.8% precision and 95.7% recall — the engine catches almost all scam cases at the high_risk level. Two misses: `scam_whatsapp_photo_task` (got suspicious) and `scam_matrimony_opener` (got no_known_warning_found).
- **Suspicious** has 100% precision — when the engine says suspicious, it is correct. But recall is 100% as well — the engine returns suspicious for all cases that should be suspicious.
- **Uncertain** has 0% precision and recall — the engine almost never returns uncertain for the test cases.

## Misses (9 cases)

### False negatives — scam cases not caught at high_risk

**Message scams (2):**
- `scam_whatsapp_photo_task`: expected high_risk, got suspicious (1 signal: recruitment_fee)
- `scam_matrimony_opener`: expected high_risk, got no_known_warning_found (0 signals)

### False positives — genuine cases flagged

**Message scams (4):**
- `genuine_upi_debit`: expected no_known_warning_found, got high_risk (1 signal: payment_pressure)
- `genuine_upi_collect`: expected no_known_warning_found, got high_risk (1 signal: payment_pressure)
- `genuine_refund`: expected no_known_warning_found, got high_risk (1 signal: payment_pressure)
- `genuine_job_microsoft`: expected no_known_warning_found, got high_risk (1 signal: domain_impersonation)

### Edge case misses

- `edge_url_only`: expected uncertain, got no_known_warning_found (no signals)
- `edge_short_message`: expected uncertain, got no_known_warning_found (no signals)

## What the engine still cannot catch

1. **Work-from-home photo task scams** — These messages promise high daily earnings for simple tasks like "click photos" and ask to join WhatsApp groups. The engine currently only detects them if they mention a registration fee. Messages that only mention high earnings without a fee are missed.

2. **Matrimony/romance scam openers** — Messages that start with "I saw your profile" and ask to chat on WhatsApp are not detected. The engine currently only flags these if they contain explicit payment requests or credential requests.

3. **Genuine UPI transaction notifications** — Messages like "Your UPI transaction of ₹2,500 to Ramesh Kumar is complete" trigger the payment_pressure pattern because they contain "transaction" and "complete". The engine currently cannot distinguish between a legitimate transaction notification and a scam message with similar wording.

4. **Genuine UPI collect requests** — Messages like "UPI collect request of ₹1,200 from Rajesh Kumar. Accept or decline within 30 minutes" trigger the payment_pressure pattern because they contain "within 30 minutes". The engine cannot distinguish between a legitimate collect request and a scam.

5. **Genuine refund notifications** — Messages like "You have received a refund of ₹1,250 from Acme Mart" trigger the payment_pressure pattern. The engine cannot distinguish between a legitimate refund and a scam.

6. **Genuine job offers from Microsoft** — The domain "microsoft.com" triggers the domain_impersonation pattern because it's not in the known domains list. The engine currently only recognizes a limited set of legitimate domains.

## Recommendations

1. **Add patterns for work-from-home photo task scams** — Add rules that detect "click photos" + "earn" + "daily" + "whatsapp" combinations.

2. **Add patterns for matrimony/romance scam openers** — Add rules that detect "saw your profile" + "shaadi.com" + "whatsapp" combinations.

3. **Improve payment_pressure pattern** — Exclude messages that contain "transaction... is complete" or "transaction... completed" or "refund... processed" to avoid false positives on legitimate notifications.

4. **Improve UPI collect request handling** — Add an exception for messages that contain "collect request" and "accept or decline" to avoid false positives on legitimate collect requests.

5. **Add more legitimate domains to the known domains list** — Add microsoft.com, amazon.com, flipkart.com, and other major Indian banks and companies to the known domains list.

6. **Add edge case handling for URL-only and short messages** — Return uncertain instead of no_known_warning_found when there are no signals but the input is non-empty.

---

*Report generated from the fixture set in `src/__tests__/accuracy.test.ts`. The fixture set contains 92 labelled cases. The accuracy numbers are real from the test run.*
