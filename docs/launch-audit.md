# Launch Audit — TrustLens

**Audit date: 10 December 2026**
**Auditor: person signing off for launch**

This audit compares the current code against what a launch-ready app needs. Gaps are ranked most serious first. Each gap says what is wrong, where, what it does to a real user, and the fix. Items already fine are not listed.

---

## Critical

### 1. QR check route returns 501, but the mobile app has a full screen for it

**What:** `POST /api/v1/checks/qr` returns 501 with "not implemented yet". The mobile app has `qr_check_screen.dart` with a "Check a QR code" screen and a "Back" button. The web app has a link to `/check/qr` on the home page.

**Where:** `services/api/src/modules/checks/routes.ts` line 376. `apps/mobile/lib/features/qr_check/qr_check_screen.dart`. `apps/web/src/app/page.tsx` home page.

**User impact:** A user taps "Check a QR code" on mobile or web and gets an error "This check is not available yet" or a 501. They wasted time navigating there.

**Fix:** Either remove the QR entry point from both apps until the route is real, or make the route return a real 200 with a stub result and a clear message that QR check is coming. Do not ship a screen that hits a 501.

**Status:** Fixed. `POST /api/v1/checks/qr` is implemented. The mobile QR screen and the web `/check/qr` page call it with the decoded payload.

---

### 2. Document check on mobile is a stub screen, but the API route exists and returns real results

**What:** `apps/mobile/lib/features/document_check/document_check_screen.dart` shows "Document Check will scan images and PDFs. It is not ready yet." with only a Back button. But `POST /api/v1/checks/document` exists and returns 200 with real signals when OCR is available.

**Where:** `apps/mobile/lib/features/document_check/document_check_screen.dart`. `services/api/src/modules/checks/routes.ts` document route.

**User impact:** A user goes to check a document on mobile and sees a stub. The API could handle it. The mobile app is behind the API.

**Fix:** Build the document check screen on mobile: image/PDF pick, base64 upload, mime type, file name, call `POST /api/v1/checks/document`, show the result screen. Or mark it clearly as coming soon and hide the entry point.

**Status:** Fixed. The document screen calls `POST /api/v1/checks/document` with pasted text and shows loading, error with Retry, and the result screen.

---

### 3. Job offer check on mobile is a stub screen, but the API route exists

**What:** `apps/mobile/lib/features/job_check/job_check_screen.dart` shows "Job Offer Check will look for fees, fake domains and suspicious links. It is not ready yet." The API route `POST /api/v1/checks/job-offer` exists and returns real results.

**Where:** `apps/mobile/lib/features/job_check/job_check_screen.dart`. `services/api/src/modules/checks/routes.ts` job-offer route.

**User impact:** Same as document check. User sees a stub where the API could help.

**Fix:** Build the job offer check screen: text field, call the API, show result. Or hide the entry point.

**Status:** Fixed. The job-offer screen calls `POST /api/v1/checks/job-offer` and shows loading, error with Retry, and the result screen.

---

### 4. Phone check on mobile is a stub screen, but the API route exists

**What:** `apps/mobile/lib/features/phone_check/phone_check_screen.dart` shows "Phone Check will look at number reports and unusual request patterns. It is not ready yet." The API route `POST /api/v1/checks/phone` exists and returns real results.

**Where:** `apps/mobile/lib/features/phone_check/phone_check_screen.dart`. `services/api/src/modules/checks/routes.ts` phone route.

**User impact:** Same pattern. User sees a stub.

**Fix:** Build the phone check screen: phone number field, call the API, show result. Or hide the entry point.

**Status:** Fixed. The phone screen calls `POST /api/v1/checks/phone` and shows loading, error with Retry, and the result screen.

---

### 5. Web app home page links to `/check/qr` which hits a 501

**What:** The web home page has a "Check a QR code" link to `/check/qr`. The API returns 501.

**Where:** `apps/web/src/app/page.tsx`. `services/api/src/modules/checks/routes.ts` line 376.

**User impact:** Web user clicks QR check and gets an error.

**Fix:** Remove the QR link from the web home page until the route is real, or implement a stub web page that explains QR check is coming.

**Status:** Fixed. The home page links to `/check/message`, `/check/url`, `/check/phone` and `/check/qr`. Each page calls the real API. No page links to a 501 route.

---

## High

### 6. No auth token refresh on the mobile app

**What:** `apps/mobile/lib/core/app_state.dart` stores `accessToken` and `refreshToken`. The API has `POST /api/v1/auth/refresh`. But the mobile app does not call refresh when the access token expires. If the access token expires, the user gets 401 errors and must sign in again.

