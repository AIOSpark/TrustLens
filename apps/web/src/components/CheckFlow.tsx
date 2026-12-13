"use client";

import { useState } from "react";
import {
  checkMessage,
  checkPhone,
  checkQr,
  checkUrl,
  friendlyErrorMessage,
  type CheckResult,
} from "../lib/api";

export type CheckKind = "message" | "url" | "phone" | "qr";

const COPY: Record<
  CheckKind,
  {
    title: string;
    intro: string;
    placeholder: string;
    rows: number;
    inputType: "text" | "url" | "tel";
    submit: string;
  }
> = {
  message: {
    title: "Check a message",
    intro:
      "Paste the message you want to check — for example, a WhatsApp message, SMS or email that feels suspicious.",
    placeholder: "Paste your message here…",
    rows: 10,
    inputType: "text",
    submit: "Check message",
  },
  url: {
    title: "Check a link",
    intro:
      "Paste a link to look for suspicious domains, short links and other warning signs. Do not open the link first.",
    placeholder: "https://example.com/page",
    rows: 2,
    inputType: "url",
    submit: "Check link",
  },
  phone: {
    title: "Check a phone number",
    intro:
      "Enter the phone number you want to check. Include the country code if you know it.",
    placeholder: "+91 98765 43210",
    rows: 2,
    inputType: "tel",
    submit: "Check phone number",
  },
  qr: {
    title: "Check a QR code",
    intro:
      "Paste the text that the QR code contains — for example, a payment link, a UPI ID or a message.",
    placeholder: "Paste the QR code text here…",
    rows: 6,
    inputType: "text",
    submit: "Check QR code",
  },
};

const RESULT_STYLES: Record<
  string,
  { background: string; borderColor: string; color: string; label: string }
> = {
  high_risk: {
    background: "rgba(255,69,69,0.12)",
    borderColor: "#FF4545",
    color: "#FF4545",
    label: "High risk",
  },
  suspicious: {
    background: "rgba(245,185,66,0.12)",
    borderColor: "#F5B942",
    color: "#F5B942",
    label: "Suspicious",
  },
  uncertain: {
    background: "rgba(170,180,195,0.12)",
    borderColor: "#AAB4C3",
    color: "#AAB4C3",
    label: "Uncertain",
  },
  no_known_warning_found: {
    background: "rgba(34,197,139,0.12)",
    borderColor: "#22C58B",
    color: "#22C58B",
    label: "No known warning found",
  },
};

function resultStyle(classification: string) {
  return (
    RESULT_STYLES[classification] ?? {
      background: "rgba(170,180,195,0.12)",
      borderColor: "#AAB4C3",
      color: "#AAB4C3",
      label: "Unknown",
    }
  );
}

function runCheck(kind: CheckKind, value: string): Promise<CheckResult> {
  switch (kind) {
    case "message":
      return checkMessage(value);
    case "url":
      return checkUrl(value);
    case "phone":
      return checkPhone(value);
    case "qr":
      return checkQr(value);
  }
}

