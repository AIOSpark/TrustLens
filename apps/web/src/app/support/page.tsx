import { SUPPORT_EMAIL } from "../../config";

export default function SupportPage() {
  return (
    <main className="container">
      <div className="card support-card">
        <h1 style={{ fontSize: "24px", fontWeight: 700 }}>Support</h1>
        <p className="text-secondary" style={{ fontSize: "15px", marginTop: "6px" }}>
          Get help with TrustLens.
        </p>

        <div style={{ marginTop: "18px", padding: "14px", background: "var(--tl-elevated)", borderRadius: "12px" }}>
          <div style={{ fontSize: "14px", fontWeight: 600, marginBottom: "4px" }}>Contact email</div>
          <div style={{ fontSize: "15px" }}>{SUPPORT_EMAIL}</div>
          <div style={{ fontSize: "13px", color: "var(--tl-secondary)", marginTop: "4px" }}>
            We reply as soon as we can.
          </div>
        </div>

        <div style={{ marginTop: "18px" }}>
          <h2 style={{ fontSize: "18px", fontWeight: 600, marginBottom: "10px" }}>Common questions</h2>

          <FAQItem
            question="I disagree with a result. What can I do?"
            answer="TrustLens shows a warning signal, not proof. A result is one input, not a guarantee. If you think the result is wrong, you can rate it from the results screen. The app stores that rating on your device only. We do not receive feedback from the app at this time."
          />

          <FAQItem
            question="My family invite code does not work."
            answer="Check that you entered the full six-character code. The code expires if the circle owner generates a new one. Ask the circle owner to share the code again. If you already joined a different circle, you may need to leave it first."
          />

          <FAQItem
            question="I want my data deleted."
            answer="In the app, you can delete a single check or all of your check history. You can also request account deletion, which removes your account and your check history. After deletion, your email can be used to create a new account."
          />

          <FAQItem
            question="How does the check work?"
            answer="You paste or upload the content you want to check. TrustLens runs rules and signals over that content, then an AI explanation step produces a warning signal and a plain-language summary. We store the result, not the full message text, files, or full URLs. Only the minimum needed is sent to the AI and threat-intelligence providers that run the check."
          />

          <FAQItem
            question="I already lost money. What should I do?"
            answer="Contact 1930, the National Cyber Crime Helpline. Report the complaint at cybercrime.gov.in. Call your bank through its official channel, not any number in the suspicious message. Preserve your transaction details and screenshots."
          />
        </div>

        <div style={{ marginTop: "18px", padding: "14px", background: "var(--tl-elevated)", borderRadius: "12px", border: "1px solid var(--tl-border)" }}>
          <div style={{ fontSize: "14px", fontWeight: 600, marginBottom: "6px" }}>Cybercrime help</div>
          <div style={{ fontSize: "14px", color: "var(--tl-secondary)" }}>
            If you think you have been scammed, defrauded, or harassed online:
          </div>
          <div style={{ marginTop: "10px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <a href="https://cybercrime.gov.in" className="btn btn-secondary" style={{ fontSize: "14px", padding: "8px 14px" }}>
              cybercrime.gov.in
            </a>
            <a href="tel:1930" className="btn btn-secondary" style={{ fontSize: "14px", padding: "8px 14px" }}>
              Call 1930
            </a>
          </div>
        </div>
      </div>

      <footer style={{ marginTop: "20px", fontSize: "13px", color: "var(--tl-secondary)" }}>
        TrustLens is built by AIOSpark. This page was last updated on 10 December 2026.
      </footer>
    </main>
  );
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
  return (
    <div className="card" style={{ marginBottom: "10px" }}>
      <div style={{ fontWeight: 600, fontSize: "15px", marginBottom: "4px" }}>{question}</div>
      <div className="text-secondary" style={{ fontSize: "14px", lineHeight: 1.5 }}>{answer}</div>
    </div>
  );
}