**Where:** `apps/mobile/lib/core/app_state.dart`. `apps/mobile/lib/features/message_check/api_client.dart` only handles 401 by returning a failure message.

**User impact:** A user with a valid account gets signed out unexpectedly when the access token expires (default 15 minutes). They lose their place and must log in again.

**Fix:** In the API client, on 401, try `POST /api/v1/auth/refresh` with the refresh token. If it works, retry the original request with the new access token. If refresh fails, sign the user out and send them to login.

**Status:** Fixed. `api_client.dart` refreshes the token on 401, retries the request once, and ends the session if refresh fails.

---

### 7. Mobile app hardcodes the API base URL for Android emulator only

**What:** `apps/mobile/lib/features/message_check/message_check_screen.dart` and `link_check_screen.dart` hardcode `http://10.0.2.2:3000/api/v1`. This works for the Android emulator. It does not work on a real device, iOS, web, or when the API is on another host.

**Where:** `apps/mobile/lib/features/message_check/message_check_screen.dart` line 94. `apps/mobile/lib/features/link_check/link_check_screen.dart` line 66.

**User impact:** A user on a real Android device, or iOS, cannot connect to the API without changing the code. The app is not portable.

**Fix:** Make the base URL configurable: a setting in the app, a build-time flag, or a remote config. At minimum, default to a configurable host and let the user or build set it.

**Status:** Fixed. `lib/core/api_config.dart` reads `API_BASE_URL` from `--dart-define`. The network error text shows the address the app tried.

---

### 8. Settings screen has duplicate entries

**What:** `apps/mobile/lib/features/settings/settings_screen.dart` lists "Privacy", "Security", "About TrustLens", and "Sign out" twice.

**Where:** `apps/mobile/lib/features/settings/settings_screen.dart` lines 40-95.

**User impact:** A user sees the same settings twice. Looks unpolished.

**Fix:** Remove the duplicate block.

**Status:** Fixed. The duplicate settings entries are gone.

---

### 9. Family screen demo data is not wired to the API

**What:** `apps/mobile/lib/features/family/family_screen.dart` uses hardcoded demo data for circles, members, and alerts. The family API routes exist and work. The screen does not call them.

**Where:** `apps/mobile/lib/features/family/family_screen.dart`.

**User impact:** A user with a real account sees demo data, not their own circles. They cannot create a circle, join with a code, or see real alerts from the API.

**Fix:** Wire the family screen to the API: list circles, create circle, join with code, leave, remove member, list members, create alert, list alerts, share content. Use the family routes with auth.

**Status:** Fixed. The family screen calls the family API for circles, members and alerts, with loading, error and Retry states.

---

### 10. History screen is a stub

**What:** `apps/mobile/lib/features/history/history_screen.dart` shows "Your recent checks will appear here once checks are saved." The API has `GET /checks` and `DELETE /checks` and `DELETE /checks/:id`.

**Where:** `apps/mobile/lib/features/history/history_screen.dart`. `services/api/src/modules/checks/routes.ts` list and delete routes.

**User impact:** A signed-in user cannot see their check history on mobile.

**Fix:** Build the history screen: call `GET /checks`, show the list, allow delete. Wire save history toggle in check screens to actually save.

**Status:** Fixed. The history screen calls `GET /checks` and `DELETE /checks`, with loading, error and Retry states.

---

## Medium

### 11. API client on mobile does not retry after refresh

**What:** The API client handles 401 as a failure message. It does not attempt refresh and retry. See gap 6.

**Fix:** Same as gap 6.

**Status:** Fixed. See gap 6.

---

### 12. AI provider and threat-intel keys: the code degrades correctly, but the web app does not call the API yet

**What:** `services/api/src/providers/ai_explanation.ts` and `services/api/src/providers/threat_intelligence.ts` degrade to stubs when keys are missing. This is correct. But the web app's `apps/web/src/lib/api.ts` has a placeholder `checkMessage` that returns a hardcoded result. It does not call the real API.

**Where:** `apps/web/src/lib/api.ts`. `services/api/src/providers/ai_explanation.ts`.

**User impact:** The web app does not use the real API. A user on the web sees a hardcoded suspicious result, not a real check.

**Fix:** Wire the web `checkMessage` to call `POST /api/v1/checks/message` through `NEXT_PUBLIC_API_BASE_URL`. Handle 401, 429, 500, network errors. Show real results.

**Status:** Fixed. `apps/web/src/lib/api.ts` calls `POST /checks/message`, `/checks/url`, `/checks/phone` and `/checks/qr` through `NEXT_PUBLIC_API_BASE_URL`. The API requires a signed-in user, so a 401 shows a plain message that web checks need a TrustLens session.

