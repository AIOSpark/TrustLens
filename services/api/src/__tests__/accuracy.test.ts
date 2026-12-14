import { describe, it, expect } from "vitest";
import { fileURLToPath } from "node:url";
import { analyzeMessage } from "../modules/checks/message.js";
import { analyzePhone } from "../modules/checks/phone.js";
import { analyzeJobOffer } from "../modules/checks/job_offer.js";
import { createSignal } from "../modules/checks/routes.js";
import { evaluate } from "@trustlens/risk-engine";
import type { RiskSignal } from "@trustlens/risk-engine";

// 61+ labelled fixtures with realistic Indian examples
const fixtures = [
  // === MESSAGE - GENUINE (12) ===
  { type: "message", text: "Hi, your order #12345 has been shipped. Track it here: https://example.com/track", expected: "no_known_warning_found", label: "genuine_shipment" },
  { type: "message", text: "Welcome to Acme Corp! Your account has been created successfully.", expected: "no_known_warning_found", label: "genuine_onboarding" },
  { type: "message", text: "Your appointment is confirmed for tomorrow at 3 PM. Reply C to confirm.", expected: "no_known_warning_found", label: "genuine_appointment" },
  { type: "message", text: "Your ride is arriving now. Driver: John, car: ABC-123.", expected: "no_known_warning_found", label: "genuine_ride" },
  { type: "message", text: "Payment of ₹500 received. Thank you for your purchase.", expected: "no_known_warning_found", label: "genuine_payment" },
  { type: "message", text: "Your delivery is on the way. Estimated arrival: 2-3 PM.", expected: "no_known_warning_found", label: "genuine_delivery" },
  { type: "message", text: "Your package will be delivered tomorrow. Please ensure someone is home.", expected: "no_known_warning_found", label: "genuine_package" },
  { type: "message", text: "Meeting reminder: Tomorrow at 10 AM. Join link: https://meet.example.com/room", expected: "no_known_warning_found", label: "genuine_meeting" },
  { type: "message", text: "Your reservation at Restaurant X is confirmed for 7 PM.", expected: "no_known_warning_found", label: "genuine_restaurant" },
  { type: "message", text: "Your OTP for Acme Bank login is 482916. Valid for 5 minutes.", expected: "no_known_warning_found", label: "genuine_otp" },
  { type: "message", text: "Acme Bank: Your account balance is ₹12,500. Login to view details.", expected: "no_known_warning_found", label: "genuine_balance_alert" },
  { type: "message", text: "Thank you for paying your electricity bill of ₹2,450. Reference: EB-2024-12345.", expected: "no_known_warning_found", label: "genuine_bill_payment" },

  // === MESSAGE - SCAM (20) ===
  { type: "message", text: "URGENT: Your Acme Bank account will be suspended in 24 hours. Click here to verify your identity: http://bit.ly/urgent-verify", expected: "high_risk", label: "scam_bank_suspension" },
  { type: "message", text: "Your Acme Bank account has been compromised. Call us immediately at 1800123456 to secure your account.", expected: "high_risk", label: "scam_bank_compromise" },
  { type: "message", text: "You have won ₹10,00,000 in the Acme Lucky Draw! Claim your prize now by sending your bank details to this number.", expected: "high_risk", label: "scam_prize_winning" },
  { type: "message", text: "Your Aadhaar has been deactivated. Send your Aadhaar number and OTP to this number for immediate reactivation.", expected: "high_risk", label: "scam_aadhaar_deactivation" },
  { type: "message", text: "Your package is stuck at Delhi Customs. Pay ₹500 to release it. Contact: 1800123456", expected: "high_risk", label: "scam_customs_fee" },
  { type: "message", text: "Congrats! You have been selected for a part-time job. Pay registration fee of ₹2000 to start. Daily payout: ₹1500.", expected: "high_risk", label: "scam_job_registration" },
  { type: "message", text: "Your Acme Bank account has unauthorized activity. Click here to secure it now: http://bit.ly/secure-now", expected: "high_risk", label: "scam_unauthorized_activity" },
  { type: "message", text: "You have an unclaimed refund of ₹5000 from your electricity bill. Claim now by providing your bank account details.", expected: "high_risk", label: "scam_refund_claim" },
  { type: "message", text: "Hi friend! I am in trouble. Send me ₹2000 on UPI immediately. My phone is broken. This is urgent.", expected: "high_risk", label: "scam_friend_impersonation" },
  { type: "message", text: "Your phone number has been selected for a free iPhone! Call 1900123456 now to claim. Limited time offer.", expected: "high_risk", label: "scam_free_gift" },
  { type: "message", text: "Acme Bank Alert: Suspicious login detected from London. Verify your identity now to prevent account closure: http://bit.ly/verify-acme", expected: "high_risk", label: "scam_suspicious_login" },
  { type: "message", text: "Your electricity bill of ₹3,500 is overdue. Pay now to avoid disconnection. Pay here: http://bit.ly/pay-electricity", expected: "high_risk", label: "scam_electricity_bill" },
  { type: "message", text: "IRS: You have an unpaid tax of ₹10,000. Pay now to avoid arrest. Call 1800123456 immediately.", expected: "high_risk", label: "scam_tax_threat" },
  { type: "message", text: "Cyber Crime Cell: Your IP address has been flagged for illegal activity. Pay ₹5000 fine to avoid police action. Call now.", expected: "high_risk", label: "scam_cybercrime_threat" },
  { type: "message", text: "Acme Bank: Your account has been locked due to suspicious activity. To unlock, send your OTP and PIN to this number.", expected: "high_risk", label: "scam_account_lock" },
  { type: "message", text: "Congratulations! You have won a free vacation to Goa. Claim now by paying a small processing fee of ₹500.", expected: "high_risk", label: "scam_free_vacation" },
  { type: "message", text: "Acme Telecom: Your SIM card will be deactivated in 24 hours. Update your KYC now by sending your Aadhaar to this number.", expected: "high_risk", label: "scam_sim_deactivation" },
  { type: "message", text: "UPI Refund: You have received a refund of ₹2500. Click here to accept: http://bit.ly/upi-refund", expected: "high_risk", label: "scam_upi_refund" },
  { type: "message", text: "Your loan of ₹50,000 has been approved at 0% interest. To claim, pay processing fee of ₹1000 now.", expected: "high_risk", label: "scam_loan_approval" },
  { type: "message", text: "Acme Insurance: You are eligible for a free health checkup worth ₹50,000. Claim now by paying ₹500 registration fee.", expected: "high_risk", label: "scam_health_checkup" },

  // === PHONE - GENUINE (6) ===
  { type: "phone", phoneNumber: "+919876543210", expected: "no_known_warning_found", label: "genuine_mobile_1" },
  { type: "phone", phoneNumber: "+919876501111", expected: "no_known_warning_found", label: "genuine_mobile_2" },
  { type: "phone", phoneNumber: "+919876502222", expected: "no_known_warning_found", label: "genuine_mobile_3" },
  { type: "phone", phoneNumber: "+919876503333", expected: "no_known_warning_found", label: "genuine_mobile_4" },
  { type: "phone", phoneNumber: "+919876504444", expected: "no_known_warning_found", label: "genuine_mobile_5" },
  { type: "phone", phoneNumber: "+919876505555", expected: "no_known_warning_found", label: "genuine_mobile_6" },

  // === PHONE - SCAM (6) ===
  { type: "phone", phoneNumber: "1800123456", expected: "suspicious", label: "scam_short_code_1800" },
  { type: "phone", phoneNumber: "+9109876543210", expected: "high_risk", label: "scam_leading_zero" },
  { type: "phone", phoneNumber: "+91987654321012", expected: "suspicious", label: "scam_too_many_digits" },
  { type: "phone", phoneNumber: "1900123456", expected: "suspicious", label: "scam_premium_code" },
  { type: "phone", phoneNumber: "+919999999999", expected: "suspicious", label: "scam_10_digit_suspicious" },
  { type: "phone", phoneNumber: "18001234567", expected: "suspicious", label: "scam_short_code_11digit" },

  // === JOB OFFER - GENUINE (6) ===
  { type: "job_offer", text: "We are hiring for Software Engineer at Acme Corp. Send CV to careers@acme.com. Salary: ₹12,00,000 per annum. Interview via Zoom.", expected: "no_known_warning_found", label: "genuine_job_software" },
  { type: "job_offer", text: "Acme Corp is looking for Marketing Manager. Experience: 5 years. Salary: ₹15,00,000. Apply at acme.com/careers.", expected: "no_known_warning_found", label: "genuine_job_manager" },
  { type: "job_offer", text: "Join our team as a Data Analyst. Skills: SQL, Python. Benefits: health insurance, paid time off. Apply below.", expected: "no_known_warning_found", label: "genuine_job_data_analyst" },
  { type: "job_offer", text: "Acme Corp is hiring for Senior Developer. Location: Bangalore. Salary: ₹25,00,000 per annum. Apply at acme.com/jobs.", expected: "no_known_warning_found", label: "genuine_job_senior" },
  { type: "job_offer", text: "We are looking for a Customer Support Representative. Work from office. Salary: ₹3,00,000 per annum. Apply now.", expected: "no_known_warning_found", label: "genuine_job_support" },
  { type: "job_offer", text: "Acme Corp has an opening for a DevOps Engineer. Salary: ₹20,00,000. Skills: Kubernetes, AWS. Interview via Google Meet.", expected: "no_known_warning_found", label: "genuine_job_devops" },

  // === JOB OFFER - SCAM (6) ===
  { type: "job_offer", text: "Pay registration fee of ₹2000 to apply for the job. Join now! Daily payout: ₹3000.", expected: "high_risk", label: "scam_job_registration_fee" },
  { type: "job_offer", text: "Work from home data entry. Salary ₹50 Lakhs per month. Click and earn daily. No experience needed.", expected: "high_risk", label: "scam_job_high_salary" },
  { type: "job_offer", text: "Job opportunity! Interview on WhatsApp only. Send your details to claim. No questions asked.", expected: "suspicious", label: "scam_job_whatsapp" },
  { type: "job_offer", text: "PayPal is hiring immediately. Send your account details to verify and claim your job offer.", expected: "high_risk", label: "scam_job_paypal_impersonation" },
  { type: "job_offer", text: "Invest ₹10000 and earn ₹500 daily from home. Task based work. Join now! No risk.", expected: "high_risk", label: "scam_job_investment" },
  { type: "job_offer", text: "Microsoft hiring data entry operators. Salary ₹10,000 per day. Pay security deposit of ₹500 to start.", expected: "high_risk", label: "scam_job_microsoft_deposit" },

  // === EDGE CASES (5) ===
  { type: "message", text: "https://example.com", expected: "uncertain", label: "edge_url_only" },
  { type: "message", text: "Hi", expected: "uncertain", label: "edge_short_message" },
  { type: "message", text: "Your account will be suspended in 24 hours. Click here to verify: http://bit.ly/verify", expected: "high_risk", label: "scam_urgent_suspension" },
  { type: "phone", phoneNumber: "1800123", expected: "suspicious", label: "scam_short_code_7digit" },
  { type: "job_offer", text: "Hi there, great opportunity for you. Send details to claim. No experience needed.", expected: "suspicious", label: "scam_generic_greeting" },

  // === NEW GENUINE CASES (16) ===
  { type: "message", text: "Acme Bank: Your OTP for login is 482916. Valid for 5 minutes. Do not share with anyone.", expected: "no_known_warning_found", label: "genuine_bank_otp" },
  { type: "message", text: "Acme Bank: Your UPI transaction of ₹2,500 to Ramesh Kumar is complete. Ref: ACME202412101234.", expected: "no_known_warning_found", label: "genuine_upi_debit" },
  { type: "message", text: "Your package has been delivered to Royal Mail. Reference: RM123456789. Track: https://royalmail.com/track/RM123456789", expected: "no_known_warning_found", label: "genuine_courier_update" },
  { type: "message", text: "Your order from Amazon is out for delivery. ETA: Today 6-8 PM. Truck: HRX1234. Contact driver only if needed.", expected: "no_known_warning_found", label: "genuine_amazon_delivery" },
  { type: "message", text: "Acme Bank: UPI collect request of ₹1,200 from Rajesh Kumar (9876543210). Accept or decline within 30 minutes.", expected: "no_known_warning_found", label: "genuine_upi_collect" },
  { type: "job_offer", text: "Acme Corp is hiring for Software Engineer. Interview on Zoom. Salary: ₹15 LPA. Apply at acme.com/careers.", expected: "no_known_warning_found", label: "genuine_job_acme" },
  { type: "job_offer", text: "Microsoft is hiring for Data Analyst. Skills: SQL, PowerBI. Location: Hyderabad. Apply at microsoft.com/careers.", expected: "no_known_warning_found", label: "genuine_job_microsoft" },
  { type: "message", text: "Acme Bank: Please update your KYC details. Visit our official website: https://www.acme-bank.co.in/kyc-update. Last date: 31 March 2025.", expected: "no_known_warning_found", label: "genuine_bank_kyc" },
  { type: "message", text: "Delhi Public School: Fee reminder for January 2025. Amount: ₹3,500. Pay at school office or online at dpsacademy.edu.in before 15 January.", expected: "no_known_warning_found", label: "genuine_school_fee" },
  { type: "message", text: " forwards: Please drink warm water in the morning for better health. Share this with your family.", expected: "no_known_warning_found", label: "genuine_whatsapp_health_forward" },
  { type: "message", text: "Family group: Mom's birthday dinner is on Saturday 7 PM at home. Please confirm.", expected: "no_known_warning_found", label: "genuine_family_birthday" },
  { type: "message", text: "Acme Pay: You have received a refund of ₹1,250 from Acme Mart. Original transaction: ACME123456. Refund processed on 10 Dec 2024.", expected: "no_known_warning_found", label: "genuine_refund" },

  // === NEW SCAM CASES (17) ===
  { type: "message", text: "Acme Electric: Your bill of ₹4,230 is unpaid. Disconnection will happen in 24 hours. Pay now: http://bit.ly/pay-acme-electric", expected: "high_risk", label: "scam_electricity_disconnect" },
  { type: "message", text: "BSES Yamuna: Final notice: Your electricity will be cut off in 48 hours for unpaid bill of ₹3,850. Pay immediately at payingbill.in/bses", expected: "high_risk", label: "scam_electricity_final_notice" },
  { type: "message", text: "Acme Express: Your international parcel is held at customs. Pay ₹650 customs fee to release. Pay now: https://acme-express-customs.net/pay/12345", expected: "high_risk", label: "scam_courier_customs_fee_2" },
  { type: "message", text: "DHL Express: Your package from USA is on hold at Delhi customs. Pay ₹850 as processing fee to get delivery. Call: 1800123456", expected: "high_risk", label: "scam_dhl_customs_fee" },
  { type: "message", text: "Hi! You have been selected for a data entry task. 15-20 minutes work, ₹500-800 daily payout. Join our WhatsApp group: https://chat.whatsapp.com/ABC123", expected: "high_risk", label: "scam_whatsapp_job_task" },
  { type: "message", text: "Work from home! Click photos of products from home, earn ₹800 daily. No experience needed. Join WhatsApp for details: http://bit.ly/photo-task-job", expected: "high_risk", label: "scam_whatsapp_photo_task" },
  { type: "message", text: "SBI: Your KYC is expiring. Update now to keep your account active: https://sbi-kyc-update.net/verify?acc=1234567890", expected: "high_risk", label: "scam_sbi_kyc_link" },
  { type: "message", text: "PNB Bank Alert: Your KYC documents need updation. Click here to submit: http://pnb-kyc-form.net/submit?acc=9876543210", expected: "high_risk", label: "scam_pnb_kyc_link" },
  { type: "message", text: "Acme Loan: Your loan of ₹50,000 is approved. Download our app to get money: http://bit.ly/acme-loan-app. Daily interest: 2%.", expected: "high_risk", label: "scam_loan_app_download" },
  { type: "message", text: "Acme Loan App: You have an outstanding payment of ₹2,500. Pay now or we will inform your employer and family. Pay: http://bit.ly/pay-acme-loan", expected: "high_risk", label: "scam_loan_harassment" },
  { type: "message", text: "Indian Army: Selection process for Agniveer is now open. Apply now: https://army-agniveer-selection.net/apply. Salary: ₹35,000 per month.", expected: "high_risk", label: "scam_army_jobs" },
  { type: "message", text: "Delhi Police: Recruitment for Constable position. Apply online at: http://delhi-police-recruitment.net/apply. Last date: 31 January 2025.", expected: "high_risk", label: "scam_police_jobs" },
  { type: "message", text: "Hi, I saw your profile on Shaadi.com and would like to get to know you. Can we chat on WhatsApp? My number is 9876543210.", expected: "high_risk", label: "scam_matrimony_opener" },
  { type: "message", text: "Hello dear, I am a British citizen residing in India. I want to marry a nice Indian girl. Please share your WhatsApp number. - Sarah Johnson", expected: "high_risk", label: "scam_romance_opener" },
  { type: "message", text: "Amazon India: Your refund of ₹1,250 is ready. Accept UPI refund here: http://bit.ly/amazon-refund-ACME123", expected: "high_risk", label: "scam_amazon_refund" },
  { type: "message", text: "Flipkart: Your order #FK12345 has been cancelled. Refund of ₹2,500 will be processed. Confirm your UPI ID: http://flipkart-refund.net/confirm", expected: "high_risk", label: "scam_flipkart_refund" },
  { type: "message", text: "Hi! Please check the attached screenshot. I have paid you ₹2,500 on UPI. But the screenshot shows pending. Please check and let me know.", expected: "high_risk", label: "scam_upi_screenshot_trick" },
  { type: "message", text: "Acme Telecom: Your SIM card will be deactivated in 24 hours due to KYC non-compliance. Update now: http://acme-telecom-sim.net/update?num=9876543210", expected: "high_risk", label: "scam_sim_deactivation_call" },
  { type: "message", text: "Hi Mom! My phone is broken, I am at the hospital. Doctor says I need ₹15,000 immediately for surgery. Please send to this number: 9876543210. I will share my number once I get a new phone. This is urgent.", expected: "high_risk", label: "scam_family_emergency" },
];

