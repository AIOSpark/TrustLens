import { evaluate, type RiskSignal, type RiskResult } from "@trustlens/risk-engine";
import { createMessageSignal as createSignal, SIGNAL_SOURCES, SIGNAL_EXPLANATIONS } from "./helpers.js";

// NOTE: createSignal is the risk-engine's createSignal, re-exported through helpers.js as createMessageSignal

export function analyzeMessage(text: string): RiskSignal[] {
  const signals: RiskSignal[] = [];
  const lower = text.toLowerCase();

  // 1. Credential request patterns — short, high-precision
  const credentialPatterns = [
    /\b(?:enter|provide|share|give|submit|input)\s+(?:your\s+)?(?:otp|pin|password|cvv|code|details)\b/i,
    /\b(?:confirm|verify|validate)\s+(?:your\s+)?(?:account|identity|details|otp|pin|password)\b/i,
    /\b(?:your|the|my)\s+(?:otp|pin|password|cvv|code|details)\s+(?:is|was|will\s+be|has\s+been|are|were)\b/i,
  ];

  for (const pattern of credentialPatterns) {
    if (pattern.test(text)) {
      signals.push(createSignal(
        "credential_request",
        "high",
        "The message asks for credentials such as an OTP, PIN, password, or CVV. Legitimate organizations never ask for these through messages."
      ));
      break;
    }
  }

  // 2. Payment pressure / urgency patterns
  // Exclude genuine utility bill reminders, but NOT scam ones (which have links + urgent payment requests)
  const isUtilityBillReminder = /\b(?:electricity|power|water|property\s+tax|house\s+tax|building\s+tax|municipal\s+tax|discom|upvod|mpvcl|tsp|bses|reliance\s+energy|tata\s+power|adani\s+electricity|eb\s+|electricity\s+board|power\s+distribution|distribution\s+company)\s+(?:bill|billing|billed|dues|due|payment|pay|paid|unpaid|overdue|outstanding|arrears|balance|last\s+date|final\s+notice|disconnection|supply\s+cut|power\s+cut|load\s+shedding|restoration|reconnection|security|penalty|late\s+fee|interest|charge|surcharge|adjustment|subsidy|leakage|meter\s+reading|meter\s+replacement|connection|new\s+connection|name\s+change|address|plan|load|reading|consumption|units|kw|kwh)/i.test(text);
  const hasPaymentLink = /\b(?:http|https|www|bit\.ly|tinyurl|short|link|url|website|site|pay\s*now|pay\s*here|click\s*here|pay\s*to\s+(?:avoid|prevent|stop|escape|remove|clear|release|deliver|ship|sending|process|clear|unlock|activate|start|begin|join|apply|claim|receive|withdraw|redeem|deposit|bank|account|wallet|card|pass|continue|proceed|advance|move|forward|complete|finish|end|close|done|go|come|arrive|reach|enter|exit|open|lock|unlock|enable|disable|turn\s+on|turn\s+off|start\s+over|restart|reset|refresh|update|upgrade|downgrade|install|uninstall|delete|remove|add|create|edit|modify|change|replace|substitute|swap|exchange|return|refund|reverse|cancel|terminate|stop|pause|resume))\b/i.test(text);

  // Patterns that indicate payment pressure - but exclude legitimate transaction notifications
  // Check for genuine transaction completion or collect request notifications
  const isTransactionComplete = /\b(?:your\s+(?:transaction|payment|transfer|refund|upi|UPI)\s+(?:of|for|from|to|is|was|has\s+been|has\s+completed|has\s+been\s+completed|is\s+complete|is\s+completed|completed|successful|has\s+been\s+successful|is\s+successful)|collect\s+request\s+(?:of|from|has\s+been|is|to\s+collect))\b/i.test(text);
  const hasUrgencyInTransaction = /\b(?:pay|transfer|deposit|send|remit|click|link|here|url|verify|secure|update|confirm|provide|share|enter|submit|accept|decline)\s+(?:now|immediately|today|within|urgently|at\s+once|to\s+(?:avoid|prevent|stop|escape|remove|clear|release|deliver|ship|sending|process|clear|unlock|activate|start|begin|join|apply|claim|receive|withdraw|redeem|deposit|bank|account|wallet|card|pass|continue|proceed|advance|move|forward|complete|finish|end|close|done|go|come|arrive|reach|enter|exit|open|lock|unlock|enable|disable|turn\s+on|turn\s+off|start\s+over|restart|reset|refresh|update|upgrade|downgrade|install|uninstall|delete|remove|add|create|edit|modify|change|replace|substitute|swap|exchange|return|refund|reverse|cancel|terminate|stop|pause|resume))\b/i.test(text);
  const isLegitimateTransactionNotification = isTransactionComplete && !hasUrgencyInTransaction;

  const paymentPressurePatterns = [
    /\b(?:immediate|urgent|asap|now|within\s+\d+\s+(?:minute|hour|day)|fast|quickly)\s+(?:action|response|payment|transfer|deposit|confirmation)\b/i,
    /\b(?:your\s+(?:account|access|service|benefit|refund|visa|wallet)\s+(?:will\s+be|is\s+about\s+to\s+be|has\s+been)\s+(?:blocked|limited|restricted|suspended|terminated|cancelled|closed|flagged|held|locked))\b/i,
    /\b(?:failure\s+to\s+(?:pay|verify|confirm|update|respond)|missed\s+(?:payment|deadline)|overdue|outstanding\s+balance)\b/i,
    /\b(?:pay|transfer|deposit|send|remit)\s+(?:now|immediately|today|within|urgently|at\s+once)\b/i,
    /\b(?:payment|transfer|transaction)\s+(?:pending|on\s+hold|delayed|incomplete|awaiting|required)\b/i,
  ];

  // Check if this is a legitimate transaction completion notification
  const isLegitimateTransactionCompletion = /\b(?:your\s+(?:transaction|payment|transfer|refund|upi|UPI)\s+(?:of|for|from|to|is|was|has\s+been|has\s+completed|has\s+been\s+completed|is\s+complete|is\s+completed|completed|successful|has\s+been\s+successful|is\s+successful))\s+(?:complete|completed|successful|success|processed|done|received|accepted|confirmed|finished|finalized|settled|credited|debited|reversed|adjusted|refunded|released|adjusted)\b/i.test(text);

  for (const pattern of paymentPressurePatterns) {
    if (pattern.test(text) && !(isUtilityBillReminder && !hasPaymentLink) && !isLegitimateTransactionCompletion) {
      signals.push(createSignal(
        "payment_pressure",
        "high",
        "The message creates pressure to act quickly or threatens account consequences. Scammers use urgency and fear to bypass careful thinking."
      ));
      break;
    }
  }

  // 2a. Fake job offer with registration fee (part-time job selection + pay registration)
  const fakeJobWithFeePattern = /\b(?:selected|chosen|picked|shortlisted|interviewed|hired|recruited|given\s+a\s+jobs|given\s+the\s+opportunity|opportunity\s+for)\b/i.test(text) &&
    /\b(?:pay|transfer|deposit|send|remit|fee|registration|charge|amount|security|processing|advance|training)\b/i.test(text) &&
    /\b(?:part[-\s]?time|work\s*from\s*home|wfh|data\s*entry|typing|clicking|posting|survey|form\s*filling|reshipping|watch\s*and\s*earn|click\s*and\s*earn|telegram|whatsapp)\b/i.test(text);
  if (fakeJobWithFeePattern) {
    signals.push(createSignal(
      "recruitment_fee",
      "high",
      "This message claims you have been selected for a job but asks you to pay a fee or deposit to start. Legitimate employers pay you, not the other way around."
    ));
  }

  // 2b. Fake work-from-home job with daily earnings promise (no fee but still a scam)
  const fakeWfhDailyEarningsPattern = /\b(?:work\s*from\s*home|wfh|work\s*at\s*home|from\s*home)\b/i.test(text) &&
    /\b(?:earn|earning|income|daily|payout|salary|wage|pay|payment|reward|commission)\s*\d+|₹\d+|[\d,]+\s*(?:per\s*day|daily|every\s*day|each\s*day|per\s*month|monthly)\b/i.test(text) &&
    /\b(?:no\s*experience|no\s*investment|no\s*skills|no\s*qualification|easy|simple|join\s*now|join\s*our|join\s*this|start\s*today|begin\s*today|sign\s*up|register|whatsapp|telegram)\b/i.test(text);
  if (fakeWfhDailyEarningsPattern) {
    signals.push(createSignal(
      "recruitment_fee",
      "high",
      "This message promotes a work-from-home opportunity with high daily earnings and no experience needed. These are often scams that ask for money later."
    ));
  }

  // 3. Urgent account claim patterns
  const accountClaimPatterns = [
    /\b(?:your\s+(?:account|profile|membership|subscription|service|access)\s+(?:will\s+be|is\s+about\s+to\s+be|has\s+been)\s+(?:blocked|limited|restricted|suspended|terminated|cancelled|closed))\b/i,
    /\b(?:immediate|urgent)\s+(?:action|attention|response|confirmation|verification)\s+(?:required|needed|requested)\b/i,
  ];

  for (const pattern of accountClaimPatterns) {
    if (pattern.test(text)) {
      signals.push(createSignal(
        "urgent_account_claim",
        "high",
        "The message claims your account or service will be affected unless you act immediately. This is a common fraud pattern to create panic."
      ));
      break;
    }
  }

  // 4a. Prize/winning scam patterns
  const prizePatterns = [
    /\b(?:won|wining|selected|chosen|lucky)\s+(?:prize|reward|amount|lottery|draw|cash|grant|scholarship)\b/i,
    /\b(?:claim|redeem|collect|withdraw)\s+(?:now|your\s+prize|your\s+reward|the\s+amount)\b/i,
    /\b(?:processing\s+fee|nominal\s+fee|token\s+fee|advance\s+fee|deposit\s+to\s+(?:claim|receive|withdraw))\b/i,
  ];
  for (const pattern of prizePatterns) {
    if (pattern.test(text)) {
      signals.push(createSignal(
        "payment_pressure",
        "high",
        "This message claims you have won a prize but asks for a fee or deposit to claim it. Legitimate prizes do not require you to pay to receive them."
      ));
      break;
    }
  }

  // 4b. Fake government/agency threat patterns
  const governmentThreatPatterns = [
    /\b(?:aadhaar|pan|ration\s+card|driver\s+licence|passport|voter\s+id|epic\s+card|election\s+card)\s+(?:has\s+been|is\s+being|will\s+be|is\s+going\s+to\s+be|deactivated|suspended|blocked|cancelled|expired|revoked|terminated|invalid|rejected|flagged|blacklisted|banned|locked|sealed|added\s+to\s+the\s+list)\b/i,
    /\b(?:police|cyber\s+crime|city\s+police|thana|station\s+house\s+officer|s\s+officer|si\s+| inspector| sub\s+inspector| senior\s+police\s+officer| police\s+station| police\s+control\s+room| police\s+tower| police\s+helpline| police\s+emergency| police\s+force| police\s+department| police\s+service| police\s+authority| police\s+officer| police\s+officers| police\s+team| police\s+party| police\s+people| police\s+personnel| police\s+staff| police\s+men| police\s+women| police\s+ officials| police\s+ person| police\s+ persons| police\s+ employee| police\s+ employees| police\s+ servant| police\s+ servants| police\s+ constable| police\s+ constables| police\s+ head\s+ constable| police\s+ head\s+ constables| police\s+ assistant\s+ sub\s+ inspector| police\s+ assistant\s+ sub\s+ inspectors| police\s+ assistant\s+ sub\s+ inspector\s+ trainee| police\s+ assistant\s+ sub\s+ inspector\s+ trainees| police\s+ sub\s+ inspector\s+ officer| police\s+ sub\s+ inspector\s+ officers| police\s+ sub\s+ inspector\s+ officer\s+ trainee| police\s+ sub\s+ inspector\s+ officer\s+ trainees)\s+(?:has\s+been\s+informed|has\s+been\s+notified|has\s+been\s+alerted|has\s+been\s+given\s+your\s+details|is\s+on\s+their\s+way|coming\s+to\s+your\s+address|will\s+visit|will\s+arrest|will\s+summon|will\s+detain|will\s+question|investigation\s+has\s+started|case\s+has\s+been\s+registered)\b/i,
    /\b(?:tax|income\s+tax|property\s+tax|gst|excise|customs|irbs|income\s+tax\s+department)\s+(?:unpaid|overdue|due|outstanding|liability|debt|penalty|fine|challan|receipt|notice|demand|assessment|scrutiny|defaulter|deficiency|shortfall|evasion|fraud|fake|blacklist|surrender|seizure|attachment|recovery|arrest|warrant|summons|notice\s+to\s+show\s+cause|call\s+document|appearance\s+in\s+court)\b/i,
    /\b(?:court|cjustice|court\s+of\s+law|court\s+of\s+justice|magistrate|sessions\s+court|high\s+court|supreme\s+court|civil\s+court|criminal\s+court|district\s+court|sessions\s+judge|city\s+magistrate|chief\s+justice|justice\s+of\s+the\s+peace)\s+(?:summons|notice|warrant|order|hearing|case|appearance|fine|penalt|imprisonment|jail|bail|bond|surety)\b/i,
  ];
  for (const pattern of governmentThreatPatterns) {
    if (pattern.test(text)) {
      signals.push(createSignal(
        "urgent_account_claim",
        "high",
        "This message threatens action by a government authority. Scammers use fear of legal action to pressure you. Verify through official government channels."
      ));
      break;
    }
  }

  // 4c. Fake UPI/bank refund scam patterns
  const bankScamPatterns = [
    /\b(?:upi|unified\s+payments\s+interface|npci|rupee\s+interchange|speed\s+transaction|collect\s+request|request\s+to\s+collect|collect\s+money|amount\s+collected|collected\s+successfully|transaction\s+reversed|refund\s+of|refund\s+processed|refund\s+awaiting|refund\s+pending|refund\s+failed|refund\s+completed|refund\s+released|refund\s+adjustment|amount\s+adjusted|transaction\s+adjusted|account\s+debited|account\s+credited|wrong\s+number\s+of\s+notes|extra\s+amount\s+credited|extra\s+money\s+received|unintentional\s+transfer|by\s+mistake\s+transferred|transfer\s+by\s+mistake|accidental\s+transfer|please\s+return|kindly\s+return|requested\s+you\s+to\s+return|asked\s+you\s+to\s+return|please\s+reverse|kindly\s+reverse|reverse\s+the\s+transaction|reversal\s+of|refund\s+reversal|transaction\s+reversal|make\s+a\s+new\s+transaction|make\s+the\s+payment\s+again|retry\s+the\s+transaction)\b/i,
    /\b(?:extra\s+money|extra\s+amount|credited\s+by\s+mistake|transferred\s+by\s+mistake|wrong\s+number\s+of\s+notes|please\s+return|kindly\s+return|requested\s+you\s+to\s+return|asked\s+you\s+to\s+return|please\s+reverse|kindly\s+reverse|reverse\s+the\s+transaction|reversal\s+of|refund\s+reversal|transaction\s+reversal|make\s+a\s+new\s+transaction|make\s+the\s+payment\s+again|retry\s+the\s+transaction)\b/i,
  ];
  for (const pattern of bankScamPatterns) {
    if (pattern.test(text)) {
      signals.push(createSignal(
        "payment_pressure",
        "high",
        "This message contains UPI or bank-related scam patterns. Be cautious and verify through your bank's official app or website."
      ));
      break;
    }
  }

  // 4d. Friend/family emergency impersonation (short messages asking for money)
  const emergencyImpersonationPatterns = [
    /\b(?:hi\s+friend|hi\s+mom|hi\s+dad|hi\s+bro|hi\s+sister|hello\s+friend|hello\s+mom|hello\s+dad|dear\s+friend|dear\s+mom|dear\s+dad)\b/i,
    /\b(?:in\s+trouble|emergency|urgent|help\s+me|need\s+money|send\s+money|can't\s+talk|phone\s+broken|phone\s+lost|new\s+number|this\s+number|contact\s+me|reach\s+me|please\s+help|please\s+send|please\s+transfer|please\s+reverse|please\s+return|kindly\s+return|kindly\s+transfer|kindly\s+send|kindly\s+help|kindly\s+reverse)\b/i,
  ];
  for (const pattern of emergencyImpersonationPatterns) {
    if (pattern.test(text) && text.length < 200) {
      signals.push(createSignal(
        "suspicious_contact",
        "high",
        "This message looks like a friend or family emergency asking for money. Verify through a call or known contact before sending money."
      ));
      break;
    }
  }

  // 4f. Matrimony/romance scam opener patterns
  const matrimonyScamPatterns = [
    /\b(?:saw\s+your\s+profile|found\s+your\s+profile|interest(ed|ed\s+in)\s+you|want\s+to\s+get\s+to\s+know\s+you|would\s+like\s+to\s+chat|be\s+friends|marry\s+a\s+nice\s+[a-z]+\s+girl|marry\s+a\s+nice\s+[a-z]+\s+man|looking\s+for\s+a\s+life\s+partner|matrimony|shaadi|wedding|bride|groom|life\s+partner)\b/i,
    /\b(?:whatsapp|wechat|line|telegram|signal|instagram|facebook|twitter|linkedin)\b/i,
  ];
  for (const pattern of matrimonyScamPatterns) {
    if (pattern.test(text) && /\b(?:whatsapp|wechat|line|telegram|signal|instagram|facebook|twitter|linkedin)\b/i.test(text)) {
      signals.push(createSignal(
        "suspicious_contact",
        "high",
        "This message looks like a matrimony or romance scam opener. Verify the person through official channels before sharing personal details."
      ));
      break;
    }
  }

  // 4g. Loan app scam patterns (download app + daily interest)
  if (/\b(?:loan|advance|cash|credit|finance|borrow|money|fund|loan\s+app|loan\s+application)\b/i.test(text) &&
      /\b(?:download|install|app|application|click\s+here|link|url|website)\b/i.test(text) &&
      /\b(?:daily|per\s+day|per\s+week|interest|rate|fee|charge|processing|approval|instant|quick|fast|immediate|now|today|within|urgent|asap)\b/i.test(text)) {
    signals.push(createSignal(
      "payment_pressure",
      "high",
      "This message promotes a loan app with high daily interest rates. Be cautious of loan apps that promise quick money with high interest."
    ));
  }

  // 4e. Fake courier/customs/delivery scam patterns
  if (/\b(?:courier|customs|delivery|shipment|parcel|package|logistics|shipping)\b/i.test(text) &&
      /\b(?:stuck|held|delayed|held\s+up|held\s+at|held\s+for|held\s+until|held\s+due|held\s+because|incomplete|awaiting|pending|held|held\s+in|held\s+with|held\s+without|held\s+after|held\s+before|held\s+during|held\s+while|held\s+when|held\s+where|held\s+why|held\s+how|held\s+what|held\s+who|held\s+which|held\s+whose|held\s+whether|held\s+whom|held\s+on|held\s+to|held\s+by|held\s+from|held\s+with|held\s+without|held\s+after|held\s+before|held\s+during|held\s+while|held\s+when|held\s+where|held\s+why|held\s+how|held\s+what|held\s+who|held\s+which|held\s+whose|held\s+whether|held\s+whom)\b/i.test(text) &&
      /\b(?:pay|nominal|token|processing|release|deliver|ship|sending|process|clear|unlock|activate|start|begin|join|apply|claim|receive|withdraw|redeem|deposit|bank|account|wallet|card|pass|continue|proceed|advance|move|forward|complete|finish|end|close|done|go|come|arrive|reach|enter|exit|open|lock|unlock|enable|disable|turn\s+on|turn\s+off|start\s+over|restart|reset|refresh|update|upgrade|downgrade|install|uninstall|delete|remove|add|create|edit|modify|change|replace|substitute|swap|exchange|return|refund|reverse|cancel|terminate|stop|pause|resume)\b/i.test(text)) {
    signals.push(createSignal(
      "payment_pressure",
      "high",
      "This message claims a courier, customs or delivery issue and asks you to pay to release it. Legitimate deliveries do not require you to pay unexpected fees."
    ));
  }

  // 3a. Fake bank security alert with link (unauthorized activity + click to secure)
  const fakeBankSecurityPattern = /\b(?:unauthorized|illegal|suspicious|unusual|unexpected|fraud|compromised|hacked|breach|security\s+alert|security\s+issue|security\s+concern|account\s+breach|account\s+compromise|account\s+hacked|account\s+frozen|account\s+locked|account\s+disabled|account\s+suspended|account\s+restricted|account\s+limited|account\s+blocked|account\s+terminated|account\s+closed|account\s+deleted|account\s+removed|account\s+disabled|account\s+paused|account\s+deactivated|account\s+flagged|account\s+investigated|account\s+reviewed|account\s+frozen|account\s+restricted|account\s+limited|account\s+terminated|account\s+cancelled|account\s+closed|account\s+suspended|account\s+locked|account\s+deleted|account\s+removed|account\s+disabled|account\s+paused|account\s+deactivated|account\s+flagged|account\s+investigated|account\s+reviewed|account\s+frozen|account\s+restricted|account\s+limited|account\s+terminated|account\s+cancelled|account\s+closed|account\s+suspended|account\s+locked|account\s+deleted|account\s+removed|account\s+disabled|account\s+paused|account\s+deactivated|account\s+flagged|account\s+investigated|account\s+reviewed)\b/i.test(text) &&
    /\b(?:click|link|here|url|website|site|banking|netbanking|online|app|login|verify|secure|confirm|update|protect|safeguard|resolve|unlock|reactivate|restore|fix| rectify|correct|rectify|correct|fix| resolve| restore| recover| retrieve| recover| recover)\b/i.test(text) &&
    /\b(?:http|https|www|bit\.ly|tinyurl|short|link|url|website|site)/i.test(text);
  if (fakeBankSecurityPattern) {
    signals.push(createSignal(
      "credential_request",
      "high",
      "This message claims your account has a security issue and asks you to click a link to verify or secure it. Legitimate banks never ask you to click a link to verify your account."
    ));
  }

  // 5. Suspicious contact patterns - but exclude family group messages and legitimate KYC notices
  const isFamilyGroupMessage = /\b(?:family\s+group|family\s+chat|family\s+whatsapp)\b/i.test(text);
  const isLegitimateKYCNotice = /\b(?:official\s+website|visit\s+our\s+website|www\.[a-z0-9-]+\.(?:co\.in|com|org)|update\s+your\s+kyc|please\s+update\s+kyc|kyc\s+update|kyc\s+documents|kyc\s+is\s+expiring|kyc\s+expiring|kyc\s+due|kyc\s+reminder)\b/i.test(text) &&
    !/\b(?:pay|transfer|deposit|send|remit|click|link|here|url|verify|secure|provide|share|enter|submit)\s+(?:now|immediately|today|within|urgently|at\s+once)\b/i.test(text);

  const suspiciousContactPatterns = [
    /\b(?:call|ring|missed|failed|callback|voicemail)\b/i,
    /\b(?:add\s+me|add\s+us)\s+(?:on|to)\s+(?:whatsapp|wechat|line|telegram|signal|instagram|facebook|twitter|linkedin)\b/i,
    /\b(?:name\s+is|my\s+name\s+is|i\s+am)\s+(?:a\s+)?(?:representative|agent|executive|manager|director|official|employee|staff)\b/i,
    /\b(?:please|kindly)\s+(?:confirm|verify|update|provide|share|enter|submit|send|transfer|pay|deposit|click|download)\b/i,
  ];

  for (const pattern of suspiciousContactPatterns) {
    if (pattern.test(text) && !isFamilyGroupMessage && !isLegitimateKYCNotice) {
      signals.push(createSignal(
        "suspicious_contact",
        "medium",
        "The message contains patterns common in impersonation or unsolicited contact. Verify the sender through an official channel before acting."
      ));
      break;
    }
  }

  // 5. Lookalike domain patterns (if URLs are in the message)
  const urlPattern = /https?:\/\/[^\s]+/gi;
  let urlMatch;
  while ((urlMatch = urlPattern.exec(text)) !== null) {
    try {
      const url = urlMatch[0];
      const parsed = new URL(url);
      const hostname = parsed.hostname.toLowerCase();

      // Check for known domain impersonation
      const knownDomains = [
        "paypal.com", "amazon.com", "google.com", "apple.com",
        "microsoft.com", "facebook.com", "instagram.com", "whatsapp.com",
        "sbi.co.in", "pnb.co.in", "icicibank.com", "hdfcbank.com",
        "kotak.com", "axisbank.com", "indusind.com", "yesbank.in",
        "paytm.com", "phonepe.com", " amazonpay.com", "upi.id",
      ];
      for (const known of knownDomains) {
        if (hostname.includes(known) && hostname !== known) {
          signals.push(createSignal(
            "domain_impersonation",
            "high",
            `The domain "${hostname}" resembles "${known}" but is not the official domain.`
          ));
          break;
        }
      }

      // Check for lookalike patterns - flag domains with numbers or suspicious hyphen patterns
      // But allow legitimate domains like acme-bank.co.in (hyphen with legitimate TLD)
      const hasHyphen = /-/.test(hostname);
      const hasNumber = /[0-9]/.test(hostname);
      
      // Domains with numbers are always suspicious
      if (hasNumber) {
        signals.push(createSignal(
          "lookalike_domain",
          "medium",
          `The domain "${hostname}" contains numbers that may indicate a lookalike domain.`
        ));
      }
      // Domains with hyphens - check if it looks legitimate
      else if (hasHyphen) {
        // Legitimate hyphenated domains usually have the brand name first (e.g., acme-bank.co.in)
        // Scam domains often have action words or too many words (e.g., sbi-kyc-update.net)
        const parts = hostname.split('-');
        if (parts.length > 2) {
          // More than 2 parts is suspicious (e.g., sbi-kyc-update has 3 parts)
          signals.push(createSignal(
            "lookalike_domain",
            "medium",
            `The domain "${hostname}" has multiple hyphens that may indicate a lookalike domain.`
          ));
        }
        // Also check if the TLD looks suspicious
        else if (!/\.(co\.in|com|org|net|gov\.in|gov\.uk|ac\.in|edu\.in|nic\.in)$/.test(hostname)) {
          signals.push(createSignal(
            "lookalike_domain",
            "medium",
            `The domain "${hostname}" has an unusual TLD that may indicate a lookalike domain.`
          ));
        }
      }
    } catch {
      // Invalid URL, skip
    }
  }

  return signals;
}

export function evaluateMessage(text: string): RiskResult {
  const signals = analyzeMessage(text);
  return evaluate({ signals });
}
