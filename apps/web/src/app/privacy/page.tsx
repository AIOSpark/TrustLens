import { privacyPolicy } from "../../lib/legal";
import { PRIVACY_EMAIL, DOCUMENT_DATE } from "../../config";

export default function PrivacyPage() {
  return (
    <main className="container legal-container">
      <div className="legal-header card">
        <div className="legal-brand">AIOSpark</div>
        <h1 style={{ fontSize: "24px", fontWeight: 700, marginTop: "8px" }}>{privacyPolicy.title}</h1>
        <p className="text-secondary" style={{ fontSize: "14px", marginTop: "4px" }}>
          Effective date: {DOCUMENT_DATE}
        </p>
        <p className="text-secondary" style={{ fontSize: "14px" }}>
          Contact: {PRIVACY_EMAIL}
        </p>
      </div>

      <div className="legal-body">
        {privacyPolicy.body.map((section, i) => (
          <PrivacySection key={i} section={section} />
        ))}
      </div>

      <div className="card" style={{ marginTop: "18px", background: "var(--tl-elevated)" }}>
        <p style={{ fontSize: "14px", color: "var(--tl-secondary)" }}>
          TrustLens is built by AIOSpark. This page was last updated on {DOCUMENT_DATE}.
          Questions? Email {PRIVACY_EMAIL}.
        </p>
      </div>
    </main>
  );
}

type PrivacySubSection = { title: string; items: string[]; note?: string };
type PrivacySectionProp = {
  heading: string;
  sections?: PrivacySubSection[];
  subSections?: Array<{ title: string; items: string[]; note?: string }>;
  prohibited?: string[];
  items?: string[];
  note?: string;
};

function PrivacySection({ section }: { section: PrivacySectionProp }) {
  return (
    <div style={{ marginBottom: "18px" }}>
      <h2 style={{ fontSize: "17px", fontWeight: 600, marginBottom: "8px", color: "var(--tl-accent)" }}>
        {section.heading}
      </h2>

      {section.sections?.map((s, i) => (
        <div key={i} style={{ marginBottom: "12px" }}>
          <h3 style={{ fontSize: "15px", fontWeight: 600, marginBottom: "4px" }}>{s.title}</h3>
          <ul style={{ fontSize: "14px", paddingLeft: "18px", color: "var(--tl-secondary)" }}>
            {s.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
          {s.note && (
            <p style={{ fontSize: "14px", color: "var(--tl-warning)", marginTop: "6px" }}>{s.note}</p>
          )}
        </div>
      ))}

      {section.prohibited && section.items && (
        <>
          <ul style={{ fontSize: "14px", color: "var(--tl-secondary)", marginBottom: "6px" }}>
            {section.items.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
          <ul style={{ fontSize: "14px", paddingLeft: "18px", color: "var(--tl-danger)", marginBottom: "6px" }}>
            {section.prohibited.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
          {section.note && (
            <p style={{ fontSize: "14px", color: "var(--tl-secondary)", marginTop: "6px" }}>{section.note}</p>
          )}
        </>
      )}

      {!section.sections && section.items && (
        <>
          <ul style={{ fontSize: "14px", paddingLeft: "18px", color: "var(--tl-secondary)" }}>
            {section.items.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
          {section.note && (
            <p style={{ fontSize: "14px", color: "var(--tl-warning)", marginTop: "6px" }}>{section.note}</p>
          )}
        </>
      )}
    </div>
  );
}
