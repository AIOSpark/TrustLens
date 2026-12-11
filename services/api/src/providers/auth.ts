import { config } from "../config/index.js";
import { getDb } from "./mongodb.js";
import type { Db } from "mongodb";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";
import { v4 as uuid } from "uuid";

const SESSION_COLLECTION = "sessions";

/** Keep a leading + and digits only, so "+91 98765 43210" matches "+919876543210". */
export function normalizePhone(value: string): string {
  const trimmed = value.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  return hasPlus ? `+${digits}` : digits;
}

export class AuthService {
  constructor(
    private cfg: typeof config,
    private database: Db
  ) {}

  private getDb(): Db {
    return this.database;
  }

  async register(
    email: string,
    password: string,
    displayName: string | null,
    preferredLanguage: string,
    phone: string | null = null
  ): Promise<import("@trustlens/shared-types").UserSummary & { _id: ObjectId; createdAt: Date; updatedAt: Date }> {
    const hashed = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });

    const now = new Date();
    const user = await this.getDb().collection("users").insertOne({
      email: email.toLowerCase(),
      phone: phone ? normalizePhone(phone) : null,
      passwordHash: hashed,
      displayName,
      preferredLanguage,
      accountStatus: "active",
      subscription: { plan: "free", status: "active" },
      createdAt: now,
      updatedAt: now,
    });

    if (!user.acknowledged) {
      throw new Error("Failed to create user");
    }

    const inserted = await this.getDb().collection("users").findOne({ _id: user.insertedId });
    if (!inserted) {
      throw new Error("Failed to read created user");
    }

    return inserted as any;
  }

  async login(identifier: string, password: string) {
    const isEmail = identifier.includes("@");
    const query = isEmail
      ? { email: identifier.toLowerCase() }
      : { phone: normalizePhone(identifier) };
    const user = await this.getDb().collection("users").findOne(query);

    if (!user) {
      // Use a generic message to avoid user enumeration
      throw new AuthError(401, "INVALID_CREDENTIALS", "The email, phone number or password is incorrect.");
    }

    if (user.accountStatus !== "active") {
      throw new AuthError(403, "ACCOUNT_SUSPENDED", "This account is not active.");
    }

    const valid = await argon2.verify(user.passwordHash, password);
    if (!valid) {
      throw new AuthError(401, "INVALID_CREDENTIALS", "The email, phone number or password is incorrect.");
    }

    await this.invalidateSessionsForUser(user._id);
    await this.rotateUserRefreshTokens(user._id);

    return user as any;
  }

  async createTokens(user: any) {
    const accessToken = this.createAccessToken(user);
    const refreshToken = this.createRefreshToken(user);

    await this.storeSession(user._id, refreshToken);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.cfg.jwtAccessTtlSeconds,
    };
  }

  async refresh(refreshToken: string) {
    const payload = this.verifyRefreshToken(refreshToken);
    if (!payload) {
      throw new AuthError(401, "INVALID_REFRESH_TOKEN", "The refresh token is invalid.");
    }

    const session = await this.getDb().collection(SESSION_COLLECTION).findOne({
      userId: new ObjectId(payload.sub),
      refreshToken: refreshToken,
      revoked: false,
    });

    if (!session) {
      throw new AuthError(401, "INVALID_REFRESH_TOKEN", "The refresh token is no longer valid.");
    }

    // Rotate: revoke old refresh token, issue new one
    await this.getDb().collection(SESSION_COLLECTION).updateOne(
      { _id: session._id },
      { $set: { revoked: true, revokedAt: new Date() } }
    );

    const user = await this.getDb().collection("users").findOne({ _id: new ObjectId(payload.sub) });
    if (!user) {
      throw new AuthError(401, "INVALID_REFRESH_TOKEN", "The user no longer exists.");
    }

    const newTokens = await this.createTokens(user);
    return newTokens;
  }

  async logout(refreshToken?: string) {
    if (refreshToken) {
      await this.revokeRefreshToken(refreshToken);
    }
  }

  async getMe(user: any) {
    if (!user) return null;
    return await this.getDb().collection("users").findOne({ _id: new ObjectId(user.sub) });
  }

  private createAccessToken(user: any): string {
    return jwt.sign(
      {
        sub: user._id.toString(),
        email: user.email,
      },
      this.cfg.jwtAccessSecret,
      { expiresIn: `${this.cfg.jwtAccessTtlSeconds}s` }
    );
  }

  private createRefreshToken(user: any): string {
    return jwt.sign(
      {
        sub: user._id.toString(),
        type: "refresh",
        jti: uuid(),
      },
      this.cfg.jwtRefreshSecret,
      { expiresIn: `${this.cfg.jwtRefreshTtlDays}d` }
    );
  }

  private verifyRefreshToken(token: string): jwt.JwtPayload | null {
    try {
      return jwt.verify(token, this.cfg.jwtRefreshSecret) as jwt.JwtPayload;
    } catch {
      return null;
    }
  }

  private async storeSession(userId: ObjectId, refreshToken: string): Promise<void> {
    await this.getDb().collection(SESSION_COLLECTION).insertOne({
      userId,
      refreshToken,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + this.cfg.jwtRefreshTtlDays * 24 * 60 * 60 * 1000),
      revoked: false,
      revokedAt: null,
      rotatedAt: null,
    });
  }

  private async revokeRefreshToken(token: string): Promise<void> {
    await this.getDb().collection(SESSION_COLLECTION).updateOne(
      { refreshToken: token },
      { $set: { revoked: true, revokedAt: new Date() } }
    );
  }

  private async invalidateSessionsForUser(userId: ObjectId): Promise<void> {
    await this.getDb().collection(SESSION_COLLECTION).updateMany(
      { userId },
      { $set: { revoked: true, revokedAt: new Date() } }
    );
  }

  private async rotateUserRefreshTokens(userId: ObjectId): Promise<void> {
    // In this implementation rotation happens on refresh; revoke any future duplicates
    await this.getDb().collection(SESSION_COLLECTION).updateMany(
      { userId, revoked: false },
      { $set: { rotatedAt: new Date() } }
    );
  }
}

export class AuthError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(`[${code}] ${message}`);
    this.name = "AuthError";
  }
}
