# TrustLens M2 Notes

## Android Share Intent

The app appears in the Android share sheet for plain text and links. When the user shares content to TrustLens:

### Cold start (app not running)
1. Android launches the app with the share intent.
2. `MainActivity` reads `Intent.EXTRA_TEXT` and passes it to Flutter via `MethodChannel("com.trustlens.app/share")` with method `getShareIntent`.
3. Flutter's `TrustLensApp._listenForShareIntents()` calls `invokeMethod("getShareIntent")` in `initState`.
4. The data is stored in `ShareIntentStore` and the app navigates to `/message` (if text) or `/link` (if URL).
5. The check screen reads `ShareIntentStore.data` in `initState` and fills in the content.

### Warm start (app already running)
1. Android receives the share intent and calls `onNewIntent`.
2. `MainActivity.notifyFlutterOfNewIntent()` invokes `onShareIntent` on the channel with the data.
3. Flutter's `setMethodCallHandler` receives it, stores it in `ShareIntentStore`, and navigates.

### Content type detection
- If the shared text parses as a URL with `http` or `https` scheme, it goes to Link Check.
- Otherwise, it goes to Message Check.

### Files changed
- `android/app/src/main/AndroidManifest.xml` — added `ACTION_SEND` intent filters for `text/plain`.
- `android/app/src/main/java/com/trustlens/app/MainActivity.java` — `MethodChannel` to pass intent data to Flutter; handles cold and warm starts.
- `lib/main.dart` — `ShareIntentStore` + `_listenForShareIntents` in `TrustLensApp`.
- `lib/core/share_intent_store.dart` — new file: in-memory store with navigation callback.
- `lib/features/message_check/message_check_screen.dart` — accepts `initialText`, checks store.
- `lib/features/link_check/link_check_screen.dart` — accepts `initialUrl`, checks store.

## M2 Features Completed

### 1. Android Share Intent
- App appears in Android share sheet for plain text and links.
- Cold start: reads intent via `MainActivity` → `MethodChannel` → Flutter `ShareIntentStore` → navigates to `/message` or `/link`.
- Warm start: `MainActivity.onNewIntent` sends `onShareIntent` via channel → Flutter stores and navigates.
- URL detection: if shared text is an http/https URL, goes to Link Check; otherwise Message Check.
- Screens fill in content from `ShareIntentStore` on open.

### 2. Results Screen Upgrades
- Plain-word headline per class: "This looks like a scam or fraud" (high_risk), "This could be a scam. Be careful." (suspicious), "We could not tell if this is safe." (uncertain), "We did not find a known warning." (no_known_warning_found).
- Confidence chip with plain words: "We are fairly sure about this" (high), "We have some doubts" (medium), "We are not sure" (low).
- "Why we say this" section: each signal shows type label, severity chip, explanation, and source.
- "What to do now" section: recommended actions as cards.
- "What we could not check" section: limitations.
- "Did we get this wrong?" feedback button: 5-star rating dialog, stores rating locally.
- Debug flag `debugUseSampleData` keeps sample data for screenshot previews only.

### 3. Privacy Controls (Backend)
- `DELETE /checks` — delete all history for the authenticated user (owner-only).
- `DELETE /checks/:id` — delete one history item (owner-only).
- `GET /checks` — list with pagination (owner-only).
- `GET /checks/:id` — get one check (owner-only).
- `POST /checks/export` — export all user data as JSON (owner-only).
- `DELETE /auth/me` — delete account and all associated data (owner-only).
- Tests: 3 privacy control tests in `src/__tests__/privacy-controls.test.ts`.

### 4. Localization (English + Hindi)
- `lib/l10n/app_en.arb` — English strings.
- `lib/l10n/app_hi.arb` — Hindi strings (simple, natural wording).
- `lib/l10n/localizations.dart` — `AppLocalizations` + `AppLocalizationDelegate`.
- `main.dart` — adds `localizationsDelegates`, `supportedLocales`, defaults to `en`.
- `SettingsScreen` — language switch with Hindi/English options.
- English is the default; Hindi available via Settings.

### 5. QR Check (Backend + Flutter)
- `POST /api/v1/checks/qr` — classifies QR content (payment links, payment requests, plain text/URL).
- QR signals in risk engine: `qr_payment_intent`, `suspicious_contact`.
- Flutter `QRCheckScreen`: camera scan via `mobile_scanner`, gallery pick via `image_picker`, decodes on device, sends only decoded content to backend.
- Results screen shows what the QR asks to pay and to whom, or says it is a plain link/text.

### 6. Document Check (Backend)
- `POST /api/v1/checks/document` — accepts base64 file up to 10 MB, type + magic-byte validation, no execution.
- PDF text extraction via `_extractTextFromPdf` (minimal stream parser).
- OCR placeholder (`_stubOcrImage`) for images — returns empty; real OCR provider needed.
- Runs existing message rules over extracted text.
- Document-specific signals: `document_inconsistency` (Aadhaar/PAN patterns, pressure wording, brand mismatch, photo of form).
- Returns `documentFieldsRead` in response.
- Tests: 6 document check tests in `src/__tests__/document-check.test.ts`.

### 7. Flutter Tests
- 6 widget tests in `test/features/message_check/api_client_test.dart`.

### Files Changed (M2)
- `android/app/src/main/AndroidManifest.xml` — share intent filters.
- `android/app/src/main/java/com/trustlens/app/MainActivity.java` — share intent platform channel.
- `lib/main.dart` — share intent handling + localizations.
- `lib/core/share_intent_store.dart` — new file.
- `lib/core/localizations.dart` — localization delegate.
- `lib/l10n/app_en.arb` — English strings.
- `lib/l10n/app_hi.arb` — Hindi strings.
- `lib/features/message_check/results_screen.dart` — full rewrite with upgrades.
- `lib/features/settings/settings_screen.dart` — language switch.
- `lib/features/qr_check/qr_check_screen.dart` — camera + gallery QR check.
- `lib/features/document_check/document_check_screen.dart` — file picker document check.
- `lib/features/link_check/link_check_screen.dart` — accepts initialUrl, fill from share intent.
- `lib/features/message_check/message_check_screen.dart` — accepts initialText, fill from share intent.
- `packages/contracts/src/checks.ts` — QR + document request schemas.
- `services/api/src/modules/checks/routes.ts` — QR + document routes, delete all history, delete account.
- `services/api/src/modules/auth/routes.ts` — delete account route.
- `services/api/src/__tests__/document-check.test.ts` — new file.
- `services/api/src/__tests__/privacy-controls.test.ts` — new file.
- `pubspec.yaml` — added `flutter_localizations` dependency.

### What is still stubbed in M2 (not completed)
- Phone check, job-offer check, family sharing, subscriptions, cybercrime screen: still return 501.
- Real OCR provider for document check images.
- Full language restart after switching in Settings (currently shows confirmation dialog).

### Quality Bar
- TypeScript: 0 errors across services/api, packages/contracts, packages/risk-engine.
- API tests: 31/31 green.
- Risk engine tests: 12/12 green.
- Flutter tests: 6/6 green.
- Flutter APK builds successfully.
