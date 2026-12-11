# TrustLens — Implementation-ready M0 + M1 specification

This document is the engineering source of truth for the first two milestones.

## 1. Scope

- **M0 — Product foundation:** monorepo, web and mobile apps, backend API, auth and security foundations, design system, deterministic risk engine, contracts, documents.
- **M1 — Core checking engine:** Message Check, URL Check, rules engine, threat provider abstraction, evidence-based classification, AI explanation adapter, basic history.
- **M2 — India mobile experience:** share intent, results screen, privacy controls, localization (Hindi + English), QR scan and document check screens, phone and job offer check stubs.
- **M3 — India core:** real OCR, phone check, job offer check, cybercrime help screen.
- **M4 — Production readiness:** deployment with OCR, real spam/reuse signals, threat intelligence provider, AI explanation provider, usage limits, monitoring, security pass, accuracy report.

M2, M3 and M4 decisions are recorded in `docs/m2-notes.md`, `docs/m3-notes.md` and `docs/m4-notes.md`.

## 2. Monorepo

```
trustlens/
├── apps/
│   ├── mobile/          Flutter Android app (lib/core, lib/features/...)
│   └── web/             Next.js 15 + TypeScript
├── services/
│   └── api/             Node 20 + TypeScript + Fastify
├── packages/
│   ├── contracts/       Zod schemas for API requests/responses
│   ├── risk-engine/     Deterministic risk engine, pure TS, no network
│   ├── shared-types/    Shared TS types
│   └── prompt-library/  AI prompt templates
├── docs/
├── scripts/
├── .env.example
└── package.json         workspace root, npm install at root
```

Install from the repo root: `npm install`. Each workspace can be built and tested from its folder as well.

## 3. Backend module boundaries

```
services/api/src/
├── config/              env parsing with Zod
├── middleware/          error handler, 404 handler, auth hook
├── modules/
│   ├── health/          GET /api/v1/health
│   ├── auth/            register, login, refresh, logout, me
│   └── checks/          six check routes (501 until M1), list, get, delete
├── providers/           mongodb, auth service, ai provider adapter (M1)
├── security/            secret redaction, JSON-safe parse
├── plugins/             rate limit, secure headers
└── server.ts            Fastify entrypoint
```

Rules:
- Modules own their routes. Cross-module logic goes through providers, not direct imports of route functions.
- The auth module does not import from the checks module.
- The risk engine is a separate package. The backend imports it in M1 when it wires checks.

## 4. API contracts

### Envelope

Every success response:

```json
{
  "success": true,
  "data": { ... }
}
```

