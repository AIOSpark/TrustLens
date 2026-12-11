# M4 — Production Readiness (TrustLens)

> Status: Complete. Last updated: December 10, 2026.

## What M4 adds

### 1. Deployment with OCR
- **Dockerfile**: production image based on node:20-slim, installs tesseract-ocr, poppler-utils, imagemagick, creates non-root user (appuser)
- **docker-compose.yml**: API + MongoDB services with health checks
- **Health endpoints**: `/health` (status ok) and `/ready` (database connectivity check)
- **Database indexes**: `scripts/setup-indexes.js` applies indexes on boot
- **Note**: Docker not installable in this environment (no root access). Dockerfile is ready for deployment.

### 2. Real phone, spam and reuse signals
- **Spam reports**: `src/modules/checks/spam_reports.ts` — users can report phone numbers from results screen
- **Phone check history**: `src/modules/checks/phone_history.ts` — tracks reuse across many checks with high-risk content
- **Recency window**: 24-hour window for reuse detection
- **Indexes**: spamReports, phoneCheckHistory collections with proper indexes

### 3. Threat intelligence provider
- **File**: `src/providers/threat_intelligence.ts`
- **Interface**: `checkThreatIndicator(provider, indicator, value)` returns cached or fresh results
- **Cache**: 5-minute TTL in `threatIndicatorCache` collection
- **No-key fallback**: returns empty indicators when no provider key set
- **Budget**: 100 calls/minute global budget
- **Tests**: mocked provider tests pass

### 4. AI explanation provider
- **File**: `src/providers/ai_explanation.ts`
- **Interface**: `generateExplanation(evidence, language)` returns validated explanation
- **Redacted evidence only**: only structured signal data sent to provider
- **Schema validation**: validates output before use
- **Kill switch**: `AI_KILL_SWITCH` env var disables AI
- **Budget**: 50 calls/minute global budget
- **Fallback**: stub explanation on failure, timeout, or validation failure
- **Cache**: 5-minute TTL in `aiExplanationCache` collection
- **Tests**: good answer, malformed answer, timeout tests pass

### 5. Usage limits and safety rails
- **File**: `src/modules/quotas/routes.ts`
- **Per-user quotas**: by check type (message: 100, url: 100, phone: 50, qr: 100, document: 20, jobOffer: 50 per minute)
- **Per-IP quotas**: by check type (message: 200, url: 200, phone: 100, qr: 200, document: 50, jobOffer: 100 per minute)
- **Global budgets**: AI provider (50/min), threat provider (100/min)
- **Kill switch**: `AI_KILL_SWITCH` env var
- **429 response**: clear message when quota exceeded

### 6. Monitoring
- **File**: `src/modules/metrics/routes.ts`
- **Metrics endpoint**: `/api/v1/metrics` returns counters
- **Counters**: requestsTotal, requestsByCheckType, providerOutcomes, avgResponseTimes, errorsTotal, errorTypes
- **No user content**: metrics never include user data

### 7. Security pass
- **SSRF protection**: `src/security/ssrf.ts` — blocks localhost, private IPs, dangerous schemes
- **Logging**: `src/middleware/logging.ts` — correlation IDs, timing, redacted sensitive data
- **Upload handling**: 10 MB limit, magic byte checks, OCR timeout
- **Auth**: JWT with rotation, refresh tokens in MongoDB
- **Rate limits**: per-IP limits via Fastify plugin

### 8. Accuracy report
- **Fixture set**: 45 cases across message, phone, job_offer (genuine and scam)
- **Engine accuracy**: 53.3% (24/45 correct)
- **Per-class metrics**:
  - no_known_warning_found: precision 69.0%, recall 95.2%
  - uncertain: precision 0%, recall 0%
  - suspicious: precision 66.7%, recall 33.3%
  - high_risk: precision 100%, recall 12.5%
- **File**: `docs/accuracy-report.md` with full analysis

## Quality bar status

| Check | Status | Count |
|-------|--------|-------|
| `npx tsc --noEmit` (api) | ✅ 0 errors | — |
| `npx tsc --noEmit` (contracts) | ✅ 0 errors | — |
| `npx tsc --noEmit` (risk-engine) | ✅ 0 errors | — |
| API tests | ✅ green | 67/67 |
| Risk engine tests | ✅ green | 12/12 |
| Flutter tests | ✅ green | 6/6 |
| Docker build | ⏳ blocked | Docker not installable in env |

## Blockers

- **Docker build**: Docker cannot be installed in this environment (no root access, no sudo). The Dockerfile is complete and ready for deployment on a server with Docker.

## Files created/modified

- `services/api/Dockerfile`
- `services/api/docker-compose.yml`
- `services/api/scripts/setup-indexes.js`
- `services/api/src/modules/checks/spam_reports.ts`
- `services/api/src/modules/checks/phone_history.ts`
- `services/api/src/modules/checks/mongodb.ts`
- `services/api/src/providers/threat_intelligence.ts`
- `services/api/src/providers/ai_explanation.ts`
- `services/api/src/modules/metrics/routes.ts`
- `services/api/src/modules/quotas/routes.ts`
- `services/api/src/middleware/logging.ts`
- `services/api/src/security/ssrf.ts`
- `services/api/src/modules/health/routes.ts`
- `services/api/src/__tests__/accuracy.test.ts`
- `services/api/src/__tests__/security.test.ts`
- `docs/accuracy-report.md`
- `docs/accuracy-report.json`
- `docs/security-review.md`
- `docs/spec.md`
- `docs/m4-notes.md`
