import { FastifyInstance } from "fastify";
import { config } from "../../config/index.js";
import { db } from "../../providers/mongodb.js";
import { AuthService, AuthError, normalizePhone } from "../../providers/auth.js";
import { ObjectId } from "mongodb";
import {
  registerBody,
  loginBody,
  refreshBody,
  logoutBody,
} from "@trustlens/contracts";

function getDb() {
  return db();
}

function _userSubToId(sub: string): ObjectId {
  return new ObjectId(sub);
}

function errorMessage(error: AuthError): string {
  return error.message.replace(/^\[[^\]]+\]\s*/, "");
}

function userPayload(user: any) {
  return {
    id: user._id.toString(),
    email: user.email,
    phone: user.phone ?? null,
    displayName: user.displayName,
    preferredLanguage: user.preferredLanguage,
    accountStatus: user.accountStatus,
    subscription: user.subscription,
    createdAt: user.createdAt.toISOString(),
  };
}

export function authRoutes(app: FastifyInstance, cfg: typeof config): void {
  const auth = new AuthService(cfg, db());

  // POST /api/v1/auth/register
  app.post("/auth/register", async (req, reply) => {
    const parsed = registerBody.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({
        success: false,
        error: {
          code: "INVALID_INPUT",
          message: parsed.error.issues[0]?.message ?? "Invalid input.",
        },
      });
    }

    const body = parsed.data;
    const email = body.email.toLowerCase();
    const phone = body.phone ? normalizePhone(body.phone) : null;

    const existing = await getDb().collection("users").findOne({
      $or: [{ email }, ...(phone ? [{ phone }] : [])],
    });
    if (existing) {
      const emailTaken = existing.email === email;
      return reply.code(409).send({
        success: false,
        error: {
          code: emailTaken
            ? "EMAIL_ALREADY_REGISTERED"
            : "PHONE_ALREADY_REGISTERED",
          message: emailTaken
            ? "An account with this email already exists."
            : "An account with this phone number already exists.",
        },
      });
    }

    const user = await auth.register(
      email,
      body.password,
      body.displayName ?? null,
      body.preferredLanguage ?? "en",
      phone
    );
    const tokens = await auth.createTokens(user);

    return reply.code(201).send({
      user: userPayload(user),
      tokens,
    });
  });

  // POST /api/v1/auth/login
  app.post("/auth/login", async (req, reply) => {
    const parsed = loginBody.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({
        success: false,
        error: {
          code: "INVALID_INPUT",
          message: parsed.error.issues[0]?.message ?? "Invalid input.",
        },
      });
    }

    const body = parsed.data;
    const identifier = body.identifier ?? body.email ?? "";

    try {
      const user = await auth.login(identifier, body.password);
      const tokens = await auth.createTokens(user);
      return reply.send({
        user: userPayload(user),
        tokens,
      });
    } catch (error) {
      if (error instanceof AuthError) {
        return reply.code(error.status).send({
          success: false,
          error: { code: error.code, message: errorMessage(error) },
        });
      }
      throw error;
    }
  });

  // POST /api/v1/auth/refresh
  app.post("/auth/refresh", async (req, reply) => {
    const parsed = refreshBody.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_INPUT", message: "Invalid refresh token." },
      });
    }

    try {
      const tokens = await auth.refresh(parsed.data.refreshToken);
      return reply.send(tokens);
    } catch (error) {
      if (error instanceof AuthError) {
        return reply.code(error.status).send({
          success: false,
          error: { code: error.code, message: errorMessage(error) },
        });
      }
      throw error;
    }
  });

  // POST /api/v1/auth/logout
  app.post("/auth/logout", async (req, reply) => {
    const parsed = logoutBody.safeParse(req.body ?? {});
    if (!parsed.success) {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_INPUT", message: "Invalid input." },
      });
    }

    await auth.logout(parsed.data.refreshToken);
    return reply.send({ success: true, message: "logged out" });
  });

  // GET /api/v1/auth/me
  app.get("/auth/me", async (req, reply) => {
    const user = await auth.getMe((req as any).user as any);
    if (!user) {
      return reply.code(401).send({
        success: false,
        error: { code: "UNAUTHENTICATED", message: "You are not signed in." },
      });
    }

    return userPayload(user);
  });

  // DELETE /api/v1/auth/me — delete account and all data
  app.delete("/auth/me", async (req, reply) => {
    const user = (req as any).user;
    if (!user) {
      return reply.code(401).send({
        success: false,
        error: {
          code: "UNAUTHENTICATED",
          message: "You must be signed in to delete your account.",
        },
      });
    }

    // Delete all checks for this user
    await db().collection("checks").deleteMany({ userId: user.sub });

    // Delete the user
    const result = await db()
      .collection("users")
      .deleteOne({ _id: _userSubToId(user.sub) });

    if (result.deletedCount === 0) {
      return reply.code(404).send({
        success: false,
        error: { code: "USER_NOT_FOUND", message: "Account not found." },
      });
    }

    return { success: true };
  });
}
