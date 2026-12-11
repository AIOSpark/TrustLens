import { describe, it, expect } from "vitest";
import { evaluate } from "../evaluate.js";
import { fixtures } from "./fixtures.js";

describe("risk-engine", () => {
  it("returns no known warning found for a genuine bank message", () => {
    const result = evaluate(fixtures.genuineBankMessage as any);
    expect(result.classification).toBe("no_known_warning_found");
    expect(result.confidence).toBe("low");
    expect(result.limitations).toContain(
      "Available checks found no warning. This is not proof that the content is safe."
    );
  });

  it("returns high risk for a fake bank message with urgent account claim and credential request", () => {
    const result = evaluate(fixtures.fakeBankMessage as any);
    expect(result.classification).toBe("high_risk");
    expect(result.confidence).toBe("medium");
    expect(result.signals.length).toBe(2);
  });

  it("returns no known warning found for a genuine recruitment message", () => {
    const result = evaluate(fixtures.genuineRecruitmentMessage as any);
    expect(result.classification).toBe("no_known_warning_found");
    expect(result.confidence).toBe("low");
  });

  it("returns suspicious for a fake recruitment message with a fee and domain mismatch", () => {
    const result = evaluate(fixtures.fakeRecruitmentMessage as any);
    expect(result.classification).toBe("suspicious");
    expect(result.confidence).toBe("medium");
  });

  it("returns no known warning found for a genuine delivery message", () => {
    const result = evaluate(fixtures.genuineDeliveryMessage as any);
    expect(result.classification).toBe("no_known_warning_found");
    expect(result.confidence).toBe("low");
  });

  it("returns suspicious for a fake delivery message with a shortened URL and payment pressure", () => {
    const result = evaluate(fixtures.fakeDeliveryMessage as any);
    expect(result.classification).toBe("suspicious");
    expect(result.confidence).toBe("medium");
  });

  it("returns no known warning found for a safe URL", () => {
    const result = evaluate(fixtures.safeUrl as any);
    expect(result.classification).toBe("no_known_warning_found");
    expect(result.confidence).toBe("low");
  });

  it("returns high risk for a malicious URL with a threat-intelligence indicator", () => {
    const result = evaluate(fixtures.maliciousUrl as any);
    expect(result.classification).toBe("high_risk");
    expect(result.confidence).toBe("high");
    expect(result.signals[0].source).toBe("threat_intelligence");
  });

  it("returns uncertain for a single weak urgency phrase", () => {
    const result = evaluate(fixtures.uncertainSingleUrgency as any);
    expect(result.classification).toBe("uncertain");
    expect(result.confidence).toBe("low");
  });

  it("never returns a green 100% safe label", () => {
    const allLabels = Object.values(fixtures);
    for (const fixture of allLabels as any[]) {
      const result = evaluate(fixture as any);
      expect(result.classification).not.toBe("safe");
      expect(result.recommendedActions.some((a) =>
        a.toLowerCase().includes("safe") && a.toLowerCase().includes("100%")
      )).toBe(false);
    }
  });

  it("always includes the limitation that no known warning is not proof of safety when there are no signals", () => {
    const result = evaluate(fixtures.safeUrl as any);
    expect(result.limitations.some((l) => l.includes("not proof that the content is safe"))).toBe(true);
  });

  it("includes recommended actions for every classification", () => {
    const classes: Array<"high_risk" | "suspicious" | "uncertain" | "no_known_warning_found"> = [
      "high_risk",
      "suspicious",
      "uncertain",
      "no_known_warning_found",
    ];

    for (const classification of classes) {
      const signals: any[] = [];
      if (classification === "high_risk") {
        signals.push(
          { type: "known_malicious_url", severity: "high", source: "threat_intelligence", explanation: "match", observedAt: new Date().toISOString() } as any
        );
      } else if (classification === "suspicious") {
        signals.push(
          { type: "domain_impersonation", severity: "medium", source: "rules_engine", explanation: "lookalike", observedAt: new Date().toISOString() } as any
        );
        signals.push(
          { type: "shortened_url", severity: "medium", source: "content_analysis", explanation: "hidden destination", observedAt: new Date().toISOString() } as any
        );
      } else if (classification === "uncertain") {
        signals.push(
          { type: "urgent_account_claim", severity: "low", source: "content_analysis", explanation: "weak urgency", observedAt: new Date().toISOString() } as any
        );
      }

      const result = evaluate({ signals });
      expect(result.recommendedActions.length).toBeGreaterThan(0);
      expect(result.limitations.length).toBeGreaterThan(0);
      expect(result.classification).toBe(classification);
    }
  });
});