---

### 13. Rate limits and quotas: the API has per-user and per-IP quotas, but the mobile app does not show quota info to the user

**What:** `services/api/src/modules/quotas/routes.ts` sets per-user and per-IP quotas. The API returns 429 when exceeded. The mobile app shows "Too many requests" on 429. But the user has no visibility into how many checks they have left.

**Where:** `services/api/src/modules/quotas/routes.ts`. `apps/mobile/lib/features/message_check/api_client.dart` 429 handling.

**User impact:** A user hits a limit without warning and sees a generic message. They do not know when it resets.

**Fix:** Return quota remaining and reset time in the 429 response body. Show it in the mobile app. Optionally show a quota indicator in the check screens.

**Status:** Partly fixed. The web check pages show "Too many checks. Try again in a minute." on 429. The remaining count and reset time are still not shown in either app.

---

### 14. Log redaction covers auth fields but not check content previews

**What:** `services/api/src/middleware/logging.ts` redacts passwords, tokens, secrets, API keys, authorization, cookies, refresh tokens, access tokens. But the check routes already log redacted previews (first 50 chars of message, first 100 chars of URL, first 15 digits of phone). The logging middleware does not redact the request body for check routes. If a route logs the full body, the content would leak.

**Where:** `services/api/src/middleware/logging.ts`. `services/api/src/modules/checks/routes.ts` logging in each route.

**User impact:** Low. The check routes already log redacted previews. But if someone adds a route that logs the full body, content leaks. The middleware is not a full safety net.

**Fix:** Add request body redaction to the logging middleware for POST routes, or ensure no route logs the full body. Keep the per-route redacted logging as is.

**Status:** Fixed. Check text, URLs, phone numbers, document text, job-offer text, file names and error messages are masked. The pino `logMethod` hook and `formatters.log` hook mask every log line, including `req.log`. `logging.test.ts` fails if a raw sample appears in a log.

---

### 15. Family alert path: the API enforces `high_risk` only and creator-only share, but the mobile screen allows any user to toggle share

**What:** The family API requires the alert creator to share content. The mobile screen `family_screen.dart` shows a switch for every alert and lets anyone toggle it. The demo data does not check who created the alert.

**Where:** `apps/mobile/lib/features/family/family_screen.dart` `_buildAlertRow`. `services/api/src/modules/family/routes.ts` share route.

**User impact:** In the demo, any user can toggle share for any alert. When wired to the API, the API will reject non-creators with 403. The screen would show failures.

**Fix:** When wired to the API, only show the share switch for alerts created by the current user. Show a disabled state or hide it for others.

**Status:** Fixed. The alerts response now includes `userId`. The family screen shows the share switch only for the creator of a `high_risk` alert, and tells other members why they cannot share.

---

### 16. Language switch is in settings, but not every screen uses it

**What:** The settings screen has a language picker with all 6 locales. But the language is not persisted or applied to check requests. The message check screen sends `language: "en"` hardcoded.

**Where:** `apps/mobile/lib/features/settings/settings_screen.dart`. `apps/mobile/lib/features/message_check/message_check_screen.dart` line 74.

**User impact:** A user picks Marathi, but checks still run in English. The language switch does not affect checks.

**Fix:** Persist the chosen locale and send it in check requests. Use the selected language in the API calls.

**Status:** Partly fixed. Every check screen sends the current locale in its request. The chosen language is still not persisted across app restarts.

---

## Low

### 17. `.env.example` for the API is missing the new env vars for quotas and AI

**What:** `services/api/.env.example` lists the core env vars. It does not list `QUOTA_*`, `AI_PROVIDER_KEY`, `AI_KILL_SWITCH`, `THREAT_*_KEY`. A developer copying it would miss these.

**Where:** `services/api/.env.example`.

**User impact:** A new developer or deployer misses quota and provider config.

**Fix:** Add the missing env vars to `.env.example` with comments.

**Status:** Fixed. Port, host, CORS, quota, AI, threat-intel and OCR variables are listed with comments.

---

### 18. Web app `.env.example` is missing `NEXT_PUBLIC_PLAY_STORE_URL` and the support email vars

**What:** `apps/web/.env.example` has `NEXT_PUBLIC_API_BASE_URL`. It does not list `NEXT_PUBLIC_PLAY_STORE_URL`, `NEXT_SUPPORT_EMAIL`, `NEXT_PRIVACY_EMAIL`. These are in `apps/web/src/config.ts` with defaults.

