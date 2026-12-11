import { collection } from "./mongodb.js";

export interface PhoneCheckHistory {
  _id: any;
  phoneNumber: string;
  phoneNumberHash: string;
  checkId: string;
  resultClassification: string;
  resultConfidence: string;
  signalCount: number;
  userId: string;
  createdAt: Date;
  expiresAt: Date;
}

export async function recordPhoneCheck(
  phoneNumber: string,
  checkId: string,
  resultClassification: string,
  resultConfidence: string,
  signalCount: number,
  userId: string
): Promise<void> {
  const hash = hashPhoneNumber(phoneNumber);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

  await collection().collection("phoneCheckHistory").insertOne({
    phoneNumber,
    phoneNumberHash: hash,
    checkId,
    resultClassification,
    resultConfidence,
    signalCount,
    userId,
    createdAt: now,
    expiresAt,
  });
}

export async function getPhoneCheckHistory(
  phoneNumber: string,
  windowHours: number = 24
): Promise<PhoneCheckHistory[]> {
  const hash = hashPhoneNumber(phoneNumber);
  const windowStart = new Date(Date.now() - windowHours * 60 * 60 * 1000);

  return collection().collection("phoneCheckHistory")
    .find({
      phoneNumberHash: hash,
      createdAt: { $gte: windowStart },
    })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray() as unknown as PhoneCheckHistory[];
}

export async function getHighRiskPhoneChecks(
  phoneNumber: string,
  windowHours: number = 24
): Promise<PhoneCheckHistory[]> {
  const hash = hashPhoneNumber(phoneNumber);
  const windowStart = new Date(Date.now() - windowHours * 60 * 60 * 1000);

  return collection().collection("phoneCheckHistory")
    .find({
      phoneNumberHash: hash,
      resultClassification: { $in: ["high_risk", "suspicious"] },
      createdAt: { $gte: windowStart },
    })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray() as unknown as PhoneCheckHistory[];
}

export async function getReuseScore(phoneNumber: string): Promise<number> {
  const hash = hashPhoneNumber(phoneNumber);
  const history = await getPhoneCheckHistory(phoneNumber, 24);

  if (history.length === 0) return 0;

  const highRiskCount = history.filter(
    h => h.resultClassification === "high_risk" || h.resultClassification === "suspicious"
  ).length;

  return Math.min(10, highRiskCount * 2 + history.length);
}

function hashPhoneNumber(phoneNumber: string): string {
  let hash = 0;
  for (let i = 0; i < phoneNumber.length; i++) {
    const char = phoneNumber.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16);
}
