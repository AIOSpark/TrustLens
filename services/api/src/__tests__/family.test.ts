import { describe, it, expect, beforeEach } from "vitest";
import Fastify from "fastify";
import jwt from "jsonwebtoken";
import { familyRoutes } from "../modules/family/routes.js";
import { mockDb, testConfig, resetMockDb } from "./setup.js";
import { setTestEnv } from "../config/index.js";
import { ObjectId } from "mongodb";

// Set test environment before importing routes
setTestEnv(testConfig);

function makeApp() {
  const app = Fastify({ logger: false });
  // Register family routes with the /api/v1 prefix, same as production
  app.register(async (child) => {
    familyRoutes(child);
  }, { prefix: "/api/v1" });
  return app;
}

function makeToken(sub: string, email: string) {
  return jwt.sign(
    { sub, email },
    testConfig.jwtAccessSecret,
    { expiresIn: "900s" }
  );
}

describe("Family API", () => {
  beforeEach(() => {
    resetMockDb();
  });

  it("creates a family circle", async () => {
    const app = makeApp();
    const token = makeToken("user1", "user1@example.com");

    const response = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${token}` },
      payload: { name: "My Family" },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json();
    expect(body.success).toBe(true);
    expect(body.data.name).toBe("My Family");
    expect(body.data.ownerId).toBe("user1");
    expect(body.data.inviteCode).toHaveLength(6);
    expect(body.data.memberCount).toBe(0);
  });

  it("lists user's circles", async () => {
    // Create a circle
    const app = makeApp();
    const token = makeToken("user_unique_1", "user_unique_1@example.com");

    await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${token}` },
      payload: { name: "My Family" },
    });

    // Then list circles
    const response = await app.inject({
      method: "GET",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.success).toBe(true);
    expect(body.data).toHaveLength(1);
    expect(body.data[0].name).toBe("My Family");
  });

  it("joins a circle with valid code", async () => {
    // Create circle
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");
    const memberToken = makeToken("user2", "user2@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;
    const code = circle.inviteCode;

    // Join with code
    const joinResponse = await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/join`,
      headers: { authorization: `Bearer ${memberToken}` },
      payload: { inviteCode: code },
    });

    expect(joinResponse.statusCode).toBe(200);
    const body = joinResponse.json();
    expect(body.success).toBe(true);
    expect(body.data.memberCount).toBe(1);
  });

  it("rejects join with invalid code", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");
    const memberToken = makeToken("user2", "user2@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    const joinResponse = await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/join`,
      headers: { authorization: `Bearer ${memberToken}` },
      payload: { inviteCode: "WRONGC" },
    });

    expect(joinResponse.statusCode).toBe(403);
  });

  it("rejects join when circle is full (max 5)", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");

    // Create circle
    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    // Add 5 members
    for (let i = 0; i < 5; i++) {
      const memberToken = makeToken(`user${i + 2}`, `user${i + 2}@example.com`);
      await app.inject({
        method: "POST",
        url: `/api/v1/family/circles/${circle.id}/join`,
        headers: { authorization: `Bearer ${memberToken}` },
        payload: { inviteCode: circle.inviteCode },
      });
    }

    // 6th member should fail
    const memberToken6 = makeToken("user7", "user7@example.com");
    const joinResponse = await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/join`,
      headers: { authorization: `Bearer ${memberToken6}` },
      payload: { inviteCode: circle.inviteCode },
    });

    expect(joinResponse.statusCode).toBe(400);
  });

  it("rejects join when already a member", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");
    const memberToken = makeToken("user2", "user2@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    // First join
    await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/join`,
      headers: { authorization: `Bearer ${memberToken}` },
      payload: { inviteCode: circle.inviteCode },
    });

    // Second join should fail
    const joinResponse = await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/join`,
      headers: { authorization: `Bearer ${memberToken}` },
      payload: { inviteCode: circle.inviteCode },
    });

    expect(joinResponse.statusCode).toBe(409);
  });

  it("leaves a circle", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");
    const memberToken = makeToken("user2", "user2@example.com");

    // Create circle
    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    // Join
    await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/join`,
      headers: { authorization: `Bearer ${memberToken}` },
      payload: { inviteCode: circle.inviteCode },
    });

    // Leave
    const leaveResponse = await app.inject({
      method: "DELETE",
      url: `/api/v1/family/circles/${circle.id}/leave`,
      headers: { authorization: `Bearer ${memberToken}` },
    });

    expect(leaveResponse.statusCode).toBe(200);
    expect(leaveResponse.json().success).toBe(true);
  });

  it("rejects leave for owner", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    const leaveResponse = await app.inject({
      method: "DELETE",
      url: `/api/v1/family/circles/${circle.id}/leave`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });

    expect(leaveResponse.statusCode).toBe(403);
  });

  it("removes a member (owner only)", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");
    const memberToken = makeToken("user2", "user2@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/join`,
      headers: { authorization: `Bearer ${memberToken}` },
      payload: { inviteCode: circle.inviteCode },
    });

    // Get member ID (should be user2's sub)
    const memberId = "user2";

    const removeResponse = await app.inject({
      method: "DELETE",
      url: `/api/v1/family/circles/${circle.id}/members/${memberId}`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });

    expect(removeResponse.statusCode).toBe(200);
  });

  it("rejects remove member for non-owner", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");
    const memberToken = makeToken("user2", "user2@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/join`,
      headers: { authorization: `Bearer ${memberToken}` },
      payload: { inviteCode: circle.inviteCode },
    });

    const removeResponse = await app.inject({
      method: "DELETE",
      url: `/api/v1/family/circles/${circle.id}/members/user2`,
      headers: { authorization: `Bearer ${memberToken}` },
    });

    expect(removeResponse.statusCode).toBe(403);
  });

  it("lists circle members", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");
    const memberToken = makeToken("user2", "user2@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/join`,
      headers: { authorization: `Bearer ${memberToken}` },
      payload: { inviteCode: circle.inviteCode },
    });

    const membersResponse = await app.inject({
      method: "GET",
      url: `/api/v1/family/circles/${circle.id}/members`,
      headers: { authorization: `Bearer ${memberToken}` },
    });

    expect(membersResponse.statusCode).toBe(200);
    const members = membersResponse.json();
    expect(members.success).toBe(true);
    expect(members.data).toHaveLength(1);
    expect(members.data[0].displayName).toBe("Member");
  });

  it("rejects member list for non-member", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");
    const outsiderToken = makeToken("user99", "user99@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    const membersResponse = await app.inject({
      method: "GET",
      url: `/api/v1/family/circles/${circle.id}/members`,
      headers: { authorization: `Bearer ${outsiderToken}` },
    });

    expect(membersResponse.statusCode).toBe(403);
  });

  it("creates an alert for high_risk check", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    const alertResponse = await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/alerts`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        checkType: "message",
        classification: "high_risk",
        reason: "Suspicious link detected",
      },
    });

    expect(alertResponse.statusCode).toBe(201);
    const alert = alertResponse.json();
    expect(alert.success).toBe(true);
    expect(alert.data.checkType).toBe("message");
    expect(alert.data.classification).toBe("high_risk");
    expect(alert.data.reason).toBe("Suspicious link detected");
    expect(alert.data.sharedContent).toBe(false);
  });

  it("rejects alert creation for non-high_risk", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    const alertResponse = await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/alerts`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        checkType: "message",
        classification: "suspicious",
        reason: "Could be risky",
      },
    });

    expect(alertResponse.statusCode).toBe(400);
  });

  it("lists circle alerts", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/alerts`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        checkType: "message",
        classification: "high_risk",
        reason: "Test alert",
      },
    });

    const alertsResponse = await app.inject({
      method: "GET",
      url: `/api/v1/family/circles/${circle.id}/alerts`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });

    expect(alertsResponse.statusCode).toBe(200);
    const alerts = alertsResponse.json();
    expect(alerts.success).toBe(true);
    expect(alerts.data).toHaveLength(1);
    expect(alerts.data[0].reason).toBe("Test alert");
  });

  it("shares alert content", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    const alertResponse = await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/alerts`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        checkType: "message",
        classification: "high_risk",
        reason: "Test alert",
      },
    });

    const alert = alertResponse.json().data;

    const shareResponse = await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/alerts/${alert.id}/share`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { shareContent: true },
    });

    expect(shareResponse.statusCode).toBe(200);
    expect(shareResponse.json().success).toBe(true);
  });

  it("rejects share by non-creator", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");
    const memberToken = makeToken("user2", "user2@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    // Owner creates alert
    const alertResponse = await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/alerts`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        checkType: "message",
        classification: "high_risk",
        reason: "Test alert",
      },
    });

    const alert = alertResponse.json().data;

    // Member tries to share
    const shareResponse = await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/alerts/${alert.id}/share`,
      headers: { authorization: `Bearer ${memberToken}` },
      payload: { shareContent: true },
    });

    expect(shareResponse.statusCode).toBe(403);
  });

  it("does not share raw content by default", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    // Create alert without raw content
    const alertResponse = await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/alerts`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        checkType: "message",
        classification: "high_risk",
        reason: "Suspicious activity detected",
      },
    });

    const alert = alertResponse.json().data;

    // The alert should NOT contain raw message text, link, or file
    expect(alert).not.toHaveProperty("rawText");
    expect(alert).not.toHaveProperty("rawUrl");
    expect(alert).not.toHaveProperty("rawFile");
    expect(alert.reason).toBe("Suspicious activity detected");
  });

  it("non-member cannot read another circle's alerts", async () => {
    const app = makeApp();
    const ownerToken = makeToken("user1", "user1@example.com");
    const outsiderToken = makeToken("user99", "user99@example.com");

    const createResponse = await app.inject({
      method: "POST",
      url: "/api/v1/family/circles",
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { name: "My Family" },
    });

    const circle = createResponse.json().data;

    // Create an alert
    await app.inject({
      method: "POST",
      url: `/api/v1/family/circles/${circle.id}/alerts`,
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: {
        checkType: "message",
        classification: "high_risk",
        reason: "Secret alert",
      },
    });

    // Outsider tries to read alerts
    const alertsResponse = await app.inject({
      method: "GET",
      url: `/api/v1/family/circles/${circle.id}/alerts`,
      headers: { authorization: `Bearer ${outsiderToken}` },
    });

    expect(alertsResponse.statusCode).toBe(403);
  });
});
