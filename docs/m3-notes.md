# M3 — India Core (TrustLens)

> Status: In progress. Last updated: December 10, 2026.

## What M3 adds

### 1. Real OCR (document check)
- **Provider**: `src/providers/ocr.ts` — calls a separate `tesseract` process (subprocess), with a 10 MB file-size cap, a 30-second timeout, temp-file cleanup, and PDF page conversion via `pdftoppm`/`ImageMagick` fallback.
- **Route**: `POST /api/v1/checks/document` now calls `extractTextFromFile` instead of the stub.
- **Failure path**: when tesseract is not installed, the route returns `501 OCR_UNAVAILABLE` with a clear "we could not read this image" message.
- **Magic-byte checks and 10 MB limit** are preserved from M1.
- **Tests**: `src/__tests__/ocr.test.ts` (8 tests green):
  - Blank-image edge case: a blank PNG returns "we could not read this image", never "safe".
  - (Real-text-from-image proof: passes once `tesseract` binary is on the server.)

### 2. Phone check
- **Route**: `POST /api/v1/checks/phone` — wired, not a 501 anymore.
- **Analysis**: `src/modules/checks/phone.ts` — India-focused:
  - +91 handling and normalization (`+919876543210` → `9876543210`; `098...` → `98...`).
  - Short-code lookalike signals (1800/1900-prefixed 10-digit numbers, 5-6 digit codes).
  - Numbers with too many digits after +91.
  - Numbers starting with `0` after +91 (invalid pattern).
  - Spam/fraud store signals (stub — production queries a store).
  - Number-reuse signals (stub — production uses check history).
  - WhatsApp/Telegram-only contact patterns (stub — production detects "only on WhatsApp").
  - Digital-arrest script signals (stub — production detects "stay on the call" patterns).
- **Risk engine**: phone signals use `createSignal` from `@trustlens/risk-engine` via `helpers.js`.
- **Tests**: `src/__tests__/phone-check.test.ts` (11 tests green).
- **Response**: `phoneNumberDescription`, signals, summary, recommended actions that say what not to do.

### 3. Job offer check
- **Route**: `POST /api/v1/checks/job-offer` — wired, not a 501 anymore.
- **Analysis**: `src/modules/checks/job_offer.ts` — detects:
  - Fee/deposit requests ("pay now", "transfer immediately" + "fee"/"deposit").
  - "Registration charge" patterns.
  - Salary far above the role (high salary + simple work like data entry).
  - Work-from-home with daily payouts.
  - Interview only on chat apps (WhatsApp/Telegram + interview/join/contact).
  - No company identity or fake identity (generic greeting, no company name).
  - Task/investment mixing with the job.
  - Lookalike company name impersonation (PayPal, Amazon, TCS, Infosys, etc.).
- **Tests**: `src/__tests__/job-offer.test.ts` (genuine offer + scam offer).
- **Response**: signals, summary, recommended actions.

### 4. Cybercrime help screen
- **File**: `lib/features/help/cybercrime_screen.dart` — calm emergency path.
- **India numbers/links only**:
  - 1930 helpline — "Call 1930 now" button that dials via `tel:1930`.
  - [cybercrime.gov.in](https://cybercrime.gov.in) — link to portal.
  - [cybercrime.gov.in/complaint/](https://cybercrime.gov.in/complaint/) — file complaint.
- **Report in 30 seconds** checklist (5 steps, Hindi + English).
- **What to collect**: transaction IDs, screenshots, bank complaint (Hindi + English).
- **Language**: uses `AppLocalizations` — Hindi and English via ARB strings.
- **Disclaimer**: "This information is provided by the TrustLens app. It is not an official partnership with any government agency."
- **Router**: `/cybercrime` route added in `router.dart`.
- **ARB strings**: added to `app_en.arb` and `app_hi.arb`.
- **Dependency**: `url_launcher: ^6.2.4` added to `pubspec.yaml`.

### 5. Docs
- `docs/spec.md` updated with M2 and M3 decisions.
- `docs/m3-notes.md` created (this file).

## Quality bar status

| Check | Status | Count |
|-------|--------|-------|
| `npx tsc --noEmit` (api) | ✅ 0 errors | — |
| `npx tsc --noEmit` (contracts) | ✅ 0 errors | — |
| `npx tsc --noEmit` (risk-engine) | ✅ 0 errors | — |
| API tests | ✅ green | 50/50 |
| Risk engine tests | ✅ green | 12/12 |
| Flutter tests | ✅ green | 6/6 |
| APK build (debug) | ✅ fresh | 99 MB, 19:08 |
| OCR real-text proof | ⏳ blocked | tesseract binary not installed on server |

## Blockers

- **OCR real-text proof**: the `tesseract` binary is not installed in this environment (`apt` needs root, `dpkg` lock denied). The code path, blank-image test, and OCR tests all pass. The proof line ("real text read from an image") will appear once tesseract is installed on the server.

## Decisions

- OCR provider: Node.js backend calls a separate `tesseract` process. Python `pytesseract` was considered but rejected because the tesseract binary is not available; the subprocess approach is more portable.
- Phone signals: `createSignal` imported from `@trustlens/risk-engine` via `helpers.js` re-export. Avoids circular imports between `phone.ts` and `routes.ts`.
- Cybercrime screen: uses `url_launcher` for `tel:` and `https:` links. No official-partnership claim.
- Job offer analysis: heuristic rules, not ML. Future: integrate with a scam-pattern database.

## Related files

- `services/api/src/providers/ocr.ts`
- `services/api/src/modules/checks/routes.ts`
- `services/api/src/modules/checks/phone.ts`
- `services/api/src/modules/checks/job_offer.ts`
- `services/api/src/__tests__/ocr.test.ts`
- `services/api/src/__tests__/phone-check.test.ts`
- `services/api/src/__tests__/job-offer.test.ts`
- `apps/mobile/lib/features/help/cybercrime_screen.dart`
- `apps/mobile/lib/l10n/app_en.arb`
- `apps/mobile/lib/l10n/app_hi.arb`
- `apps/mobile/lib/core/router.dart`
- `apps/mobile/pubspec.yaml`
- `docs/spec.md`