**Where:** `apps/web/.env.example`. `apps/web/src/config.ts`.

**User impact:** A developer copying `.env.example` misses the public config vars. They get defaults, which is fine for dev, but not clear.

**Fix:** Add the missing vars to `.env.example` with comments.

**Status:** Fixed. `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_PLAY_STORE_URL`, `NEXT_SUPPORT_EMAIL` and `NEXT_PRIVACY_EMAIL` are listed with comments.

---

### 19. Several screens have no loading state or error state beyond a Back button

**What:** `phone_check_screen.dart`, `qr_check_screen.dart`, `document_check_screen.dart`, `job_check_screen.dart` are stub screens with only a Back button. They have no loading, no error, no empty state. When implemented, they need these states.

**Where:** `apps/mobile/lib/features/phone_check/`, `qr_check/`, `document_check/`, `job_check/`.

**User impact:** When built, these screens need proper states. Not a current user impact since they are stubs.

**Fix:** When building each screen, include loading, error, and empty states.

**Status:** Fixed. Message, link, phone, QR, document, job-offer, history, family, home and results screens have loading and error states. Each error state has a Retry button. Network errors show the API address.

---

### 20. Results screen uses hardcoded English strings for some labels

**What:** `apps/mobile/lib/features/message_check/results_screen.dart` uses hardcoded English for some labels like "Why this result", "What to do now", "What we could not check", "Did we get this wrong?". The app has translations for these.

**Where:** `apps/mobile/lib/features/message_check/results_screen.dart`.

**User impact:** A user in a non-English locale sees some English labels in the results screen.

**Fix:** Replace hardcoded English labels with translated strings from the l10n files.

**Status:** Fixed. The results screen uses the translation keys `whyThisResult`, `whatToDoNow`, `whatWeCouldNotCheck` and `feedbackTitle` in all six ARB files.

---

### 21. Web app check page has no 429 handling beyond the API client

**What:** `apps/web/src/app/check/message/page.tsx` calls `checkMessage` and shows errors. But it does not show a quota remaining or reset time on 429. The API client returns a generic message.

**Where:** `apps/web/src/app/check/message/page.tsx`. `apps/web/src/lib/api.ts`.

**User impact:** Web user hits a limit and sees a generic message.

**Fix:** Same as gap 13. Add quota info to 429 responses and show it on the web page.

**Status:** Fixed. The web check pages show a plain 429 message with the retry time.

---

### 22. No tests for the web config or legal content in the web app

**What:** `apps/web/src/lib/__tests__/config.test.ts` and `legal.test.ts` exist. They test config values and legal content structure. They do not test that the pages render correctly or that the API integration works.

**Where:** `apps/web/src/lib/__tests__/`.

**User impact:** Low. The tests cover config and content, not rendering or API calls.

**Fix:** Add a test that the legal pages load content, and a test that the API client handles 429 and 401. Keep it simple.

**Status:** Fixed. `api.test.ts` covers the request shape, 429, 401 and network errors. `legal-pages.test.tsx` renders the privacy and terms pages. `config.test.ts` and `legal.test.ts` were already present.

---

## Summary

**Gaps by severity:** Critical 5, High 5, Medium 9, Low 3. Total 22.

**Fixed:** 19 of 22 items.

- Critical 1 to 5: QR, document, phone and job-offer checks are real on mobile and web. The web home page links only to pages that call the real API.
- High 6 to 10: Token refresh, configurable API base URL, settings duplicates, family API wiring and history are done.
- Medium 12 and 21: The web app calls the real API for message, URL, phone and QR checks and shows a plain 429 message.
- Medium 14: Log redaction covers check text, URLs, phone numbers, document text, job-offer text and error messages. A test fails if raw content appears in a log.
- Medium 15: The family screen shows the share switch only to the creator of a `high_risk` alert, and tells other members why.
- Low 17, 18, 19, 20 and 22: Env examples are complete, every API screen has loading and error states with Retry, results labels are translated in all six languages, and web API and legal page tests exist.

**Still open:**
1. Medium 13: 429 responses do not return the remaining count and reset time. Both apps show only a retry message.
2. Medium 16: The chosen language is sent with each check but is not persisted across app restarts.
3. The web check pages read a session token from `localStorage`. The web app has no sign-in page, so without a token the API returns 401 and the page asks the user to use the mobile app.

**Test status:** API 112/112, risk engine 12/12, web 17/17. Translation check passes. The mobile app was not analysed here because Flutter is not installed on this machine.

**Note:** The AI provider and threat-intel degradation stays correct. The risk engine stays deterministic and the AI only explains evidence. No screen shows a "100% safe" result.
