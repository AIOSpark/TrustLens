import { FastifyInstance } from "fastify";
import { db } from "../../providers/mongodb.js";
import { ObjectId } from "mongodb";
import { buildAuthHook } from "../../security/auth-middleware.js";

function familyAuthHook() {
  return buildAuthHook();
}

export function familyRoutes(app: FastifyInstance): void {
  // GET /api/v1/family/circles — list user's circles
  app.get("/family/circles", {
    preHandler: [familyAuthHook()],
    
  }, async (req, reply) => {
    const user = (req as any).user;
    const circles = await db()
      .collection("familyCircles")
      .find({ $or: [{ ownerId: user.sub }, { "members.id": user.sub }] })
      .toArray();

    return {
      success: true,
      data: circles.map((c) => ({
        id: c._id.toString(),
        name: c.name,
        ownerId: c.ownerId,
        inviteCode: c.ownerId === user.sub ? c.inviteCode : undefined,
        memberCount: c.members?.length ?? 0,
        createdAt: c.createdAt.toISOString(),
      })),
    };
  });

  // POST /api/v1/family/circles — create a circle
  app.post("/family/circles", {
    preHandler: [familyAuthHook()],
    
  }, async (req, reply) => {
    const user = (req as any).user;
    const body = (req.body as any) as { name: string };

    if (!body?.name || body.name.trim().length === 0) {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_INPUT", message: "A circle name is required." },
      });
    }

    const inviteCode = generateInviteCode();

    const now = new Date();
    const circle = {
      _id: new ObjectId(),
      ownerId: user.sub,
      name: body.name,
      inviteCode,
      members: [] as Array<{ id: string; displayName: string; joinedAt: Date }>,
      alerts: [] as Array<any>,
      createdAt: now,
    };

    await db().collection("familyCircles").insertOne(circle);

    return reply.code(201).send({
      success: true,
      data: {
        id: circle._id.toString(),
        name: circle.name,
        ownerId: circle.ownerId,
        inviteCode: circle.inviteCode,
        memberCount: 0,
        createdAt: circle.createdAt.toISOString(),
      },
    });
  });

  // GET /api/v1/family/circles/:id — get circle details
  app.get("/family/circles/:id", {
    preHandler: [familyAuthHook()],
    
  }, async (req, reply) => {
    const user = (req as any).user;
    const circleId = (req.params as any).id;

    const circle = await db().collection("familyCircles").findOne({ _id: new ObjectId(circleId) });

    if (!circle) {
      return reply.code(404).send({
        success: false,
        error: { code: "CIRCLE_NOT_FOUND", message: "Circle not found." },
      });
    }

    // Check if user is owner or member
    const isOwner = circle.ownerId === user.sub;
    const isMember = circle.members?.some((m: any) => m.id === user.sub);

    if (!isOwner && !isMember) {
      return reply.code(403).send({
        success: false,
        error: { code: "NOT_A_MEMBER", message: "You are not a member of this circle." },
      });
    }

    return reply.code(200).send({
      id: circle._id.toString(),
      name: circle.name,
      ownerId: circle.ownerId,
      inviteCode: isOwner ? circle.inviteCode : undefined,
      memberCount: circle.members?.length ?? 0,
      createdAt: circle.createdAt.toISOString(),
    });
  });

  // POST /api/v1/family/join — join a circle with only the invite code
  app.post("/family/join", {
    preHandler: [familyAuthHook()],
    
  }, async (req, reply) => {
    const user = (req as any).user;
    const body = (req.body as any) as { inviteCode: string };

    if (!body?.inviteCode) {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_INPUT", message: "An invite code is required." },
      });
    }

    const circle = await db().collection("familyCircles").findOne({ inviteCode: body.inviteCode });

    if (!circle) {
      return reply.code(404).send({
        success: false,
        error: { code: "CIRCLE_NOT_FOUND", message: "No circle was found with that invite code." },
      });
    }

    if (circle.members?.length >= 5) {
      return reply.code(400).send({
        success: false,
        error: { code: "CIRCLE_FULL", message: "Circle is full (max 5 members)." },
      });
    }

    if (circle.members?.some((m: any) => m.id === user.sub)) {
      return reply.code(409).send({
        success: false,
        error: { code: "ALREADY_MEMBER", message: "You are already a member of this circle." },
      });
    }

    if (!circle.members) {
      circle.members = [];
    }

    circle.members.push({
      id: user.sub,
      displayName: (user as any).displayName ?? "Member",
      joinedAt: new Date(),
    });

    await db().collection("familyCircles").updateOne(
      { _id: circle._id },
      { $set: { members: circle.members } }
    );

    return reply.code(200).send({
      success: true,
      data: {
        id: circle._id.toString(),
        name: circle.name,
        ownerId: circle.ownerId,
        inviteCode: undefined,
        memberCount: circle.members.length,
        createdAt: circle.createdAt.toISOString(),
      },
    });
  });

  // POST /api/v1/family/circles/:id/join — join a circle
  app.post("/family/circles/:id/join", {
    preHandler: [familyAuthHook()],
    
  }, async (req, reply) => {
    const user = (req as any).user;
    const circleId = (req.params as any).id;
    const body = (req.body as any) as { inviteCode: string };

    if (!body?.inviteCode) {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_INPUT", message: "An invite code is required." },
      });
    }

    const circle = await db().collection("familyCircles").findOne({ _id: new ObjectId(circleId) });

    if (!circle) {
      return reply.code(404).send({
        success: false,
        error: { code: "CIRCLE_NOT_FOUND", message: "Circle not found." },
      });
    }

    if (circle.inviteCode !== body.inviteCode) {
      return reply.code(403).send({
        success: false,
        error: { code: "INVALID_CODE", message: "Invalid invite code." },
      });
    }

    if (circle.members?.length >= 5) {
      return reply.code(400).send({
        success: false,
        error: { code: "CIRCLE_FULL", message: "Circle is full (max 5 members)." },
      });
    }

    if (circle.members?.some((m: any) => m.id === user.sub)) {
      return reply.code(409).send({
        success: false,
        error: { code: "ALREADY_MEMBER", message: "You are already a member of this circle." },
      });
    }

    if (!circle.members) {
      circle.members = [];
    }

    circle.members.push({
      id: user.sub,
      displayName: (user as any).displayName ?? "Member",
      joinedAt: new Date(),
    });

    await db().collection("familyCircles").updateOne(
      { _id: circle._id },
      { $set: { members: circle.members } }
    );

    return reply.code(200).send({
      success: true,
      data: {
        id: circle._id.toString(),
        name: circle.name,
        ownerId: circle.ownerId,
        inviteCode: undefined,
        memberCount: circle.members.length,
        createdAt: circle.createdAt.toISOString(),
      },
    });
  });

  // DELETE /api/v1/family/circles/:id/leave — leave a circle
  app.delete("/family/circles/:id/leave", {
    preHandler: [familyAuthHook()],
    
  }, async (req, reply) => {
    const user = (req as any).user;
    const circleId = (req.params as any).id;

    const circle = await db().collection("familyCircles").findOne({ _id: new ObjectId(circleId) });

    if (!circle) {
      return reply.code(404).send({
        success: false,
        error: { code: "CIRCLE_NOT_FOUND", message: "Circle not found." },
      });
    }

    if (circle.ownerId === user.sub) {
      return reply.code(403).send({
        success: false,
        error: { code: "OWNER_CANNOT_LEAVE", message: "Owner cannot leave their own circle. Delete the circle instead." },
      });
    }

    if (!circle.members || !circle.members.some((m: any) => m.id === user.sub)) {
      return reply.code(403).send({
        success: false,
        error: { code: "NOT_A_MEMBER", message: "You are not a member of this circle." },
      });
    }

    circle.members = circle.members.filter((m: any) => m.id !== user.sub);

    await db().collection("familyCircles").updateOne(
      { _id: circle._id },
      { $set: { members: circle.members } }
    );

    return reply.code(200).send({ success: true });
  });

  // DELETE /api/v1/family/circles/:id/members/:memberId — remove a member (owner only)
  app.delete("/family/circles/:id/members/:memberId", {
    preHandler: [familyAuthHook()],
    
  }, async (req, reply) => {
    const user = (req as any).user;
    const circleId = (req.params as any).id;
    const memberId = (req.params as any).memberId;

    const circle = await db().collection("familyCircles").findOne({ _id: new ObjectId(circleId) });

    if (!circle) {
      return reply.code(404).send({
        success: false,
        error: { code: "CIRCLE_NOT_FOUND", message: "Circle not found." },
      });
    }

    if (circle.ownerId !== user.sub) {
      return reply.code(403).send({
        success: false,
        error: { code: "NOT_OWNER", message: "Only the owner can remove members." },
      });
    }

    if (!circle.members || !circle.members.some((m: any) => m.id === memberId)) {
      return reply.code(404).send({
        success: false,
        error: { code: "MEMBER_NOT_FOUND", message: "Member not found in this circle." },
      });
    }

    circle.members = circle.members.filter((m: any) => m.id !== memberId);

    await db().collection("familyCircles").updateOne(
      { _id: circle._id },
      { $set: { members: circle.members } }
    );

    return reply.code(200).send({ success: true, data: { removed: true } });
  });

  // DELETE /api/v1/family/circles/:id — delete a circle (owner only)
  app.delete("/family/circles/:id", {
    preHandler: [familyAuthHook()],
    
  }, async (req, reply) => {
    const user = (req as any).user;
    const circleId = (req.params as any).id;

    const circle = await db().collection("familyCircles").findOne({ _id: new ObjectId(circleId) });

    if (!circle) {
      return reply.code(404).send({
        success: false,
        error: { code: "CIRCLE_NOT_FOUND", message: "Circle not found." },
      });
    }

    if (circle.ownerId !== user.sub) {
      return reply.code(403).send({
        success: false,
        error: { code: "NOT_OWNER", message: "Only the owner can delete the circle." },
      });
    }

    await db().collection("familyCircles").deleteOne({ _id: circle._id });

    return reply.code(200).send({ success: true });
  });

  // GET /api/v1/family/circles/:id/members — list circle members
  app.get("/family/circles/:id/members", {
    preHandler: [familyAuthHook()],
    
  }, async (req, reply) => {
    const user = (req as any).user;
    const circleId = (req.params as any).id;

    const circle = await db().collection("familyCircles").findOne({ _id: new ObjectId(circleId) });

    if (!circle) {
      return reply.code(404).send({
        success: false,
        error: { code: "CIRCLE_NOT_FOUND", message: "Circle not found." },
      });
    }

    const isOwner = circle.ownerId === user.sub;
    const isMember = circle.members?.some((m: any) => m.id === user.sub);

    if (!isOwner && !isMember) {
      return reply.code(403).send({
        success: false,
        error: { code: "NOT_A_MEMBER", message: "You are not a member of this circle." },
      });
    }

    const members = (circle.members || []).map((m: any) => ({
      id: m.id,
      displayName: m.displayName,
      joinedAt: m.joinedAt.toISOString(),
    }));

    return reply.code(200).send({ success: true, data: members });
  });

  // POST /api/v1/family/circles/:id/alerts — add an alert for a high_risk check
  app.post("/family/circles/:id/alerts", {
    preHandler: [familyAuthHook()],
    
  }, async (req, reply) => {
    const user = (req as any).user;
    const circleId = (req.params as any).id;
    const body = (req.body as any) as { checkType: string; classification: string; reason: string };

    if (!body?.checkType || !body?.reason) {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_INPUT", message: "A check type and reason are required." },
      });
    }

    const circle = await db().collection("familyCircles").findOne({ _id: new ObjectId(circleId) });

    if (!circle) {
      return reply.code(404).send({
        success: false,
        error: { code: "CIRCLE_NOT_FOUND", message: "Circle not found." },
      });
    }

    const isOwner = circle.ownerId === user.sub;
    const isMember = circle.members?.some((m: any) => m.id === user.sub);

    if (!isOwner && !isMember) {
      return reply.code(403).send({
        success: false,
        error: { code: "NOT_A_MEMBER", message: "You are not a member of this circle." },
      });
    }

    // Only high_risk checks create alerts
    if (body.classification !== "high_risk") {
      return reply.code(400).send({
        success: false,
        error: { code: "NOT_HIGH_RISK", message: "Only high_risk checks create alerts." },
      });
    }

    const alertId = new ObjectId().toString();
    const alert = {
      id: alertId,
      checkType: body.checkType,
      classification: body.classification,
      reason: body.reason,
      userId: user.sub,
      userName: (user as any).displayName ?? "You",
      createdAt: new Date(),
      sharedContent: false,
    };

    if (!circle.alerts) {
      circle.alerts = [];
    }

    circle.alerts.unshift(alert);
    circle.alerts = circle.alerts.slice(0, 50); // Keep last 50 alerts

    await db().collection("familyCircles").updateOne(
      { _id: circle._id },
      { $set: { alerts: circle.alerts } }
    );

    return reply.code(201).send({
      success: true,
      data: {
        id: alert.id,
        checkType: alert.checkType,
        classification: alert.classification,
        reason: alert.reason,
        createdAt: alert.createdAt.toISOString(),
        sharedContent: false,
      },
    });
  });

  // GET /api/v1/family/circles/:id/alerts — list circle alerts
  app.get("/family/circles/:id/alerts", {
    preHandler: [familyAuthHook()],
    
  }, async (req, reply) => {
    const user = (req as any).user;
    const circleId = (req.params as any).id;
    const limit = (req.query as any).limit as number ?? 20;

    const circle = await db().collection("familyCircles").findOne({ _id: new ObjectId(circleId) });

    if (!circle) {
      return reply.code(404).send({
        success: false,
        error: { code: "CIRCLE_NOT_FOUND", message: "Circle not found." },
      });
    }

    const isOwner = circle.ownerId === user.sub;
    const isMember = circle.members?.some((m: any) => m.id === user.sub);

    if (!isOwner && !isMember) {
      return reply.code(403).send({
        success: false,
        error: { code: "NOT_A_MEMBER", message: "You are not a member of this circle." },
      });
    }

    const alerts = (circle.alerts || []).slice(0, limit).map((a: any) => ({
      id: a.id,
      userId: a.userId,
      checkType: a.checkType,
      classification: a.classification,
      reason: a.reason,
      createdAt: a.createdAt.toISOString(),
      sharedContent: a.sharedContent ?? false,
    }));

    return reply.code(200).send({ success: true, data: alerts });
  });

  // POST /api/v1/family/circles/:id/alerts/:alertId/share — share full content of an alert
  app.post("/family/circles/:id/alerts/:alertId/share", {
    preHandler: [familyAuthHook()],
    
  }, async (req, reply) => {
    const user = (req as any).user;
    const circleId = (req.params as any).id;
    const alertId = (req.params as any).alertId;
    const body = (req.body as any) as { shareContent: boolean };

    if (typeof body?.shareContent !== "boolean") {
      return reply.code(400).send({
        success: false,
        error: { code: "INVALID_INPUT", message: "shareContent must be true or false." },
      });
    }

    const circle = await db().collection("familyCircles").findOne({ _id: new ObjectId(circleId) });

    if (!circle) {
      return reply.code(404).send({
        success: false,
        error: { code: "CIRCLE_NOT_FOUND", message: "Circle not found." },
      });
    }

    const isOwner = circle.ownerId === user.sub;
    const isMember = circle.members?.some((m: any) => m.id === user.sub);

    if (!isOwner && !isMember) {
      return reply.code(403).send({
        success: false,
        error: { code: "NOT_A_MEMBER", message: "You are not a member of this circle." },
      });
    }

    const alert = circle.alerts?.find((a: any) => a.id === alertId);

    if (!alert) {
      return reply.code(404).send({
        success: false,
        error: { code: "ALERT_NOT_FOUND", message: "Alert not found." },
      });
    }

    // Only the alert creator can share the content
    if (alert.userId !== user.sub) {
      return reply.code(403).send({
        success: false,
        error: { code: "NOT_AUTHOR", message: "Only the person who created this alert can share its content." },
      });
    }

    alert.sharedContent = body.shareContent;

    await db().collection("familyCircles").updateOne(
      { _id: circle._id, "alerts.id": alertId },
      { $set: { "alerts.$.sharedContent": body.shareContent } }
    );

    return reply.code(200).send({ success: true, data: { sharedContent: body.shareContent } });
  });
}

function generateInviteCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
