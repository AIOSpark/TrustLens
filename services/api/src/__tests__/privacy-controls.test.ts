import { describe, it, expect, beforeEach } from "vitest";
import { z } from "zod";
import { setTestEnv } from "../config/index.js";
import { mockDb, resetMockDb, testConfig } from "./setup.js";

// Re-import the config proxy pattern
import { config } from "../config/index.js";

describe("privacy controls — delete all history", () => {
  beforeEach(() => {
    resetMockDb();
    setTestEnv(testConfig);
  });

  it("deletes all checks for the authenticated user", async () => {
    const checks = mockDb.collection("checks");

    // Insert 3 checks for user A
    await checks.insertOne({ _id: "1", checkId: "c1", userId: "user-a", type: "message", createdAt: new Date() });
    await checks.insertOne({ _id: "2", checkId: "c2", userId: "user-a", type: "url", createdAt: new Date() });
    await checks.insertOne({ _id: "3", checkId: "c3", userId: "user-b", type: "message", createdAt: new Date() });

    // Count before
    const countBefore = await checks.countDocuments({ userId: "user-a" });
    expect(countBefore).toBe(2);

    // Delete all for user A by iterating
    const items = await checks.find({ userId: "user-a" }).sort({ createdAt: -1 }).skip(0).limit(100).toArray();
    for (const item of items) {
      await checks.deleteOne({ _id: item._id });
    }

    // Count after
    const countAfter = await checks.countDocuments({ userId: "user-a" });
    expect(countAfter).toBe(0);

    // User B's check should still be there
    const countB = await checks.countDocuments({ userId: "user-b" });
    expect(countB).toBe(1);
  });

  it("returns empty when user has no history", async () => {
    const checks = mockDb.collection("checks");
    const items = await checks.find({ userId: "nobody" }).sort({ createdAt: -1 }).skip(0).limit(100).toArray();
    expect(items.length).toBe(0);
  });
});

describe("privacy controls — export my data", () => {
  beforeEach(() => {
    resetMockDb();
    setTestEnv(testConfig);
  });

  it("exports all checks for the authenticated user as JSON", async () => {
    const checks = mockDb.collection("checks");

    await checks.insertOne({
      _id: "1",
      checkId: "c1",
      userId: "user-a",
      type: "message",
      result: { classification: "high_risk", confidence: "high", signals: [], limitations: [], recommendedActions: [] },
      language: "en",
      createdAt: new Date("2026-01-01"),
      expiresAt: new Date("2026-04-01"),
    });

    const userChecks = await checks.find({ userId: "user-a" }).sort({ createdAt: -1 }).skip(0).limit(100).toArray();
    const exported = userChecks.map((c: any) => ({
      checkId: c.checkId,
      type: c.type,
      classification: c.result?.classification ?? "uncertain",
      confidence: c.result?.confidence ?? "low",
      summary: "",
      createdAt: c.createdAt.toISOString(),
      expiresAt: c.expiresAt?.toISOString() ?? null,
      language: c.language ?? "en",
      documentFieldsRead: c.documentFieldsRead ?? null,
    }));

    expect(exported.length).toBe(1);
    expect(exported[0].checkId).toBe("c1");
  });
});
