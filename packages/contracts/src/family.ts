import { z } from "zod";

// Family circle schemas
export const createCircleBody = z.object({
  name: z.string().min(1).max(100),
});

export const circleResponse = z.object({
  id: z.string(),
  name: z.string(),
  ownerId: z.string(),
  inviteCode: z.string().optional(),
  memberCount: z.number(),
  createdAt: z.string(),
});

export const circleListResponse = z.object({
  success: z.literal(true),
  data: z.array(circleResponse),
});

export const joinCircleBody = z.object({
  inviteCode: z.string().length(6),
});

export const memberResponse = z.object({
  id: z.string(),
  displayName: z.string(),
  joinedAt: z.string(),
});

export const memberListResponse = z.object({
  success: z.literal(true),
  data: z.array(memberResponse),
});

export const leaveCircleResponse = z.object({
  success: z.literal(true),
});

export const alertRequest = z.object({
  checkType: z.enum(["message", "phone", "job_offer", "qr", "document"]),
  classification: z.literal("high_risk"),
  reason: z.string().min(1).max(500),
});

export const alertResponse = z.object({
  success: z.literal(true),
  data: z.object({
    id: z.string(),
    checkType: z.string(),
    classification: z.literal("high_risk"),
    reason: z.string(),
    createdAt: z.string(),
    sharedContent: z.literal(false),
  }),
});

export const alertListResponse = z.object({
  success: z.literal(true),
  data: z.array(z.object({
    id: z.string(),
    checkType: z.string(),
    classification: z.literal("high_risk"),
    reason: z.string(),
    createdAt: z.string(),
    sharedContent: z.boolean(),
  })),
});

export const shareAlertBody = z.object({
  shareContent: z.boolean(),
});

export const shareAlertResponse = z.object({
  success: z.literal(true),
  data: z.object({ sharedContent: z.boolean() }),
});

// Envelope responses
export const createCircleResponse = z.object({
  success: z.literal(true),
  data: circleResponse,
});

export const joinCircleResponse = z.object({
  success: z.literal(true),
  data: circleResponse,
});
