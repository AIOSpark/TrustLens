"use client";

import { useState, useTransition } from "react";
import { checkMessage } from "../../../lib/api";

type Result = import("../../../lib/api").CheckResult;

export default function MessageCheckPage() {
  const [text, setText] = useState("");
  const [saveHistory, setSaveHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCheck() {
    if (!text.trim()) {
      setError("Please paste a message to check.");
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const r = await checkMessage(text.trim(), "en", saveHistory);
        setResult(r);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not reach the server.");
      }
    });
  }

  function riskStyle(classification: string) {
    switch (classification) {
      case "high_risk": return { background: "rgba(255,69,69,0.12)", borderColor: "#FF4545", color: "#FF4545" };
      case "suspicious": return { background: "rgba(245,185,66,0.12)", borderColor: "#F5B942", color: "#F5B942" };
      case "uncertain": return { background: "rgba(170,180,195,0.12)", borderColor: "#AAB4C3", color: "#AAB4C3" };
      case "no_known_warning_found": return { background: "rgba(34,197,139,0.12)", borderColor: "#22C58B", color: "#22C58B" };
      default: return { background: "rgba(170,180,195,0.12)", borderColor: "#AAB4C3", color: "#AAB4C3" };
    }
  }

  function labelFor(classification: string) {
    switch (classification) {
      case "high_risk": return "High risk";
      case "suspicious": return "Suspicious";
      case "uncertain": return "Uncertain";
      case "no_known_warning_found": return "No known warning found";
      default: return "Unknown";
    }
  }

  function confidenceLabel(c: string) {
    return c.charAt(0).toUpperCase() + c.slice(1);
  }

  return (
    <main className="container">
      <div className="card">
        <h1 style={{ fontSize: "26px", fontWeight: 700 }}>Check a message</h1>
        <p className="text-secondary" style={{ marginTop: "6px", fontSize: "15px" }}>
          Paste the message you want to check — for example, a WhatsApp message, SMS or email that feels suspicious.
        </p>

        <div style={{ marginTop: "18px" }}>
          <textarea
            className="input"
            rows={10}
            placeholder="Paste your message here…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>

        <div style={{ marginTop: "14px", display: "flex", gap: "10px", alignItems: "center" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={saveHistory}
              onChange={(e) => setSaveHistory(e.target.checked)}
            />
            <span style={{ color: "var(--tl-secondary)", fontSize: "14px" }}>Save to my check history</span>
          </label>
        </div>

        {error && (
          <div style={{ marginTop: "14px", padding: "12px", background: "var(--tl-elevated)", borderRadius: "12px", color: "var(--tl-warning)", fontSize: "14px" }}>
            {error}
          </div>
        )}

        <div style={{ marginTop: "18px", display: "flex", gap: "10px" }}>
          <button className="btn btn-secondary" onClick={() => window.history.back()}>Back</button>
          <button
            className="btn btn-primary"
            onClick={handleCheck}
            disabled={isPending || !text.trim()}
          >
            {isPending ? "Checking…" : "Check message"}
          </button>
        </div>
      </div>

      {result && (
        <div className="risk-banner" style={riskStyle(result.classification)}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div>
              <div style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.08em", opacity: 0.7 }}>Result</div>
              <div className="risk-label">{labelFor(result.classification)}</div>
            </div>
            <div style={{ marginLeft: "auto", textAlign: "right" }}>
              <div style={{ fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.08em", opacity: 0.7 }}>Confidence</div>
              <div style={{ fontSize: "14px" }}>{confidenceLabel(result.confidence)}</div>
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
                      {severityLabel(s.severity)}
                    </span>
                  </div>
                  <p style={{ fontSize: "14px", color: "var(--tl-secondary)" }}>{s.explanation}</p>
                  <div style={{ fontSize: "12px", color: "var(--tl-secondary)", marginTop: "6px" }}>Source: {s.source}</div>
                </div>
              ))}
            </>
          )}

          {result.limitations.length > 0 && (
            <>
              <h2 style={{ fontSize: "20px", fontWeight: 600, margin: "20px 0 10px" }}>What TrustLens could not check</h2>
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
        </section>
      )}
    </main>
  );
}

function severityColor(severity: string) {
  if (severity === "high") return "var(--tl-danger)";
  if (severity === "medium") return "var(--tl-warning)";
  return "var(--tl-secondary)";
}

function severityLabel(severity: string) {
  return severity.charAt(0).toUpperCase() + severity.slice(1);
}
