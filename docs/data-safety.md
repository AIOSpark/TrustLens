# Play Data Safety Form — TrustLens

This file answers Google Play's Data Safety form, item by item. Every answer is based on what the app and API actually do, as of the code in this repo.

---

## 1. Data collected

### Account information
- **Collected:** Yes
- **Type:** Email, password (stored as a hashed value), display name, preferred language, account status, subscription state, creation time
- **Purpose:** Create and sign in to an account, remember your language choice, manage access
- **Shared:** No, not with external parties. Only stored for your account.

### Check history and check results
- **Collected:** Yes
- **Type:** Check type (message, link, phone, QR, document, job offer), classification, confidence, signals, summary, limitations, recommended actions, language, creation time, expiry time
- **Purpose:** Show your past checks, allow you to review them, let you delete them
- **Shared:** No, not with external parties. Stored for your account only.
- **Retention:** Up to 90 days per check, then removed

### Feedback
- **Collected:** No, not from the server
- **Type:** The app lets you rate a result as wrong or right, but this rating is stored on your device only. We do not receive feedback from the app at this time.
- **Purpose:** Not applicable. We do not collect feedback server-side.
- **Shared:** Not applicable.

### Device and use data
- **Collected:** Yes
- **Type:** App name and version, operating system and device type, time of use, basic usage counts, error events
- **Purpose:** Run the app, fix bugs, spot abuse, improve reliability
- **Shared:** No, not with external parties.

### Content you check
- **Collected:** Partial, redacted only
- **Type:** A short, redacted preview of a message (first 50 characters plus ellipsis), a short redacted preview of a URL (first 100 characters plus ellipsis), a short redacted preview of a phone number (first 15 digits plus ellipsis)
- **Purpose:** Debugging, security, and abuse prevention in logs only
- **Shared:** No, not with external parties except as a minimum indicator to the AI or threat intelligence provider needed to run the check.

---

## 2. Data not collected

The following are **not** collected as raw content:
- Full message text you paste
- Full URL or redirect targets
- The image or PDF file you upload for a document check
- Full phone numbers
- Precise location
- Contacts, call log, SMS, gallery, microphone, or camera outside a check
- Advertising identifiers for ad tracking
- Data from other apps

---

## 3. Data shared with third parties

### AI explanation service
- **Shared:** Yes, minimum needed only
- **What is shared:** The signals detected, the check type, and a short summary needed to explain the result. For document checks, the extracted text is processed to run the rules, but the file itself is not stored by the app or API as raw content.
- **Purpose:** Explain a check result in plain language

### Threat intelligence providers
- **Shared:** Yes, minimum needed only
- **What is shared:** Only the indicator needed to check a threat: a domain, a phone number pattern, or a short text signal
- **Purpose:** Check whether an indicator is known to be risky

We do not share your account email, check history, or feedback with these providers except as needed to process a specific check.

---

## 4. Data encrypted in transit

- **Yes**
- Data is sent over HTTPS between the app and the API.
- Data is sent over HTTPS between the API and the AI and threat intelligence providers.
- Password is stored as a hashed value, not plain text.

---

## 5. Data you can delete

- **Yes**
- You can delete a single check from your history.
- You can delete all of your check history.
- You can delete your account, which also deletes your account record and check history.
- You can request a copy of your check history in JSON.

The app and API both support deletion of checks and the account.

---

## 6. Data deletion and retention summary

- Check history is kept for up to 90 days and then removed.
- Account data is kept while the account is active and removed when the account is deleted.
- Feedback is kept in aggregate to improve the app.
- Logs with redacted previews are kept only as long as needed for debugging and security.

---

## 7. Why the data is collected

- To run the check you asked for
- To show your check history
- To remember your language choice
- To improve the app from usage patterns and bug reports
- To keep the service safe and stop abuse
- To send you required account notices

---

## 8. Summary for the form

| Question | Answer |
|---|---|
| Does the app collect or share any data? | Yes |
| What data is collected? | Account info, check history and results, device and use data, and short redacted previews of checked content. Feedback is stored on the device only; we do not collect it server-side. |
| Is data shared with third parties? | Yes, minimum needed with the AI explanation service and threat intelligence providers to run a check |
| Is data encrypted in transit? | Yes, over HTTPS |
| Can users delete data? | Yes, checks, history, and account can be deleted; data can be exported |
| Why is data collected? | To run checks, show history, remember language, improve the app, keep the service safe |

---

*This answer matches the code in this repo. If the app changes, update this file and the Privacy Policy together.*