export default function CheckFlow({ kind }: { kind: CheckKind }) {
  const copy = COPY[kind];
  const [value, setValue] = useState("");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function submit() {
    const trimmed = value.trim();
    if (!trimmed) {
      setError("Please enter something to check.");
      return;
    }

    setError(null);
    setResult(null);
    setIsLoading(true);

    try {
      const checked = await runCheck(kind, trimmed);
      setResult(checked);
    } catch (e) {
      setError(friendlyErrorMessage(e));
    } finally {
      setIsLoading(false);
    }
  }

  const style = result ? resultStyle(result.classification) : null;

  return (
    <main className="container">
      <div className="card">
        <h1 style={{ fontSize: "26px", fontWeight: 700 }}>{copy.title}</h1>
        <p className="text-secondary" style={{ marginTop: "6px", fontSize: "15px" }}>
          {copy.intro}
        </p>

        <div style={{ marginTop: "18px" }}>
          {copy.rows > 3 ? (
            <textarea
              className="input"
              rows={copy.rows}
              placeholder={copy.placeholder}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              disabled={isLoading}
            />
          ) : (
            <input
              className="input"
              type={copy.inputType}
              placeholder={copy.placeholder}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void submit();
              }}
              disabled={isLoading}
            />
          )}
        </div>

        <p style={{ marginTop: "10px", fontSize: "13px", color: "var(--tl-secondary)" }}>
          Your check runs on the TrustLens API. Full text is not stored or logged.
        </p>

        {error && (
          <div
            role="alert"
            style={{
              marginTop: "14px",
              padding: "12px",
              background: "var(--tl-elevated)",
              borderRadius: "12px",
              color: "var(--tl-warning)",
              fontSize: "14px",
            }}
          >
            <div>{error}</div>
            <button
              className="btn btn-secondary"
              style={{ marginTop: "10px" }}
              onClick={() => void submit()}
              disabled={isLoading}
            >
              Retry
            </button>
          </div>
        )}

        <div style={{ marginTop: "18px", display: "flex", gap: "10px", alignItems: "center" }}>
          <button className="btn btn-secondary" onClick={() => window.history.back()}>
            Back
          </button>
          <button
            className="btn btn-primary"
            onClick={() => void submit()}
            disabled={isLoading || !value.trim()}
          >
            {isLoading ? "Checking…" : copy.submit}
          </button>
          {isLoading && (
            <span style={{ fontSize: "14px", color: "var(--tl-secondary)" }}>
              Contacting the server…
            </span>
          )}
        </div>
      </div>

      {result && style && (
        <div className="risk-banner" style={style}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div>
              <div style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.08em", opacity: 0.7 }}>
                Result
              </div>
              <div className="risk-label">{style.label}</div>
            </div>
            <div style={{ marginLeft: "auto", textAlign: "right" }}>
              <div style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.08em", opacity: 0.7 }}>
                Confidence
              </div>
              <div style={{ fontSize: "14px" }}>{capitalize(result.confidence)}</div>
            </div>
          </div>
          <div style={{ marginTop: "12px", fontSize: "15px", lineHeight: 1.5 }}>{result.summary}</div>
        </div>
      )}

      {result && (
        <section style={{ marginTop: "24px" }}>
          <h2 style={{ fontSize: "20px", fontWeight: 600, marginBottom: "10px" }}>Why this result</h2>
          <div className="card" style={{ marginBottom: "16px" }}>
            <p style={{ fontSize: "15px" }}>{result.summary}</p>
          </div>

          {result.signals.length > 0 && (
            <>
              <h2 style={{ fontSize: "20px", fontWeight: 600, marginBottom: "10px" }}>Evidence</h2>
              {result.signals.map((s, i) => (
                <div key={i} className="card" style={{ marginBottom: "8px" }}>
                  <div style={{ fontWeight: 600, marginBottom: "4px" }}>
                    {s.type.replace(/_/g, " ")}
                    <span style={{ marginLeft: "10px", fontSize: "12px", color: severityColor(s.severity) }}>
                      {capitalize(s.severity)}
                    </span>
                  </div>
                  <p style={{ fontSize: "14px", color: "var(--tl-secondary)" }}>{s.explanation}</p>
                  <div style={{ fontSize: "12px", color: "var(--tl-secondary)", marginTop: "6px" }}>
                    Source: {s.source}
                  </div>
                </div>
              ))}
            </>
          )}

          {result.limitations.length > 0 && (
            <>
              <h2 style={{ fontSize: "20px", fontWeight: 600, margin: "20px 0 10px" }}>
                What TrustLens could not check
              </h2>
              {result.limitations.map((l, i) => (
                <div key={i} className="card" style={{ marginBottom: "8px", background: "var(--tl-elevated)" }}>
                  <div style={{ display: "flex", gap: "8px", alignItems: "flex-start" }}>
                    <span style={{ color: "var(--tl-warning)", marginTop: "2px" }}>!</span>
                    <span style={{ fontSize: "14px", color: "var(--tl-secondary)" }}>{l}</span>
                  </div>
                </div>
              ))}
            </>
          )}

          <h2 style={{ fontSize: "20px", fontWeight: 600, margin: "20px 0 10px" }}>What to do next</h2>
          {result.recommendedActions.map((a, i) => (
            <div key={i} className="card" style={{ marginBottom: "8px" }}>
              <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                <span style={{ color: "var(--tl-success)", marginTop: "3px" }}>✓</span>
                <span style={{ fontSize: "15px" }}>{a}</span>
              </div>
            </div>
          ))}

          <div
            style={{
              marginTop: "16px",
              padding: "12px 14px",
              background: "var(--tl-elevated)",
              border: "1px solid var(--tl-border)",
              borderRadius: "12px",
              color: "var(--tl-warning)",
              fontSize: "14px",
            }}
          >
            A result is a warning signal, not proof of safety. Stay careful.
          </div>
        </section>
      )}
    </main>
  );
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function severityColor(severity: string) {
  if (severity === "high") return "var(--tl-danger)";
  if (severity === "medium") return "var(--tl-warning)";
  return "var(--tl-secondary)";
}