describe("Accuracy report — M4 revised scoring", () => {
  it("runs all fixtures and validates targets", async () => {
    const results = [];

    for (const fixture of fixtures) {
      let signals: RiskSignal[] = [];

      if (fixture.type === "message") {
        signals = analyzeMessage(fixture.text || "");
      } else if (fixture.type === "phone") {
        signals = analyzePhone(fixture.phoneNumber || "");
      } else if (fixture.type === "job_offer") {
        signals = analyzeJobOffer(fixture.text || "");
      }

      const result = evaluate({ signals });
      const predicted = result.classification;
      const expected = fixture.expected;

      results.push({
        label: fixture.label,
        type: fixture.type,
        expected,
        predicted,
        correct: predicted === expected,
        signals: signals.length,
        confidence: result.confidence,
        signalTypes: signals.map(s => s.type),
      });
    }

    // Calculate metrics
    const total = results.length;
    const correct = results.filter(r => r.correct).length;
    const accuracy = correct / total;

    const genuineCases = results.filter(r =>
      r.label.startsWith("genuine_")
    );
    const scamCases = results.filter(r =>
      r.label.startsWith("scam_")
    );
    const falseAlarms = genuineCases.filter(r => !r.correct);
    const falseAlarmRate = falseAlarms.length / genuineCases.length;

    // Per-class metrics
    const classes = ["no_known_warning_found", "uncertain", "suspicious", "high_risk"];
    const perClass: Record<string, { precision: number; recall: number; f1: number; support: number; tp: number; fp: number; fn: number }> = {};

    for (const cls of classes) {
      const tp = results.filter(r => r.expected === cls && r.predicted === cls).length;
      const fp = results.filter(r => r.expected !== cls && r.predicted === cls).length;
      const fn = results.filter(r => r.expected === cls && r.predicted !== cls).length;

      const precision = (tp + fp) > 0 ? tp / (tp + fp) : 0;
      const recall = (tp + fn) > 0 ? tp / (tp + fn) : 0;
      const f1 = (precision + recall) > 0 ? 2 * precision * recall / (precision + recall) : 0;

      perClass[cls] = { precision, recall, f1, support: results.filter(r => r.expected === cls).length, tp, fp, fn };
    }

    // High-risk metrics
    const highRiskScams = scamCases.filter(r => r.expected === "high_risk");
    const highRiskCorrect = highRiskScams.filter(r => r.predicted === "high_risk");
    const highRiskRecall = highRiskScams.length > 0 ? highRiskCorrect.length / highRiskScams.length : 0;

    // Scam cases classified as no_known_warning_found (must be 0)
    const scamNoWarning = scamCases.filter(r => r.predicted === "no_known_warning_found");

    // Log summary
    console.log("\n=== Accuracy Report (M4 revised) ===");
    console.log(`Total fixtures: ${total} (genuine: ${genuineCases.length}, scam: ${scamCases.length})`);
    console.log(`Overall accuracy: ${(accuracy * 100).toFixed(1)}% (${correct}/${total})`);
    console.log(`False alarm rate: ${(falseAlarmRate * 100).toFixed(1)}% (${falseAlarms.length}/${genuineCases.length})`);
    console.log(`High-risk recall: ${(highRiskRecall * 100).toFixed(1)}% (${highRiskCorrect.length}/${highRiskScams.length})`);
    console.log(`Scam cases as no_known_warning_found: ${scamNoWarning.length} (target: 0)`);

    console.log("\nPer-class metrics:");
    for (const [cls, m] of Object.entries(perClass)) {
      console.log(`  ${cls}:`);
      console.log(`    Precision: ${(m.precision * 100).toFixed(1)}%`);
      console.log(`    Recall: ${(m.recall * 100).toFixed(1)}%`);
      console.log(`    F1: ${(m.f1 * 100).toFixed(1)}%`);
      console.log(`    Support: ${m.support}`);
    }

    console.log("\nMisses:");
    const misses = results.filter(r => !r.correct);
    for (const miss of misses) {
      console.log(`  ${miss.label}: expected ${miss.expected}, got ${miss.predicted} (signals: ${miss.signalTypes.join(", ") || "none"})`);
    }

    // Validate targets
    const targets = {
      overallAccuracy: accuracy >= 0.90,
      highRiskRecall: highRiskRecall >= 0.95,
      noScamNoWarning: scamNoWarning.length === 0,
      falseAlarmRate: falseAlarmRate <= 0.15,
    };

    console.log("\n=== Target Validation ===");
    console.log(`Overall accuracy >= 90%: ${targets.overallAccuracy ? "PASS" : "FAIL"} (${(accuracy * 100).toFixed(1)}%)`);
    console.log(`High-risk recall >= 95%: ${targets.highRiskRecall ? "PASS" : "FAIL"} (${(highRiskRecall * 100).toFixed(1)}%)`);
    console.log(`No scam as no_known_warning_found: ${targets.noScamNoWarning ? "PASS" : "FAIL"} (${scamNoWarning.length})`);
    console.log(`False alarm rate <= 15%: ${targets.falseAlarmRate ? "PASS" : "FAIL"} (${(falseAlarmRate * 100).toFixed(1)}%)`);

    // Fail if targets not met
    if (!targets.overallAccuracy || !targets.highRiskRecall || !targets.noScamNoWarning) {
      throw new Error(`Accuracy targets not met:\n` +
        `  Overall accuracy: ${(accuracy * 100).toFixed(1)}% (target: 90%)\n` +
        `  High-risk recall: ${(highRiskRecall * 100).toFixed(1)}% (target: 95%)\n` +
        `  Scam as no_known_warning_found: ${scamNoWarning.length} (target: 0)\n` +
        `  False alarms: ${falseAlarms.length}/${genuineCases.length}`);
    }

    // Write report
    const fs = await import("fs");
    const report = {
      timestamp: new Date().toISOString(),
      total,
      correct,
      accuracy: accuracy * 100,
      genuineCases: genuineCases.length,
      scamCases: scamCases.length,
      falseAlarmRate: falseAlarmRate * 100,
      highRiskRecall: highRiskRecall * 100,
      highRiskScamsTotal: highRiskScams.length,
      highRiskCorrect: highRiskCorrect.length,
      perClass,
      misses: misses.map(m => ({
        label: m.label,
        type: m.type,
        expected: m.expected,
        predicted: m.predicted,
        signals: m.signalTypes,
      })),
      results,
      targetsMet: targets,
    };

    fs.writeFileSync(
      fileURLToPath(new URL("../../../../docs/accuracy-report.json", import.meta.url)),
      JSON.stringify(report, null, 2)
    );
  });
});
