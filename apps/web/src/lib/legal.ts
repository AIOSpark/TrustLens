// Legal content for the TrustLens web app.
// Kept in sync with docs/privacy-policy.md and docs/terms-of-service.md.

export const privacyPolicy = {
  title: "TrustLens Privacy Policy",
  date: "10 December 2026",
  contact: "privacy@aiospark.in",
  body: [
    {
      heading: "What we collect",
      sections: [
        {
          title: "Account details",
          items: [
            "Email address",
            "Password (stored only as a hashed value, never as plain text)",
            "Display name you choose",
            "Preferred language",
            "Account status and subscription state",
            "When you created the account",
          ],
          note: "We do not ask for your name, phone number, address, Aadhaar, PAN, or other government identity details to make an account. You can use TrustLens with just an email and password.",
        },
        {
          title: "Checks and check results",
          items: [
            "The type of check you run: message, link, phone, QR code, document, or job offer",
            "The result: the classification, confidence, signals, summary, and recommended actions",
            "The language you chose for the check",
            "When the check was created and when it is set to expire",
            "Your check history, so you can see past checks",
          ],
        },
        {
          title: "What we do not store from a check",
          items: [
            "The full text of a message you paste",
            "The full URL or the pages it redirects to",
            "The image or PDF file you upload",
            "The full phone number",
          ],
          note: "We keep a short, redacted preview in our logs only, so we can fix problems and spot abuse. For example, a message may be cut to the first 50 characters with an ellipsis. A URL may be cut to the first 100 characters. A phone number may be cut to the first 15 digits. We do not log the full content.",
        },
        {
          title: "Device and use data",
          items: [
            "App name and version (for example, TrustLens/1.0)",
            "The operating system and device type that the app reports",
            "The time a check was run and basic usage counts",
            "Error events, so we can fix crashes",
          ],
        },
        {
          title: "Feedback in the app",
          items: [
            "The app gives you a way to rate a result as wrong or right. This rating is stored on your device only, not sent to our servers.",
            "We do not collect feedback from the app at this time.",
          ],
        },
      ],
      note: "We do not collect your precise location, contacts, call log, SMS, photos outside a check, or browsing history outside a check.",
    },
    {
      heading: "How we use the data",
      items: [
        "Run the check you asked for",
        "Show you your check history",
        "Improve the signals, explanations, and app",
        "Keep the service safe and stop abuse",
        "Send you required account notices",
      ],
      note: "We do not use your check text, files, or URLs to build a profile about you for advertising or sale.",
    },
    {
      heading: "What we do not collect",
      items: [
        "Full message text",
        "Full link and redirect targets",
        "The image or PDF you upload for a document check",
        "Full phone numbers",
        "Location, contacts, call log, SMS, gallery, microphone, or camera outside a check",
        "Advertising identifiers for ad tracking",
        "Data from other apps",
      ],
    },
    {
      heading: "How long we keep data",
      items: [
        "Check history is kept for up to 90 days. Each stored check has an expiry date. After that date, old checks are removed.",
        "Account details are kept while your account is active. If you delete your account, we remove your account record and your check history.",
        "Logs with redacted previews are kept only as long as needed for debugging and security, and they are not linked to you by name.",
      ],
    },
    {
      heading: "Raw message text and files are not logged",
      items: [
        "We send only what is needed to the AI explanation service and threat intelligence providers",
        "We keep only the result: classification, confidence, signals, summary, limitations, and recommended actions",
        "We do not store the raw text you pasted, the file you uploaded, or the full URL",
      ],
      note: "This is a design choice, not an option. The app and API are built so that raw content leaves the app only as needed to get a result, and the result is what is stored.",
    },
    {
      heading: "Who we share data with",
      subSections: [
        {
          title: "AI explanation service",
          items: [
            "Receives the minimum needed to explain a result: the signals detected, the check type, and a short summary",
            "Does not receive your full message text or uploaded files unless the check type requires a small piece of text to explain (for example, a document check needs the extracted text to run the rules, but the file itself is not stored by us)",
          ],
        },
        {
          title: "Threat intelligence providers",
          items: [
            "Receive only the indicator needed to check a threat: a domain, a phone number pattern, or a short text signal",
            "Do not receive your full message, file, or URL history",
          ],
        },
      ],
      note: "We do not sell your data. We do not share your data with advertisers. We do not share your data with other app developers.\n\nWithin AIOSpark, only the services that need the data can access it. Staff do not read your checks unless we must fix a technical problem or respond to a legal request.",
    },
    {
      heading: "How you control your data",
      sections: [
        {
          title: "Delete your check history",
          items: [
            "In the app, you can delete a single check or all of your check history",
            "On the server, you can call the delete history endpoint to remove all checks for your account",
          ],
        },
        {
          title: "Delete your account",
          items: [
            "In the app, you can request account deletion",
            "On the server, there is an endpoint to delete your account and all your checks",
            "After deletion, your email can be used to create a new account",
          ],
        },
        {
          title: "Export your data",
          items: [
            "You can request a copy of your check history in JSON",
            "Use this to keep your own records or to move to another service",
          ],
        },
        {
          title: "Language and region",
          items: [
            "You can choose your language in the app settings",
            "The app stores your choice and uses it for checks when you run them",
          ],
        },
      ],
    },
    {
      heading: "Children",
      items: [
        "TrustLens is not made for children. We do not collect data from children.",
        "If you are a parent or guardian and you believe a child used the app, contact us and we will help remove the data.",
      ],
    },
    {
      heading: "Grievance contact",
      items: [
        "If you have a question, complaint, or request about this policy or your data, contact us at privacy@aiospark.in",
        "We will reply within a reasonable time and try to fix the issue.",
      ],
    },
    {
      heading: "Digital Personal Data Protection Act, 2023 (India)",
      items: [
        "We collect personal data only for a lawful purpose: running the check you asked for and improving the app.",
        "We collect only the minimum needed.",
        "We give you notice of what we collect through this policy.",
        "You can ask us to correct, delete, or export your data.",
        "We take reasonable security steps to protect your data in transit and at rest.",
        "We do not retain data longer than needed.",
        "We do not share your data except with the service providers that must process a check, and only the minimum they need.",
      ],
      note: "AIOSpark is the Data Fiduciary for the personal data we collect through TrustLens. If you believe we handled your data in a way that is not allowed by this policy or by law, contact us at privacy@aiospark.in.",
    },
    {
      heading: "Changes to this policy",
      items: [
        "We may update this policy when the app changes or when the law changes.",
        "We will post the new date at the top.",
        "The app may show a notice when a major change is made.",
        "If you keep using the app after a change, you accept the new policy.",
      ],
    },
    {
      heading: "Your rights",
      items: [
        "Know what we collect",
        "Ask what data we hold about you",
        "Correct wrong data",
        "Delete your data and your account",
        "Export your data",
        "Withdraw consent where consent is the basis for processing",
        "Lodge a grievance with us and, if needed, with the Data Protection Board of India",
      ],
      note: "To exercise these rights, use the app or contact privacy@aiospark.in.",
    },
  ],
};

