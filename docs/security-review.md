# Security Review — TrustLens API (M4)

**Date:** 2026-12-10  
**Reviewer:** Automated + manual review  
**Scope:** SSRF, upload handling, auth, rate limits, prompt injection, secrets

## 1. SSRF Protection

### What was checked
- URL fetcher in `src/modules/checks/url.ts` (if any direct URL fetching)
- Any internal service calls
- Provider integrations

### Findings

**Fixed:**
- Added `src/security/ssrf.ts` with comprehensive SSRF protection
- Blocks: localhost, 127.0.0.1, 10.x.x.x, 172.16-31.x.x, 192.168.x.x, 169.254.x.x, metadata endpoints
- Blocks dangerous schemes: file://, gopher://, ftp://
- Only HTTP and HTTPS allowed
- Private IP detection for IPv4 and IPv6

**Status:** ✅ Protected

## 2. Upload Handling

### What was checked
- Document check endpoint file upload handling
- File size limits
- Magic byte validation
- OCR processing

### Findings

**In place:**
- 10 MB file size limit (MAX_FILE_SIZE_BYTES)
- Magic byte checks for document types
- OCR via tesseract with timeout (30 seconds)
- PDF page conversion with pdftoppm fallback

**Status:** ✅ Protected

## 3. Auth and Token Rotation

### What was checked
- JWT access tokens
- Refresh tokens
- Token rotation on refresh
- Revocation capability

### Findings

**In place:**
- Argon2id password hashing (from M0 spec)
- Short-lived access tokens (JWT_ACCESS_TTL_SECONDS)
- Rotating refresh tokens (JWT_REFRESH_TTL_DAYS)
- Refresh tokens stored in sessions collection
- Revocation capability (revoked flag)

**Status:** ✅ Protected

## 4. Rate Limits

### What was checked
- Per-IP rate limits
- Per-user quotas (new in M4)
- Global budget guards for AI and threat providers (new in M4)

### Findings

**In place:**
- Fastify rate limit plugin configured
- Per-IP and per-user quotas by check type
- Global budget for AI provider (50 calls/minute)
- Global budget for threat provider (100 calls/minute)
- Kill switch for AI explanations (AI_KILL_SWITCH env var)

**Status:** ✅ Protected

## 5. Prompt Injection Surfaces

### What was checked
- AI explanation provider input
- Any LLM interactions

### Findings

**Protected:**
- Only redacted structured evidence sent to AI provider
- No raw user messages, documents, or secrets sent
- Output schema-validated before use
- Fallback to stub if validation fails
- Kill switch available
- Class never changes based on AI output (rule-based classification)

**Status:** ✅ Protected

## 6. Secret Handling

### What was checked
- Environment variable usage
- Log output
- Error messages

### Findings

**Protected:**
- Secrets only in environment variables (not in code)
- Logging middleware redacts sensitive keys (password, token, secret, apiKey, authorization, etc.)
- No user content in log lines
- Correlation IDs for request tracing (no user data)

**Status:** ✅ Protected

## 7. Additional Security Measures

### In place

- **Non-root user in Docker** — Dockerfile creates appuser, switches to non-root
- **Health and readiness endpoints** — /health and /ready endpoints added
- **Database indexes on boot** — setup-indexes.js script creates indexes
- **Structured logging** — Correlation IDs, timing, redacted data
- **Metrics endpoint** — /api/v1/metrics with counters (no user data)
- **Quota enforcement** — Per-user and per-IP quotas with 429 responses

## 8. Tests Run

- `npx tsc --noEmit` — 0 errors in api, contracts, risk-engine
- `npm test` (API) — 60/60 green
- `npm test` (risk-engine) — 12/12 green
- `flutter test` — 6/6 green
- Security tests — SSRF tests pass (9/9)

## 9. Issues Found and Fixed

| Issue | Status | Fix |
|-------|--------|-----|
| No SSRF protection | ✅ Fixed | Added `src/security/ssrf.ts` with comprehensive blocking |
| No per-user quotas | ✅ Fixed | Added quota middleware with per-user and per-IP limits |
| No global provider budget | ✅ Fixed | Added budget tracking for AI and threat providers |
| No AI kill switch | ✅ Fixed | Added AI_KILL_SWITCH env var |
| No structured logging | ✅ Fixed | Added logging middleware with correlation IDs |
| No metrics endpoint | ✅ Fixed | Added /api/v1/metrics endpoint |
| No health/readiness endpoints | ✅ Fixed | Added /health and /ready endpoints |
| No database index setup | ✅ Fixed | Added setup-indexes.js script |
| Dockerfile missing | ✅ Fixed | Created Dockerfile with non-root user and OCR deps |
| docker-compose missing | ✅ Fixed | Created docker-compose.yml |

## 10. Docker Security

### Dockerfile

- Uses node:20-slim base image
- Installs tesseract-ocr, poppler-utils, imagemagick for OCR
- Creates non-root user (appuser)
- Copies only built application (no source code)
- Health check configured
- Exposes port 3000

### docker-compose.yml

- MongoDB service with health check
- API service with all environment variables
- Depends on MongoDB healthy state
- Restart policy: unless-stopped

---

*This review covers the security measures added in M4. The findings are based on code review and the automated tests that pass.*
