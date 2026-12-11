import { connect } from "../src/providers/mongodb.js";
import { MongoClient } from "mongodb";

async function setupIndexes() {
  await connect();
  const db = (globalThis as any).__MONGO_DB__ || MongoClient.connect(process.env.MONGODB_URI).then(c => c.db());

  if (!db) {
    console.error("Could not connect to database for index setup");
    process.exit(1);
  }

  try {
    // checks collection indexes
    await db.collection("checks").createIndexes([
      { key: { userId: 1, createdAt: -1 } },
      { key: { checkId: 1 }, unique: true },
      { key: { userId: 1, type: 1, createdAt: -1 } },
      { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
    ]);

    // checkEvidence indexes
    await db.collection("checkEvidence").createIndexes([
      { key: { checkId: 1 } },
      { key: { signalType: 1, severity: 1 } },
      { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
    ]);

    // sessions indexes
    await db.collection("sessions").createIndexes([
      { key: { refreshToken: 1 }, unique: true },
      { key: { userId: 1, revoked: 1 } },
      { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
    ]);

    // users indexes
    await db.collection("users").createIndexes([
      { key: { email: 1 }, unique: true },
      { key: { email: 1, accountStatus: 1 } },
    ]);

    // spamReports indexes (new for M4)
    await db.collection("spamReports").createIndexes([
      { key: { phoneNumber: 1, createdAt: -1 } },
      { key: { phoneNumberHash: 1 } },
      { key: { createdAt: 1 }, expireAfterSeconds: 0 },
    ]);

    // phoneCheckHistory indexes (new for M4)
    await db.collection("phoneCheckHistory").createIndexes([
      { key: { phoneNumberHash: 1, createdAt: -1 } },
      { key: { userId: 1, createdAt: -1 } },
      { key: { createdAt: 1 }, expireAfterSeconds: 0 },
    ]);

    // threatIndicatorCache indexes (new for M4)
    await db.collection("threatIndicatorCache").createIndexes([
      { key: { provider: 1, key: 1 }, unique: true },
      { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
    ]);

    // aiUsage indexes
    await db.collection("aiUsage").createIndexes([
      { key: { userId: 1, createdAt: -1 } },
      { key: { userId: 1, createdAt: 1 }, expireAfterSeconds: 0 },
    ]);

    console.log("Database indexes applied successfully");
    process.exit(0);
  } catch (err) {
    console.error("Failed to apply indexes:", err);
    process.exit(1);
  }
}

setupIndexes().catch(err => {
  console.error("Unhandled error:", err);
  process.exit(1);
});
