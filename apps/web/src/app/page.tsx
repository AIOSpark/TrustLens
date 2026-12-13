import Link from "next/link";

export default function HomePage() {
  return (
    <main className="container">
      <section className="card landing-card">
        <div className="landing-badge">AIOSpark</div>
        <h1 className="landing-title">TrustLens</h1>
        <p className="landing-tagline">Check before you trust.</p>

        <p className="landing-intro" style={{ marginTop: "18px" }}>
          Check a message, link, phone number or QR code on this page.
          TrustLens looks for common scam patterns and explains what it found in plain language.
          Document and job-offer checks are in the mobile app.
        </p>

        <div className="landing-checks" style={{ marginTop: "22px" }}>
          <div className="landing-check-grid">
            <CheckItem
              icon="💬"
              title="Message check"
              text="Urgency, credential requests, impersonation, and suspicious payment instructions in a message."
              href="/check/message"
            />
            <CheckItem
              icon="🔗"
              title="Link check"
              text="Domains, short links, lookalike domains, and redirect chains before you tap them."
              href="/check/url"
            />
            <CheckItem
              icon="📱"
              title="Phone check"
              text="An India-focused phone number check for reports and unusual request patterns."
              href="/check/phone"
            />
            <CheckItem
              icon="📷"
              title="QR check"
              text="Check the text inside a QR code before you open it."
              href="/check/qr"
            />
            <CheckItem
              icon="📄"
              title="Document check"
              text="Scan a photo or PDF for suspicious payment requests, personal-data requests, and inconsistency."
            />
            <CheckItem
              icon="💼"
              title="Job offer check"
              text="Look for registration fees, fake domains, and suspicious application links."
            />
          </div>
        </div>

        <div className="landing-section" style={{ marginTop: "22px" }}>
          <h2 style={{ fontSize: "18px", fontWeight: 600, marginBottom: "10px" }}>Six languages</h2>
          <p className="text-secondary" style={{ fontSize: "15px" }}>
            English, Hindi, Marathi, Tamil, Telugu, Bengali. Choose your language in the app.
          </p>
        </div>

        <div className="landing-section" style={{ marginTop: "18px" }}>
          <h2 style={{ fontSize: "18px", fontWeight: 600, marginBottom: "10px" }}>Family sharing</h2>
          <p className="text-secondary" style={{ fontSize: "15px" }}>
            Create a family circle and invite people you trust with a short code or link.
            When a member runs a high-risk check, others see a short alert: who checked, what type, when, and a plain reason.
            Full message text, files, and links are not shared by default. Full content is shared only when the person who ran the check chooses to.
          </p>
        </div>

        <div className="landing-cta" style={{ marginTop: "24px", display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
          <Link href={process.env.NEXT_PUBLIC_PLAY_STORE_URL ?? "https://play.google.com/store/apps/details?id=in.aiospark.trustlens"} className="btn btn-primary btn-lg">
            Get it on Google Play
          </Link>
          <Link href="/privacy" className="btn btn-secondary">Privacy policy</Link>
        </div>

        <div
          style={{
            marginTop: "20px",
            padding: "12px 14px",
            background: "var(--tl-elevated)",
            border: "1px solid var(--tl-border)",
            borderRadius: "12px",
            color: "var(--tl-warning)",
            fontSize: "14px",
          }}
        >
          TrustLens is a warning tool, not proof of safety. A result is a signal, not a guarantee. Stay careful, even when a result looks clear.
        </div>
      </section>

      <section style={{ marginTop: "24px" }}>
        <div className="card">
          <h2 style={{ fontSize: "18px", fontWeight: 600, marginBottom: "12px" }}>What TrustLens does not claim</h2>
          <ul style={{ fontSize: "15px", paddingLeft: "20px", color: "var(--tl-secondary)" }}>
            <li>It does not say a message is genuine.</li>
            <li>It does not verify a bank, company, or government identity.</li>
            <li>It never shows a "100% safe" result.</li>
            <li>It is a decision-support product, not a guarantee.</li>
          </ul>
        </div>
      </section>

      <footer className="landing-footer">
        <div>Built by AIOSpark.</div>
        <div style={{ marginTop: "6px" }}>
          <Link href="/privacy" style={{ marginRight: "14px" }}>Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </footer>
    </main>
  );
}

function CheckItem({
  icon,
  title,
  text,
  href,
}: {
  icon: string;
  title: string;
  text: string;
  href?: string;
}) {
  const body = (
    <div className="card check-item" style={{ textAlign: "left" }}>
      <div style={{ fontSize: "22px", marginBottom: "6px" }}>{icon}</div>
      <div style={{ fontWeight: 600, marginBottom: "4px", fontSize: "15px" }}>{title}</div>
      <div className="text-secondary" style={{ fontSize: "14px", lineHeight: 1.45 }}>{text}</div>
    </div>
  );

  if (!href) return body;

  return (
    <Link href={href} style={{ textDecoration: "none", color: "inherit", display: "block" }}>
      {body}
    </Link>
  );
}
