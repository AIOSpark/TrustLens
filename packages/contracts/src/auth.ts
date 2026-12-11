import { z } from "zod";

export const registerBody = z.object({
  email: z.string().email().max(254),
  phone: z.string().min(7).max(20).optional(),
  password: z.string().min(8).max(128),
  displayName: z.string().min(1).max(100).optional(),
  preferredLanguage: z.string().optional(),
});

export const loginBody = z
  .object({
    identifier: z.string().min(3).max(254).optional(),
    email: z.string().email().max(254).optional(),
    password: z.string().min(1).max(128),
  })
  .refine((value) => Boolean(value.identifier || value.email), {
    message: "Enter your email or phone number.",
    path: ["identifier"],
  });

export const refreshBody = z.object({
  refreshToken: z.string().min(1),
});

export const logoutBody = z.object({
  refreshToken: z.string().min(1).optional(),
});

export const meResponse = z.object({
  id: z.string(),
  email: z.string().email(),
  displayName: z.string().nullable(),
  preferredLanguage: z.string().nullable(),
  accountStatus: z.enum(["active", "suspended", "deleted"]),
  subscription: z.object({
    plan: z.enum(["free", "personal", "family", "annual_personal", "annual_family"]),
    status: z.enum(["active", "paused", "cancelled", "past_due"]),
  }),
  createdAt: z.string().datetime(),
});

export const authTokensResponse = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number().int().positive(),
});

export const registerResponse = z.object({
  user: meResponse,
  tokens: authTokensResponse,
});

export const loginResponse = z.object({
  user: meResponse,
  tokens: authTokensResponse,
});

export const logoutResponse = z.object({
  success: z.literal(true),
  message: z.literal("logged out"),
});

export const refreshResponse = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number().int().positive(),
});