Every error response:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message."
  }
}
```

### Status codes

| Code | When |
| --- | --- |
| 400 | Invalid input |
| 401 | Unauthenticated |
| 403 | Unauthorized |
| 404 | Resource not found |
| 413 | File too large |
| 429 | Rate limited |
| 500 | Unexpected error |
| 503 | External provider unavailable |
| 501 | Not implemented yet (M0 check routes) |

### Auth routes

- `POST /api/v1/auth/register` — body: `{ email, password, displayName?, preferredLanguage? }`
- `POST /api/v1/auth/login` — body: `{ email, password }`
- `POST /api/v1/auth/refresh` — body: `{ refreshToken }`
- `POST /api/v1/auth/logout` — body: `{ refreshToken? }`
- `GET /api/v1/auth/me` — returns current user

Auth responses use the schemas in `packages/contracts/src/auth.ts`.

### Check routes (M0: 501 until M1)

- `POST /api/v1/checks/message` — body: `{ text, language?, saveHistory? }`
- `POST /api/v1/checks/url` — body: `{ url, language?, saveHistory? }`
- `POST /api/v1/checks/phone` — body: `{ phoneNumber, countryCode?, language?, saveHistory? }`
- `POST /api/v1/checks/qr` — body: `{ payload, language?, saveHistory? }`
- `POST /api/v1/checks/document` — body: `{ text, fileName?, language?, saveHistory? }`
- `POST /api/v1/checks/job-offer` — body: `{ text, companyName?, language?, saveHistory? }`
- `GET /api/v1/checks` — list recent checks for the authenticated user
- `GET /api/v1/checks/:id` — one check
- `DELETE /api/v1/checks/:id` — delete one check

Check schemas are in `packages/contracts/src/checks.ts`.

### Health

- `GET /api/v1/health` — `{ status: "ok", timestamp }`

### Validation

Every route validates its body and querystring with Zod from `packages/contracts`. Invalid input returns `400 INVALID_INPUT`.

## 5. Auth design

- Passwords hashed with Argon2id. Minimum 8 characters.
- Access tokens are short-lived JWTs.
- Refresh tokens are JWTs stored in the `sessions` collection. They rotate on refresh and can be revoked.
- Login rate limits apply.
- Sessions live in MongoDB under `sessions` with `userId`, `refreshToken`, `createdAt`, `expiresAt`, `revoked`, `revokedAt`.
- `me` returns the current user summary. Backend queries always filter by ownership.

## 6. Risk engine design (M0 core)

See `packages/risk-engine/src/`.

### Types

`RiskSignal`:
- `type`, `severity` (low/medium/high), `source`, `sourceReference?`, `observedAt`, `explanation`

`RiskResult`:
- `classification`, `confidence`, `signals`, `limitations`, `recommendedActions`

### Result classes

- `high_risk`
- `suspicious`
- `uncertain`
- `no_known_warning_found`

No other classes. Never present "100% safe".

### Signal catalogue

- `known_malicious_url`
- `domain_impersonation`
- `credential_request`
- `payment_pressure`
- `recruitment_fee`
- `qr_payment_intent`
- `suspicious_contact`
- `document_inconsistency`
- `urgent_account_claim`
- `lookalike_domain`
- `shortened_url`
- `unexpected_payment_request`
- `suspicious_recruitment_link`
- `company_domain_mismatch`
- `generic_sender`

### Scoring rules

- Known malicious indicator: strong evidence.
- Multiple independent impersonation indicators: strong evidence.
- Credential or payment request combined with impersonation: strong evidence.
- Single urgency phrase: weak evidence.
- Unverified number: insufficient evidence.
- No threat-intelligence match: not evidence of safety.

### Configurable thresholds

`defaultConfig` in `packages/risk-engine/src/config.ts`:
- `highRiskMinCombinedScore: 4`
- `suspiciousMinCombinedScore: 2`
- `highRiskMaxStrongSignals: 1`
- `suspiciousMinMediumSignals: 2`

Weightings:
- `knownMalicious: 5`
- `impersonation: 3`
- `credentialRequestWithImpersonation: 4`
- `paymentPressureWithImpersonation: 4`
- `urgency: 1`
- `recruitmentFee: 2`
- `suspiciousContact: 2`
- `documentInconsistency: 2`

### Mandatory limitations

- When there are no signals, the result must say: "Available checks found no warning. This is not proof that the content is safe."
- Every result must include at least one limitation and at least one recommended action.

### Worked examples

1. **Fake bank message:** `urgent_account_claim` (high) + `credential_request` (high) → `high_risk`, medium confidence.
2. **Fake recruitment message:** `recruitment_fee` (high) + `company_domain_mismatch` (medium) → `suspicious`, medium confidence.
3. **Fake delivery message:** `shortened_url` (medium) + `payment_pressure` (medium) → `suspicious`, medium confidence.
4. **Malicious URL:** `known_malicious_url` (high, threat_intelligence) → `high_risk`, high confidence.
5. **Single weak urgency phrase:** `urgent_account_claim` (low) → `uncertain`, low confidence.
6. **Genuine message:** no signals → `no_known_warning_found`, low confidence.

## 7. Database design

### Collections

- `users`
- `sessions`
- `checks`
- `checkEvidence`
- `threatIndicators`
- `userReports`
- `families`
- `familyMembers`
- `notifications`
- `subscriptions`
- `aiUsage`
- `consentRecords`
- `auditLogs`
- `providerCache`

### Ownership rules

- Every user-owned record includes an ownership reference, for example `userId`.
- Backend queries filter by ownership. Frontend never trusts ownership.
- Store minimum personal information. Keep original messages and documents out of permanent history by default.
- Use TTL indexes for temporary records, but do not rely on TTL as the only deletion mechanism.

### users collection

```js
{
  _id: ObjectId,
  email: "user@example.com",          // unique, lowercase
  passwordHash: "argon2id-hash",      // present at creation, never returned
  phone: null,
  displayName: "Example User",
  preferredLanguage: "en",
  accountStatus: "active",
  subscription: { plan: "free", status: "active" },
  createdAt: Date,
  updatedAt: Date
}
```

Index: unique `email`.

### sessions collection

```js
{
  _id: ObjectId,
  userId: ObjectId,
  refreshToken: "jwt-string",
  createdAt: Date,
  expiresAt: Date,
  revoked: false,
  revokedAt: null,
  rotatedAt: null
}
```

Index: `refreshToken` (unique); `userId` + `revoked`.

### checks collection

```js
{
  _id: ObjectId,
  userId: ObjectId,
  type: "message",
  status: "completed",
  input: { contentHash: "sha256-value", contentStored: false },
  result: {
    classification: "suspicious",
    confidence: "medium",
    summary: "The message contains several warning signs.",
    signals: ["urgent_account_claim", "credential_request"]
  },
  language: "en",
  createdAt: Date,
  expiresAt: Date
}
```

Index: `userId` + `createdAt`.

### checkEvidence collection

```js
{
  _id: ObjectId,
  checkId: ObjectId,
  signalType: "known_malicious_url",
  severity: "high",
  source: "threat_intelligence",
  sourceReference: "indicator-reference",
  observedAt: Date,
  expiresAt: Date,
  details: { description: "A threat intelligence source returned a match." }
}
```

Index: `checkId`.

### threatIndicators collection

```js
{
  _id: ObjectId,
  source: "provider_identifier",
  sourceReference: "indicator-reference",
  indicator: "url|domain|phone|hash",
  value: "example value",
  classification: "malicious",
  confidence: "high",
  observedAt: Date,
  expiresAt: Date,
  metadata: {}
}
```

Index: `indicator` + `value`, `expiresAt`.

### userReports collection

```js
{
  _id: ObjectId,
  reporterId: ObjectId,
  target: "url|phone|message",
  value: "example value",
  reason: "string",
  status: "reviewing",
  createdAt: Date,
  reviewedAt: null
}
```

Index: `target` + `value`.

### families / familyMembers

```js
// families
{ _id: ObjectId, ownerId: ObjectId, name: "Family", createdAt: Date, status: "active" }

