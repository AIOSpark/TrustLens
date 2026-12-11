import { analyzePhone } from "./src/modules/checks/phone.js";
import { evaluate } from "@trustlens/risk-engine";

const phoneNumbers = [
  { num: "1800123456", expected: "suspicious" },
  { num: "+91987654321012", expected: "suspicious" },
  { num: "1900123456", expected: "suspicious" },
  { num: "+919999999999", expected: "suspicious" },
  { num: "18001234567", expected: "suspicious" },
  { num: "1800123", expected: "suspicious" },
];

for (const { num, expected } of phoneNumbers) {
  const signals = analyzePhone(num);
  const result = evaluate({ signals });
  console.log(`Phone: ${num}`);
  console.log(`  Expected: ${expected}`);
  console.log(`  Got: ${result.classification}`);
  console.log(`  Signals:`, signals.map(s => ({
    type: s.type,
    severity: s.severity,
    source: s.source,
    explanation: s.explanation
  })));
  console.log(`  Combined score would be:`, signals.reduce((acc, s) => {
    // Approximate weight calculation
    const weights: Record<string, number> = {
      suspicious_contact: 5,
      // other weights...
    };
    return acc + (weights[s.type] || 1);
  }, 0));
  console.log("---");
}
