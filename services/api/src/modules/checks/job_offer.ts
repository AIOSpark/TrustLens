import { createSignal } from "./routes.js";

export function analyzeJobOffer(text: string): import("@trustlens/risk-engine").RiskSignal[] {
  const signals: import("@trustlens/risk-engine").RiskSignal[] = [];
  const lower = text.toLowerCase();

  // 1. Credential request patterns
  const credentialRequestPatterns = [
    /\b(?:send|provide|share|give|submit|enter|input)\s+(?:your\s+)?(?:account|details|information|otp|pin|password|cvv|code|bank\s*account|bank\s*details|upi\s*id|email|phone\s*number)\b/i,
    /\b(?:verify|confirm|validate|update|secure|resolve|unlock|reactivate)\s+(?:your\s+)?(?:account|identity|details|otp|pin|password|bank|email|phone)\b/i,
    /\b(?:account|identity|details|otp|pin|password|cvv|code|bank\s*account|bank\s*details|upi\s*id|email|phone\s*number)\s+(?:is|was|will\s+be|has\s+been|are|were|needed|required|requested|verified|confirmed|validated|updated|secured|resolved|unlocked|reactivated)\b/i,
  ];
  for (const pattern of credentialRequestPatterns) {
    if (pattern.test(text)) {
      signals.push(createSignal(
        "credential_request",
        "high",
        "This job offer asks for account details, credentials, or personal information. Legitimate employers do not ask for these through chat or email."
      ));
      break;
    }
  }

  // 2. Fee or deposit requests
  if (/\b(?:pay|transfer|deposit|send|remit)\b/i.test(text) &&
      /(?:fee|deposit|registration|processing|security|training|advance|refund|insurance|stamp|legal|documentation|join|start|apply)\b/i.test(text)) {
    signals.push(createSignal(
      "payment_pressure",
      "high",
      "This job offer asks you to pay or transfer money. Legitimate employers do not ask candidates to pay fees, deposits, or advances."
    ));
  }

  // 2. Registration charge
  if (/\bregistration\s+(?:fee|charge|cost|amount|payment|deposit)\b/i.test(text) ||
      /\bpay\s+registration\b/i.test(text) ||
      /\bfe\s+to\s+(?:join|register|apply|start|begin)\b/i.test(text)) {
    signals.push(createSignal(
      "recruitment_fee",
      "high",
      "This job offer asks for a registration or joining fee. This is a common scam pattern. Real employers pay you, not the other way around."
    ));
  }

  // 3. Salary far above the role
  if (/\b(?:salary|pay|income|earnings|compensation)\s*[:\s]*(?:₹|inr)?\s*\d{1,2}(?:\s*\d{3})*(?:\s* Lakhs|Lakhs|\s* Lakh|\s* lacs|\s* lac|\s* LPA|\s* k|\s* thousand|\s* per\s* month|\s* pm|\s* per\s* annum|\s* pa)\b/i.test(text)) {
    if (/\b(?:data\s*entry|typing|clicking|posting|liking|sharing|survey|form\s*filling|reshipping|w antimonetization|watch\s*and\s*earn|click\s*and\s*earn)\b/i.test(text)) {
      signals.push(createSignal(
        "unexpected_payment_request",
        "high",
        "This offers a high salary for simple work like data entry, clicking, or watching. This is a common fake offer."
      ));
    }
  }

  // 3a. Threat-based job offers (police, court, cyber crime threats)
  const threatPattern = /\\b(?:police|cyber\\s+crime|court|station\\s+house\\s+officer|s\\s+officer|si\\s+|inspector|sub\\s+inspector|senior\\s+police\\s+officer|police\\s+station|police\\s+control\\s+room|police\\s+tower|police\\s+helpline|police\\s+emergency|police\\s+force|police\\s+department|police\\s+service|police\\s+authority|police\\s+officer|police\\s+officers|police\\s+team|police\\s+party|police\\s+people|police\\s+personnel|police\\s+staff|police\\s+men|police\\s+women|police\\s+officials|police\\s+person|police\\s+persons|police\\s+employee|police\\s+employees|police\\s+servant|police\\s+servants|police\\s+constable|police\\s+constables|police\\s+head\\s+constable|police\\s+head\\s+constables|police\\s+assistant\\s+sub\\s+inspector|police\\s+assistant\\s+sub\\s+inspectors|police\\s+assistant\\s+sub\\s+inspector\\s+trainee|police\\s+assistant\\s+sub\\s+inspector\\s+trainees|police\\s+sub\\s+inspector\\s+officer|police\\s+sub\\s+inspector\\s+officers|police\\s+sub\\s+inspector\\s+officer\\s+trainee|police\\s+sub\\s+inspector\\s+officer\\s+trainees|digital\\s+(?:arrest|threat|case|FIR|complaint|action|proceed|investigation|summon|order|direction|intimation|notice|warning|alert|notification|message|information|detail|contact|reach|call|whatsapp))\\b/i;
  if (threatPattern.test(text)) {
    signals.push(createSignal(
      "urgent_account_claim",
      "high",
      "This message threatens police or legal action to pressure you. Scammers use fear of police or court action. Verify through official police or court channels."
    ));
  }

  // 4. Work-from-home with daily payouts
  if (/\b(?:work\s*from\s*home|wfh|remote|home\s*based)\b/i.test(text) &&
      /\b(?:daily|every\s*day|per\s*day|each\s*day)\s*(?:payout|payouts|payment|earn|income|deposit|transfer)/i.test(text)) {
    signals.push(createSignal(
      "payment_pressure",
      "high",
      "This offers daily payouts for work from home. High daily returns for simple work are a common scam pattern. Verify the company through official channels."
    ));
  }

  // 4a. Job offer with daily payout promises (even without explicit work-from-home mention)
  if (/\b(?:daily|every\s*day|per\s*day|each\s*day)\s*(?:payout|payouts|payment|earn|income|deposit|transfer)\b/i.test(text) &&
      /\b(?:job|opportunity|position|role|work|task|selection|chosen|selected|shortlisted|interviewed|hired|recruited)\b/i.test(text)) {
    signals.push(createSignal(
      "payment_pressure",
      "high",
      "This job offer promises daily payouts. High daily returns for simple work are a common scam pattern. Verify the company through official channels."
    ));
  }

  // 5. Interview only on chat apps
  if (/\b(?:whatsapp|telegram|signal|wechat|line|instagram|facebook\s*messenger)\b/i.test(text) &&
      /\b(?:interview|join|contact|chat|connect|get\s*in\s*touch|start|message|add\s*me)\b/i.test(text)) {
    signals.push(createSignal(
      "suspicious_contact",
      "medium",
      "This interview is only on a chat app. Legitimate companies use email or phone calls for interviews. Be cautious."
    ));
  }

  // 6. No company identity or fake identity
  const hasGenericGreeting = /^(?:hi\s*there|hello|dear\s*candidate|dear\s*applicant|dear\s*friend|hey|hi|gm|ga)/i.test(text);
  // A company name typically has at least two capitalised words (e.g., "Acme Corp", "PayPal Inc")
  // Single capitalised words like "Hi", "Hello" are greetings, not company names
  const hasCompanyName = /[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+/.test(text.replace(/[0-9$€£¥₹]/g, ""));
  if (hasGenericGreeting && !hasCompanyName) {
    signals.push(createSignal(
      "generic_sender",
      "medium",
      "This message does not mention a specific company name. Scammers often use generic greetings to target many people at once."
    ));
  }

  // 7. Task or investment mixing with the job
  if (/\b(?:task|assignment|project|work|job|opportunity|role|position)\b/i.test(text) &&
      /\b(?:invest|investment|deposit|fund|capital|scheme|plan|matrix|slot|gaming|casino|card|pack|lottery|satta)\b/i.test(text)) {
    signals.push(createSignal(
      "unexpected_payment_request",
      "high",
      "This mixes a job or task with an investment, deposit, or payment. Real jobs do not require you to invest money to earn money."
    ));
  }

  // 8. Check for lookalike company names in hiring context
  const companyHiringPatterns = [
    /paypal\s+(?:is\s+hiring|has\s+selected|has\s+chosen|has\s+picked|has\s+filled|has\s+opened|has\s+announced|has\s+confirmed|has\s+approved|has\s+accepted|has\s+cleared|has\s+passed|has\s+given\s+you|has\s+given\s+you\s+a\s+jobs|we\s+are\s+hiring|we\s+are\s+recruiting|jobs|opportunities|hiring|recruiting)/i,
    /amazon\s+(?:is\s+hiring|has\s+selected|has\s+chosen|has\s+picked|has\s+filled|has\s+opened|has\s+announced|has\s+confirmed|has\s+approved|has\s+accepted|has\s+cleared|has\s+passed|has\s+given\s+you|has\s+given\s+you\s+a\s+jobs|we\s+are\s+hiring|we\s+are\s+recruiting|jobs|opportunities|hiring|recruiting)/i,
    /google\s+(?:is\s+hiring|has\s+selected|has\s+chosen|has\s+picked|has\s+filled|has\s+opened|has\s+announced|has\s+confirmed|has\s+approved|has\s+accepted|has\s+cleared|has\s+passed|has\s+given\s+you|has\s+given\s+you\s+a\s+jobs|we\s+are\s+hiring|we\s+are\s+recruiting|jobs|opportunities|hiring|recruiting)/i,
    /microsoft\s+(?:is\s+hiring|has\s+selected|has\s+chosen|has\s+picked|has\s+filled|has\s+opened|has\s+announced|has\s+confirmed|has\s+approved|has\s+accepted|has\s+cleared|has\s+passed|has\s+given\s+you|has\s+given\s+you\s+a\s+jobs|we\s+are\s+hiring|we\s+are\s+recruiting|jobs|opportunities|hiring|recruiting)/i,
  ];
  for (const pattern of companyHiringPatterns) {
    if (pattern.test(text)) {
      signals.push(createSignal(
        "domain_impersonation",
        "high",
        "This message claims to be hiring from a well-known company but the pattern looks suspicious. Verify through the company's official website."
      ));
      break;
    }
  }

  return signals;
}

function isLegitimateCompanyMention(text: string, company: string): boolean {
  // A legitimate mention would include the company name in a context like
  // "at Company", "Company is hiring", "Company careers", "Company.com", "Company Jobs", etc.
  // But NOT if it's just a skills mention like "Skills: AWS, Kubernetes"
  const escaped = company.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  
  // Check if it's a skills/experience mention (which is legitimate but not hiring)
  const skillsContext = new RegExp(
    `\\b(?:skills|knowledge|experience|proficient|expert|working\\s+with|familiar\\s+with|used\\s+with|used\\s+for|using\\s+${escaped}|used\\s+${escaped}|experience\\s+with\\s+${escaped}|knowledge\\s+of\\s+${escaped}|proficient\\s+in\\s+${escaped}|expert\\s+in\\s+${escaped})\\b`,
    "i"
  );
  if (skillsContext.test(text)) {
    return false;
  }
  
  const companyRegex = new RegExp(
    `\\b(?:at|from|with|by|for|${escaped}\\.\\w+|${escaped}\\s+(?:is\\s+)?(?:hiring|recruiting|careers|jobs|opportunity|opening|looking|team)|${escaped}\\s+careers|${escaped}\\s*\\(|${escaped}\\s+is\\s+hiring)\\b`,
    "i"
  );
  return companyRegex.test(text);
}