export const termsOfService = {
  title: "TrustLens Terms of Service",
  date: "10 December 2026",
  contact: "support@aiospark.in",
  body: [
    {
      heading: "What the Service is",
      items: [
        "TrustLens is a personal digital safety app. It helps you check messages, links, phone numbers, QR codes, documents, and job offers for signs of common scams and fraud patterns.",
        "The Service uses rules, signals, and an AI explanation step to produce a warning signal and a plain-language summary.",
      ],
      note: "The Service is provided as a help tool. It is not a guarantee of safety, not a legal opinion, and not a replacement for your own caution.",
    },
    {
      heading: "What the Service does not promise",
      items: [
        "A check result is a warning signal, not proof that something is safe or unsafe.",
        'A "no warning found" result means our checks did not find a known signal at that time. It does not mean something is definitely safe.',
        'A "high risk" result means the Service found warning signals that make the content look risky. It does not mean something is definitely a scam.',
        "The Service is not perfect. It can miss warning signs, and it can flag content that turns out to be safe.",
      ],
    },
    {
      heading: "No guarantee of accuracy",
      items: [
        "We try to make the Service accurate, but we do not promise that every result will be right.",
        "The Service uses patterns, rules, and signals. These can change over time. New scams can appear before we add checks for them.",
        "You are responsible for deciding what to trust, click, share, download, or pay.",
        "Use the Service as one input, not as the only input.",
      ],
    },
    {
      heading: "Acceptable use",
      items: [
        "You may use the Service to check content you have received or found.",
      ],
      prohibited: [
        "Store, share, or publish full message text, files, links, or phone numbers in a way that violates someone else's rights",
        "Use the Service to harass, threaten, scam, defraud, or harm others",
        "Try to bypass limits, quotas, or security controls",
        "Reverse-engineer, scrape, or misuse the API outside what the app and these Terms allow",
        "Use the Service to process sensitive personal data about other people without a lawful basis",
      ],
      note: "We may suspend or stop access if we believe these rules are broken.",
    },
    {
      heading: "Account rules",
      items: [
        "You need an account to use some features, such as saving check history and family sharing where those features are available.",
        "You are responsible for keeping your login details safe.",
        "You must give accurate account information.",
        "You may not share your account with others unless the Service allows it through the family sharing feature.",
        "We may close accounts that break these Terms or that we believe are being misused.",
      ],
    },
    {
      heading: "Family sharing",
      items: [
        "If family sharing is available, you can invite people you trust to see limited alerts about high-risk checks in your circle.",
        "By default, the Service does not share raw message text, files, or URLs with circle members.",
        "Full content is shared only when the person who ran the check chooses to share it for that specific alert.",
        "Circle members see a short alert: who ran the check, what type of check it was, when it was run, and a plain reason.",
        "They do not see the full content unless the creator chooses to share it.",
      ],
    },
    {
      heading: "Data handling",
      items: [
        "We store your account details and check history.",
        "We store check results, not full message text, files, or full URLs.",
        "We share a minimum of data with the AI and threat intelligence providers needed to run a check.",
        "You can delete your check history and your account.",
      ],
      note: "Read the Privacy Policy for the full details.",
    },
    {
      heading: "Liability",
      items: [
        "Losses from relying on a check result",
        "Losses from scams, fraud, or harm that the Service did not detect",
        "Losses from a missed warning, a false warning, or a delayed result",
        "Losses caused by your own actions after seeing a result",
      ],
      note: "The Service is provided on an \"as is\" and \"as available\" basis. We do not promise that the Service will always work, will always be accurate, or will meet your needs.\n\nThese limits do not remove liability for fraud, intentional harm, or liability that the law says we cannot remove.",
    },
    {
      heading: "Changes to these Terms",
      items: [
        "We may update these Terms when the Service changes or when the law changes.",
        "We will post the new date at the top.",
        "If a change is major, the app may show a notice.",
        "If you keep using the Service after a change, you accept the new Terms.",
      ],
    },
    {
      heading: "Governing law",
      items: [
        "These Terms are governed by the laws of India.",
        "Any dispute about these Terms will be handled under Indian law.",
        "If a dispute arises, the parties will first try to resolve it by contact and good faith discussion.",
      ],
      note: "Contact: support@aiospark.in",
    },
    {
      heading: "Questions",
      items: [
        "If you have a question about the Service, email support@aiospark.in.",
        "If you have a question about your data, see the Privacy Policy and the grievance contact there.",
      ],
    },
  ],
};
