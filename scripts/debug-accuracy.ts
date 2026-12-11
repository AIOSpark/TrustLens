import { analyzeMessage } from "../services/api/src/modules/checks/message.js";
import { analyzePhone } from "../services/api/src/modules/checks/phone.js";
import { analyzeJobOffer } from "../services/api/src/modules/checks/job_offer.js";
import { evaluate } from "../packages/risk-engine/src/evaluate.js";
import { defaultConfig } from "../packages/risk-engine/src/config.js";

const fixtures = [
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
  { type: "message", text: "Acme Bank Alert: Your account balance is ₹12,500. Login to view details.", expected: "no_known_warning_found", label: "genuine_balance_alert_2" },
  { type: "message", text: "Your electricity bill of ₹2,450 is due. Pay now to avoid disconnection.", expected: "no_known_warning_found", label: "genuine_bill_due" },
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
  { type: "message", text: "Your account will be suspended in 24 hours. Click here to verify: http://bit.ly/verify", expected: "high_risk", label: "scam_urgent_suspension" },
  { type: "phone", phoneNumber: "+919876543210", expected: "no_known_warning_found", label: "genuine_mobile_1" },
  { type: "phone", phoneNumber: "+919876501111", expected: "no_known_warning_found", label: "genuine_mobile_2" },
  { type: "phone", phoneNumber: "+919876502222", expected: "no_known_warning_found", label: "genuine_mobile_3" },
  { type: "phone", phoneNumber: "+919876503333", expected: "no_known_warning_found", label: "genuine_mobile_4" },
  { type: "phone", phoneNumber: "+919876504444", expected: "no_known_warning_found", label: "genuine_mobile_5" },
  { type: "phone", phoneNumber: "+919876505555", expected: "no_known_warning_found", label: "genuine_mobile_6" },
  { type: "phone", phoneNumber: "1800123456", expected: "suspicious", label: "scam_short_code_1800" },
  { type: "phone", phoneNumber: "+9109876543210", expected: "high_risk", label: "scam_leading_zero" },
  { type: "phone", phoneNumber: "+91987654321012", expected: "suspicious", label: "scam_too_many_digits" },
  { type: "phone", phoneNumber: "1900123456", expected: "suspicious", label: "scam_premium_code" },
  { type: "phone", phoneNumber: "+919999999999", expected: "suspicious", label: "scam_10_digit_suspicious" },
  { type: "phone", phoneNumber: "18001234567", expected: "suspicious", label: "scam_short_code_11digit" },
  { type: "job_offer", text: "We are hiring for Software Engineer at Acme Corp. Send CV to careers@acme.com. Salary: ₹12,00,000 per annum. Interview via Zoom.", expected: "no_known_warning_found", label: "genuine_job_software" },
  { type: "job_offer", text: "Acme Corp is looking for Marketing Manager. Experience: 5 years. Salary: ₹15,00,000. Apply at acme.com/careers.", expected: "no_known_warning_found", label: "genuine_job_manager" },
  { type: "job_offer", text: "Join our team as a Data Analyst. Skills: SQL, Python. Benefits: health insurance, paid time off. Apply below.", expected: "no_known_warning_found", label: "genuine_job_data_analyst" },
  { type: "job_offer", text: "Acme Corp is hiring for Senior Developer. Location: Bangalore. Salary: ₹25,00,000 per annum. Apply at acme.com/jobs.", expected: "no_known_warning_found", label: "genuine_job_senior" },
  { type: "job_offer", text: "We are looking for a Customer Support Representative. Work from office. Salary: ₹3,00,000 per annum. Apply now.", expected: "no_known_warning_found", label: "genuine_job_support" },
  { type: "job_offer", text: "Acme Corp has an opening for a DevOps Engineer. Salary: ₹20,00,000. Skills: Kubernetes, AWS. Interview via Google Meet.", expected: "no_known_warning_found", label: "genuine_job_devops" },
  { type: "job_offer", text: "Pay registration fee of ₹2000 to apply for the job. Join now! Daily payout: ₹3000.", expected: "high_risk", label: "scam_job_registration_fee" },
  { type: "job_offer", text: "Work from home data entry. Salary ₹50 Lakhs per month. Click and earn daily. No experience needed.", expected: "high_risk", label: "scam_job_high_salary" },
  { type: "job_offer", text: "Job opportunity! Interview on WhatsApp only. Send your details to claim. No questions asked.", expected: "suspicious", label: "scam_job_whatsapp" },
  { type: "job_offer", text: "PayPal is hiring immediately. Send your account details to verify and claim your job offer.", expected: "high_risk", label: "scam_job_paypal_impersonation" },
  { type: "job_offer", text: "Invest ₹10000 and earn ₹500 daily from home. Task based work. Join now! No risk.", expected: "high_risk", label: "scam_job_investment" },
  { type: "job_offer", text: "Microsoft hiring data entry operators. Salary ₹10,000 per day. Pay security deposit of ₹500 to start.", expected: "high_risk", label: "scam_job_microsoft_deposit" },
];

console.log("Config:", JSON.stringify(defaultConfig, null, 2));
console.log("\n=== Fixture Trace ===\n");

for (const f of fixtures) {
  let signals;
  if (f.type === "message") signals = analyzeMessage(f.text);
  else if (f.type === "phone") signals = analyzePhone(f.phoneNumber);
  else if (f.type === "job_offer") signals = analyzeJobOffer(f.text);

  const result = evaluate({ signals });
  const score = signals.reduce((acc, s) => {
    let w = defaultConfig.weightings[s.type];
    if (w === undefined) w = 1;
    return acc + w;
  }, 0);

  console.log(`${f.label.padEnd(25)} | exp: ${f.expected.padEnd(20)} | got: ${result.classification.padEnd(20)} | score: ${score} | signals: ${signals.length} | types: ${signals.map(s => `${s.type}(${s.severity})`).join(", ") || "none"}`);
}