// familyMembers
{ _id: ObjectId, familyId: ObjectId, memberId: ObjectId, role: "owner|member", joinedAt: Date, status: "active" }
```

Index: `familyId` + `memberId`; `ownerId`.

### subscriptions

```js
{ _id: ObjectId, userId: ObjectId, plan: "personal", status: "active", currentPeriodEnd: Date, createdAt: Date }
```

Index: `userId`.

### notifications

```js
{ _id: ObjectId, userId: ObjectId, kind: "check|security|family", payload: {}, read: false, createdAt: Date }
```

Index: `userId` + `read` + `createdAt`.

### aiUsage

```js
{ _id: ObjectId, userId: ObjectId, provider: "openrouter", model: "model-name", operation: "explain", tokens: 123, cost: 0, createdAt: Date }
```

Index: `userId` + `createdAt`.

### consentRecords

```js
{ _id: ObjectId, userId: ObjectId, consentKind: "content_analysis|data_export|communication", granted: true, createdAt: Date, expiresAt: Date }
```

Index: `userId` + `consentKind`.

### auditLogs

```js
{ _id: ObjectId, actorId: ObjectId, action: "login|logout|delete_account|export_data", target: "user|session|check", metadata: {}, createdAt: Date }
```

Index: `actorId` + `createdAt`.

### providerCache

```js
{ _id: ObjectId, provider: "web_risk", key: "url-hash", value: {}, ttl: Date, createdAt: Date }
```

Index: `provider` + `key`, `ttl`.

## 8. Flutter screen spec (M0)

Screens:
- Splash / onboarding
- Login / registration
- Home
- Message check
- Results
- Link check
- QR scanner
- Document check
- Phone check
- Job offer check
- Results
- Check history
- Report issue
- Family (stub)
- Notifications (stub)
- Subscription (stub)
- Settings
- Help and emergency

### Home screen

- Large "Check something" action.
- Message, Link, QR, Document shortcuts; Phone and Job offer shortcuts shown too.
- Recent checks area (demo list until M1).
- Safety tip of the day.
- Emergency banner: call 1930, report at cybercrime.gov.in, contact bank through official channel, preserve evidence.

### Message check screen

- Paste box.
- "Save to my check history" toggle.
- Back + Check message buttons.
- Sample result until M1.

### Results screen

- Risk level banner with color from design tokens.
- Confidence.
- Summary.
- Evidence list: signal type, severity, explanation, source.
- Limitations list.
- Recommended actions list.
- Share result, report this.
- Never uses green "100% safe".

### Design tokens

Background `#080B12`, surface `#111722`, elevated `#192231`, accent `#FF2D2D`, text `#FFFFFF`, secondary `#AAB4C3`, success `#22C58B`, warning `#F5B942`, danger `#FF4545`, border `#283344`.

