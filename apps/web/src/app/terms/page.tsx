import { termsOfService } from "../../lib/legal";
import { SUPPORT_EMAIL, DOCUMENT_DATE } from "../../config";

export default function TermsPage() {
  return (
    <main className="container legal-container">
      <div className="legal-header card">
        <div className="legal-brand">AIOSpark</div>
        <h1 style={{ fontSize: "24px", fontWeight: 700, marginTop: "8px" }}>{termsOfService.title}</h1>
        <p className="text-secondary" style={{ fontSize: "14px", marginTop: "4px" }}>
          Effective date: {DOCUMENT_DATE}
        </p>
        <p className="text-secondary" style={{ fontSize: "14px" }}>
          Contact: {SUPPORT_EMAIL}
        </p>
      </div>

      <div className="legal-body">
        {termsOfService.body.map((section, i) => (
          <TermsSection key={i} section={section} />
        ))}
      </div>

      <div className="card" style={{ marginTop: "18px", background: "var(--tl-elevated)" }}>
        <p style={{ fontSize: "14px", color: "var(--tl-secondary)" }}>
          TrustLens is built by AIOSpark. This page was last updated on {DOCUMENT_DATE}.
          Questions? Email {SUPPORT_EMAIL}.
        </p>
      </div>
    </main>
  );
}

type TermsSectionProp = {
  heading: string;
  items: string[];
  prohibited?: string[];
  note?: string;
};

function TermsSection({ section }: { section: TermsSectionProp }) {
  return (
    <div style={{ marginBottom: "18px" }}>
      <h2 style={{ fontSize: "17px", fontWeight: 600, marginBottom: "8px", color: "var(--tl-accent)" }}>
        {section.heading}
      </h2>

      {section.note && (
        <p style={{ fontSize: "14px", color: "var(--tl-warning)", marginBottom: "8px" }}>{section.note}</p>
      )}

      {section.prohibited ? (
        <>
          <p style={{ fontSize: "14px", marginBottom: "6px" }}>{section.items[0]}</p>
          <ul style={{ fontSize: "14px", paddingLeft: "18px", color: "var(--tl-danger)" }}>
            {section.prohibited.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
          {section.note && section.note !== section.items[0] && (
            <p style={{ fontSize: "14px", color: "var(--tl-secondary)", marginTop: "6px" }}>{section.note}</p>
          )}
        </>
      ) : (
        <ul style={{ fontSize: "14px", paddingLeft: "18px", color: "var(--tl-secondary)" }}>
          {section.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
