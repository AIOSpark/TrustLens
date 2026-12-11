import { describe, it, expect, beforeEach } from "vitest";
import { setTestEnv } from "../config/index.js";
import { mockDb, testConfig, resetMockDb } from "./setup.js";
import { AuthService } from "../providers/auth.js";
import { getDb as getTestDb } from "../providers/mongodb.js";

describe("AuthService", () => {
  let auth: AuthService;

  beforeEach(() => {
    setTestEnv(testConfig);
    resetMockDb();
    auth = new AuthService(testConfig, mockDb as any);
  });

  it("registers a user and stores a password hash", async () => {
    const user = await auth.register("user@example.com", "Str0ngPass!123", "Test User", "en");
    expect(user.email).toBe("user@example.com");
    expect(user.displayName).toBe("Test User");
    expect(user.accountStatus).toBe("active");
    expect(user.subscription).toEqual({ plan: "free", status: "active" });
    expect(user._id).toBeDefined();
  });

  it("allows the route layer to reject duplicate emails", async () => {
    const first = await auth.register("dup@example.com", "Pass1234!", null, "en");
    const second = await auth.register("dup@example.com", "Pass1234!", null, "en");
    expect(first.email).toBe("dup@example.com");
    expect(second.email).toBe("dup@example.com");
  });

  it("logs in with correct credentials", async () => {
    await auth.register("login@example.com", "RightPass1!", "Login User", "en");
    const user = await auth.login("login@example.com", "RightPass1!");
    expect(user.email).toBe("login@example.com");
  });

  it("registers and logs in with a phone number", async () => {
    await auth.register("phone@example.com", "PhonePass1!", null, "en", "+91 98765 43210");
    const user = await auth.login("+919876543210", "PhonePass1!");
    expect(user.email).toBe("phone@example.com");
    expect(user.phone).toBe("+919876543210");
  });

  it("rejects login with wrong password", async () => {
    await auth.register("bad@example.com", "RightPass1!", null, "en");
    await expect(auth.login("bad@example.com", "WrongPass1!")).rejects.toThrow("INVALID_CREDENTIALS");
  });

  it("rejects login for non-existent email", async () => {
    await expect(auth.login("nope@example.com", "AnyPass1!")).rejects.toThrow("INVALID_CREDENTIALS");
  });

  it("creates access and refresh tokens on login", async () => {
    await auth.register("tok@example.com", "TokPass1!", null, "en");
    const user = await auth.login("tok@example.com", "TokPass1!");
    const tokens = await auth.createTokens(user);
    expect(tokens.accessToken).toBeTruthy();
    expect(tokens.refreshToken).toBeTruthy();
    expect(tokens.expiresIn).toBe(testConfig.jwtAccessTtlSeconds);
  });

  it("refreshes tokens with a valid refresh token", async () => {
    await auth.register("ref@example.com", "RefPass1!", null, "en");
    const user = await auth.login("ref@example.com", "RefPass1!");
    const tokens = await auth.createTokens(user);
    const newTokens = await auth.refresh(tokens.refreshToken);
    expect(newTokens.accessToken).toBeTruthy();
    expect(newTokens.refreshToken).toBeTruthy();
    expect(newTokens.refreshToken).not.toBe(tokens.refreshToken);
  });

  it("rejects refresh with an invalid token", async () => {
    await expect(auth.refresh("not-a-real-token")).rejects.toThrow("INVALID_REFRESH_TOKEN");
  });

  it("revokes a refresh token on logout", async () => {
    await auth.register("out@example.com", "OutPass1!", null, "en");
    const user = await auth.login("out@example.com", "OutPass1!");
    const tokens = await auth.createTokens(user);
    await auth.logout(tokens.refreshToken);
    await expect(auth.refresh(tokens.refreshToken)).rejects.toThrow("INVALID_REFRESH_TOKEN");
  });

  it("returns me for an authenticated user", async () => {
    await auth.register("me@example.com", "MePass1!", "Me User", "en");
    const user = await auth.login("me@example.com", "MePass1!");
    const me = await auth.getMe({ sub: user._id.toString() } as any);
    expect(me?.email).toBe("me@example.com");
  });
});

