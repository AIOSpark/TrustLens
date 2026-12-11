import { createMessageSignal as createSignal, type RiskSignal } from "./helpers.js";
import { evaluate } from "@trustlens/risk-engine";
import { SIGNAL_SOURCES } from "@trustlens/risk-engine";
import { analyzeMessage } from "./message.js";
import { analyzePhone, describePhoneNumber } from "./phone.js";
import { buildUrlSignals, safeFetchUrl } from "./helpers.js";
import { buildSummary } from "./helpers.js";


// UPI URI schemes we recognise. These are the strings a QR can carry.
const UPI_PAY_URI_RE = /^(upi:\/\/|UPI\s*\/?\s*\.?)\s*(pin|intent|collect|payments|pay)\b/i;
const UPI_PAYEE_NAME_RE = /\bto[:\s]+([A-Za-z][A-Za-z0-9 .,&'-]{2,40})\b/i;
const UPI_COLLECT_RE = /\b(collect\s*request|collect\s+money|request\s+to\s+collect|amount\s+to\s+collect|collect\s+from|uber(?:\s*collect)?|paytm|phonepe|google\s*pay|google\s*telemetry|teads|flipkart\s*collect)\b/i;
const UPI_NEW_PAYEE_RE = /\b(?:new\s+contact|add\s+new\s+payee|register\s+new\s+payee|add\s+payee|new\s+payee|unknown\s+payee|payee\s+not\s+listed|payee\s+name\s+not\s+recognised|unrecognised\s+payee|payee\s+not\s+known)\b/i;
const UPI_AMOUNT_RE = /\b(?:₹|INR|inr|\u20b9)\s*(\d{1,9}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?\s*(?:₹|INR|inr|\u20b9))/i;
const UPI_PAY_REQUEST_RE = /\b(?:pay\s+(?:now|this|the\s*amount|using|via)|pay\s+this\s*person|send\s*money|pay\s+to|pay\s*receiver|pay\s*mandate|auto\s*pay|recurring|subscription|emi|loan\s*payment|pay\s*your\s+(?:loan|bill|fee|charge|dues|balance|tax|invoice|order|shipping|handling|courier|delivery|shipping|refund|outstanding|overdue))|/i;

export interface QrParsedResult {
  kind: "upi" | "url" | "phone" | "text";
  detail: string;
}

export function parseQrPayload(payload: string): QrParsedResult {
  const trimmed = payload.trim();
  // URL
  if (/^https?:\/\//i.test(trimmed) || /^(www\.|ftp\.)/i.test(trimmed)) {
    return { kind: "url", detail: trimmed };
  }
  // Phone
  const cleaned = trimmed.replace(/\s+/g, "");
  if (/^\+?\d{7,15}$/.test(cleaned) || /^\+91\d{10}$/.test(cleaned)) {
    return { kind: "phone", detail: trimmed };
  }
  // UPI
  if (UPI_PAY_URI_RE.test(trimmed)) {
    return { kind: "upi", detail: trimmed };
  }
  // Could be a UPI string without the scheme prefix
  if (/\b(?:upi\s*(?:id|pdi|uir|pin|intent|collect|payments|pay)\b|UPI\s*(?:ID|PDI|UIR|PIN|INTENT|COLLECT|PAYMENTS|PAY)\b)/i.test(trimmed)) {
    return { kind: "upi", detail: trimmed };
  }
  return { kind: "text", detail: trimmed };
}

interface QrAnalysisResult {
  type: "qr";
  checkId: string;
  signals: RiskSignal[];
  limitations: string[];
  recommendedActions: string[];
  classification: string;
  confidence: string;
  summary: string;
  detail: string;
}

export async function analyzeQrPayload(payload: string): Promise<QrAnalysisResult> {
  const parsed = parseQrPayload(payload);
  const signals: RiskSignal[] = [];
  const limitations: string[] = [];

  if (parsed.kind === "upi") {
    const upiSignals = analyzeUpiString(parsed.detail);
    signals.push(...upiSignals);
  } else if (parsed.kind === "url") {
    const fetchResult = await safeFetchUrl(parsed.detail);
    if (fetchResult.error) {
      limitations.push(`Could not fetch the URL in the QR code: ${fetchResult.error.message}`);
      signals.push(
        createSignal("qr_url_unreachable", "high", SIGNAL_SOURCES.content_analysis,
          `The QR code holds a URL that could not be fetched. Do not open it until you can verify it through another channel.`
        )
      );
    } else {
      const urlSignals = buildUrlSignals(fetchResult, parsed.detail);
      signals.push(...urlSignals);
    }
  } else if (parsed.kind === "phone") {
    const phoneSignals = analyzePhone(parsed.detail);
    signals.push(...phoneSignals);
  } else {
    // plain text - run the message rules
    const messageSignals = analyzeMessage(parsed.detail);
    signals.push(...messageSignals);
    limitations.push("QR code holds plain text. We ran the message check rules over it.");
  }

  const result = evaluate({ signals });

  const checkId = `check_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const summary = buildSummary(result);

  return {
    type: "qr",
    checkId,
    detail: parsed.detail,
    signals: result.signals.map((s) => ({
      type: s.type,
      severity: s.severity,
      explanation: s.explanation,
      source: s.source,
      sourceReference: s.sourceReference ?? undefined,
      observedAt: s.observedAt ?? new Date().toISOString(),
    })),
    limitations: result.limitations.length > 0 ? result.limitations : limitations,
    recommendedActions: result.recommendedActions,
    classification: result.classification,
    confidence: result.confidence,
    summary,
  };
}

function analyzeUpiString(upiText: string): RiskSignal[] {
  const signals: RiskSignal[] = [];
  const lower = upiText.toLowerCase();

  // payee name
  const nameMatch = lower.match(UPI_PAYEE_NAME_RE);
  const payeeName = nameMatch ? nameMatch[1].trim() : null;

  // collect vs pay
  const isCollect = UPI_COLLECT_RE.test(lower);
  const isPayRequest = UPI_PAY_REQUEST_RE.test(lower);
  const hasAmount = UPI_AMOUNT_RE.test(lower);
  const isNewPayee = UPI_NEW_PAYEE_RE.test(lower);

  // payee name patterns: known payment apps, boss/manager cues, urgency cues
  if (payeeName) {
    const payeeLower = payeeName.toLowerCase();
    const knownLegitPayees = ["paytm", "phonepe", "google pay", "google tez", "amazon pay", "instagram", "whatsapp", "facebook", "uber", "swiggy", "zomato", "flipkart", "myntra", "reliance", "jio", "airtel", "idea", "bsnl", "mtnl", "irctc", "makemytrip", "goibibo", "oyorooms", "ipfconline", "groww", "zerodha", "upstox", "kotak", "hdfc", "icici", " SBI", "axis", "indusind", "paytm money"];
    const legitPayee = knownLegitPayees.some((p) => payeeLower.includes(p.toLowerCase()));
    const bossCue = /\b(boss|manager|team\s*leader|supervisor|head|principal|director|ceo|cfo|chairman|founder|admin|support|authorities|customs|income\s*taxs|it\s*depto|treasury|cash\s*office|accounts|finance|supply\s*chain|vendor|supplier|sales\s*team|hr\s*team|hiring\s*team|recruitment|talent\s*acquisition|job\s*portal|recruiter|agency|consultancy|placement|training|internship|mentor|trainer|coach|guide|mentor\s*name|mentor\s*number|mentor\s*contact)\b/i.test(payeeLower);
    if (!legitPayee && bossCue) {
      signals.push(createSignal("upi_payee_impersonation", "high", SIGNAL_SOURCES.content_analysis,
        `The QR asks you to pay a person or role that is not a known payment app or merchant. Scammers use names like "boss", "manager", "support" or a fake company to ask for UPI payment. Verify the payee through an official channel.`
      ));
    } else if (!legitPayee && isCollect && !isPayRequest) {
      // collect from an unknown source
      signals.push(createSignal("upi_collect_from_unknown", "medium", SIGNAL_SOURCES.content_analysis,
        `The QR asks you to collect money from "${payeeName}". Collect requests can be real, but scammers also use them to trick you into paying. Only accept collect requests from people you know.`
      ));
    } else if (!legitPayee && isPayRequest) {
      signals.push(createSignal("upi_pay_to_unknown", "medium", SIGNAL_SOURCES.content_analysis,
        `The QR asks you to pay "${payeeName}". Verify this payee before paying.`
      ));
    } else if (legitPayee && isCollect && !isPayRequest) {
      // legit payee + collect = still suspicious if the payee is a payment app asking you to collect
      signals.push(createSignal("upi_collect_from_payapp", "low", SIGNAL_SOURCES.content_analysis,
        `The QR shows a collect request from a known payment app or merchant. This can be legitimate, but check that the amount and payee match what you expected.`
      ));
    }
  } else {
    // no payee name: this is a red flag for UPI scams
    if (isCollect || isPayRequest) {
      signals.push(createSignal("upi_no_payee_name", "high", SIGNAL_SOURCES.content_analysis,
        `The QR code asks you to pay or collect money, but it does not name the payee. Scammers often hide the payee name. Do not use this QR until you can see who the money goes to.`
      ));
    }
  }

  // collect request
  if (isCollect && !isPayRequest) {
    // collect request from a named payee - check if payee is new
    if (!payeeName) {
      signals.push(createSignal("upi_collect_no_payee", "high", SIGNAL_SOURCES.content_analysis,
        `The QR code is a collect request with no payee name. Do not accept collect requests with no visible payee.`
      ));
    } else if (isNewPayee) {
      signals.push(createSignal("upi_collect_new_payee", "high", SIGNAL_SOURCES.content_analysis,
        `The QR code is a collect request from a payee that is new or not recognised. Scammers send collect requests from unknown payees. Only accept collect requests from people you know and trust.`
      ));
    } else {
      signals.push(createSignal("upi_collect_request", "low", SIGNAL_SOURCES.content_analysis,
        `The QR code is a collect request. Legitimate collect requests come from known contacts. Verify the payee and amount before accepting.`
      ));
    }
  }

  // pay request
  if (isPayRequest && !isCollect) {
    if (!payeeName) {
      signals.push(createSignal("upi_pay_no_payee", "high", SIGNAL_SOURCES.content_analysis,
        `The QR code asks you to make a payment, but it does not name the payee. Do not pay until you can see who the money goes to.`
      ));
    } else if (isNewPayee) {
      signals.push(createSignal("upi_pay_new_payee", "high", SIGNAL_SOURCES.content_analysis,
        `The QR code asks you to pay a new or unrecognised payee. Scammers often ask you to pay a new payee. Verify the payee before paying.`
      ));
    } else {
      signals.push(createSignal("upi_pay_request", "low", SIGNAL_SOURCES.content_analysis,
        `The QR code asks you to make a payment. Check the payee and amount before paying.`
      ));
    }
  }

  // amount
  if (hasAmount) {
    const amountMatch = lower.match(UPI_AMOUNT_RE);
    if (amountMatch) {
      const amountText = amountMatch[0].trim();
      if (/\b(?:overdraft|loan|emergency|urgent|immediately|now|right\s*now|instant|instantly|instant\s*payment|instant\s*transfer|real\s*time|rtgs|imb|imps|nEFT|neft|rtgs|fast\s*tag|upi\s*light|upi\s*lite|micro\s*atm|aeps|cash\s*back|reward|point|points|miles|loyalty|balance\s*transfer|credit\s*limit|limit\s*increase|increase\s*limit|boost|super\s*charge|double\s*benefit|bonus|offer|discount|deal|deal\s*of\s*the\s*day|flash\s*sale|purchase\s*now|buy\s*now|order\s*now|book\s*now| reserve|reserve\s*now|confirm\s*payment|confirm\s*this|approve|authorise|authorize|accept\s*this|accept\s*payment|accept\s*money|receive\s*money|collect\s*money|receive\s*payment|get\s*this|grab\s*this|claim\s*this|redeem|redeem\s*now|verify|confirm\s*now|verify\s*now|update|update\s*now|change|change\s*now|fix|reset|restart|reconnect|login|log\s*in|sign\s*in|verify\s*otp|confirm\s*otp|enter\s*otp|otp\s*is|otp\s+required|otp\s+needed|otp\s+to|otp\s+for|otp\s+to\s+(?:verify|confirm|authorise|authorize|accept|approve|complete|finish|process|confirm|verify|authorise|authorize|accept|complete|finish|process|confirm|verify))\b/i.test(lower)) {
        signals.push(createSignal("upi_payment_pressure", "high", SIGNAL_SOURCES.content_analysis,
          `The QR code shows an amount (${amountText}) and urgent wording. Scammers use urgency and payment amounts to trick you into paying quickly. Verify the payee and amount before paying.`
        ));
      }
    }
  }

  if (signals.length === 0) {
    signals.push(createSignal("upi_no_risk_signals", "low", SIGNAL_SOURCES.content_analysis,
      `The QR code holds a UPI string. We did not find obvious scam patterns. Verify the payee and amount before paying.`
    ));
  }

  return signals;
}