Red only for warnings and key actions. Large readable text. Simple language.

## 9. Web app spec (M0)

- Single page home with "Check something" action and six shortcuts.
- Message check page with textarea, save toggle, results.
- Design tokens as CSS variables.
- Footer "Powered by AIOSpark".
- Favicon uses lens + shield symbol.

## 10. Environment configuration

See `.env.example` at repo root and `services/api/.env.example`.

Required variables for the backend:
- `MONGODB_URI`
- `JWT_ACCESS_SECRET` (at least 32 chars)
- `JWT_REFRESH_SECRET` (at least 32 chars, different from access secret)
- `JWT_ACCESS_TTL_SECONDS`
- `JWT_REFRESH_TTL_DAYS`
- `API_PORT`
- `API_HOST`
- `NODE_ENV`
- `RATE_LIMIT_MAX`
- `RATE_LIMIT_WINDOW_MS`
- `BODY_SIZE_LIMIT`
- `MAX_FILE_SIZE_BYTES`
- `LOG_LEVEL`

Never commit real keys.

## 11. Test fixtures

Risk-engine fixtures in `packages/risk-engine/src/__tests__/fixtures.ts`:

- Genuine bank message (no signals → no known warning found)
- Fake bank message (urgent account claim + credential request → high risk)
- Genuine recruitment message (no signals)
- Fake recruitment message (recruitment fee + company domain mismatch → suspicious)
- Genuine delivery message (no signals)
- Fake delivery message (shortened URL + payment pressure → suspicious)
- Safe URL (no signals)
- Malicious URL (known malicious indicator → high risk, high confidence)
- Uncertain single urgency phrase (low urgency → uncertain)

Labels are illustrative for evaluation, not a validated model.

## 12. Security rules for M0/M1

- No AI model in the risk engine.
- AI only explains evidence.
- Four result classes only.
- Never show "100% safe".
- No raw message text, documents or secrets in logs.
- Per-IP rate limits and request size limits.
- Secure headers.
- Ownership checked in backend queries.
- No background reading of SMS or WhatsApp.
- No automatic message uploads.
- Private-by-default history.
- Argon2id passwords, rotating refresh tokens, login rate limits.
- No arbitrary URL fetch without validation; block localhost, private, link-local and internal destinations (enforced in M1 worker).
