import { MongoClient } from "mongodb";
import { collection } from "./mongodb.js";

export interface SpamReport {
  _id: any;
  phoneNumber: string;
  phoneNumberHash: string;
  reason: string;
  reportedBy: string;
  createdAt: Date;
  expiresAt: Date;
}

export async function addSpamReport(
  phoneNumber: string,
  reason: string,
  reportedBy: string
): Promise<SpamReport> {
  const hash = hashPhoneNumber(phoneNumber);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

  const result = await collection().collection("spamReports").insertOne({
    phoneNumber,
    phoneNumberHash: hash,
    reason,
    reportedBy,
    createdAt: now,
    expiresAt,
  });

  return {
    _id: result.insertedId,
    phoneNumber,
    phoneNumberHash: hash,
    reason,
    reportedBy,
    createdAt: now,
    expiresAt,
  };
}

export async function getSpamReportCount(phoneNumber: string): Promise<number> {
  const hash = hashPhoneNumber(phoneNumber);
  const count = await collection().collection("spamReports")
    .countDocuments({ phoneNumberHash: hash });
  return count;
}

export async function getSpamReports(phoneNumber: string): Promise<SpamReport[]> {
  const hash = hashPhoneNumber(phoneNumber);
  return collection().collection("spamReports")
    .find({ phoneNumberHash: hash })
    .sort({ createdAt: -1 })
    .limit(10)
    .toArray() as unknown as SpamReport[];
}

function hashPhoneNumber(phoneNumber: string): string {
  // Simple hash - in production use a proper hashing library
  let hash = 0;
  for (let i = 0; i < phoneNumber.length; i++) {
    const char = phoneNumber.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16);
}
