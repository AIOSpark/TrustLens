import { describe, it, expect } from "vitest";
import { analyzeJobOffer } from "../modules/checks/job_offer.js";

describe("job offer analysis", () => {
  it("accepts a genuine offer without signals", () => {
    const text = "We are hiring for the position of Software Engineer at Acme Corp. Please send your CV to careers@acme.com. Salary: ₹12,00,000 per annum. Interview will be conducted via Zoom.";
    const signals = analyzeJobOffer(text);
    expect(signals.length).toBe(0);
  });

  it("detects fee request", () => {
    const text = `Join Acme Corp as a Data Entry operator. Pay registration fee of ₹5000 to start. Transfer now.`;
    const signals = analyzeJobOffer(text);
    expect(signals.some(s => s.type === "payment_pressure")).toBe(true);
  });

  it("detects registration charge", () => {
    const text = `Pay registration charge of ₹2000 to apply for the job. Fee to join.`;
    const signals = analyzeJobOffer(text);
    expect(signals.some(s => s.type === "recruitment_fee")).toBe(true);
  });

  it("detects salary too high for simple work", () => {
    const text = `Work from home data entry job. Salary ₹50 Lakhs per month. Click and earn.`;
    const signals = analyzeJobOffer(text);
    expect(signals.some(s => s.type === "unexpected_payment_request")).toBe(true);
  });

  it("detects work-from-home daily payouts", () => {
    const text = `Work from home typing job. Daily payout of ₹5000. Earn every day.`;
    const signals = analyzeJobOffer(text);
    expect(signals.some(s => s.type === "payment_pressure")).toBe(true);
  });

  it("detects interview only on chat apps", () => {
    const text = `Join our team! Interview on WhatsApp. Message me on WhatsApp to start.`;
    const signals = analyzeJobOffer(text);
    expect(signals.some(s => s.type === "suspicious_contact")).toBe(true);
  });

  it("detects generic sender", () => {
    const text = `Hi, you have been selected. Send your details to claim.`;
    const signals = analyzeJobOffer(text);
    expect(signals.some(s => s.type === "generic_sender")).toBe(true);
  });

  it("detects task/investment mixing", () => {
    const text = `Join our job program. Invest ₹10000 and earn ₹500 daily. Task based work.`;
    const signals = analyzeJobOffer(text);
    expect(signals.some(s => s.type === "unexpected_payment_request")).toBe(true);
  });

  it("detects lookalike company name", () => {
    const text = `PayPal is hiring. Send your details to claim your account.`;
    const signals = analyzeJobOffer(text);
    expect(signals.some(s => s.type === "domain_impersonation")).toBe(true);
  });

  it("detects scam offer with multiple signals", () => {
    const text = `Hi, we are hiring for data entry work from home. Pay registration fee of ₹2000. 
        Daily payout of ₹3000. Interview on WhatsApp. No experience needed.`;
    const signals = analyzeJobOffer(text);
    expect(signals.length).toBeGreaterThan(2);
  });
});
