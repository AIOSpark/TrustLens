import { z } from "zod";

export const classificationSchema = z.enum([
  "high_risk",
  "suspicious",
  "uncertain",
  "no_known_warning_found",
]);

export const confidenceSchema = z.enum(["low", "medium", "high"]);

export const signalSchema = z.object({
  type: z.string(),
  severity: z.enum(["low", "medium", "high"]),
  explanation: z.string(),
  source: z.string(),
  sourceReference: z.string().optional(),
  observedAt: z.string().datetime(),
});

export const checkResultSchema = z.object({
  checkId: z.string(),
  classification: classificationSchema,
  confidence: confidenceSchema,
  summary: z.string(),
  signals: z.array(signalSchema),
  limitations: z.array(z.string()),
  recommendedActions: z.array(z.string()),
  language: z.string(),
  createdAt: z.string().datetime(),
});

export const messageCheckRequest = z.object({
  text: z.string().min(1).max(20000),
  language: z.string().optional(),
  saveHistory: z.boolean().default(false),
});

export const urlCheckRequest = z.object({
  url: z.string().url().max(2048),
  language: z.string().optional(),
  saveHistory: z.boolean().default(false),
});

export const phoneCheckRequest = z.object({
  phoneNumber: z.string().min(1).max(32),
  countryCode: z.string().optional(),
  language: z.string().optional(),
  saveHistory: z.boolean().default(false),
});

export const qrCheckRequest = z.object({
  payload: z.string().min(1).max(4096),
  language: z.string().optional(),
  saveHistory: z.boolean().default(false),
});

export const documentCheckRequest = z.object({
  text: z.string().min(1).max(100000).optional(),
  fileBase64: z.string().optional(),
  mimeType: z.string().optional(),
  fileName: z.string().optional(),
  language: z.string().optional(),
  saveHistory: z.boolean().default(false),
});

export const jobOfferCheckRequest = z.object({
  text: z.string().min(1).max(20000),
  companyName: z.string().optional(),
  language: z.string().optional(),
  saveHistory: z.boolean().default(false),
});

export const checkIdResponse = z.object({
  success: z.literal(true),
  data: z.object({
    checkId: z.string(),
    status: z.literal("pending"),
  }),
});

export const checkResponse = z.object({
  success: z.literal(true),
  data: checkResultSchema,
});

export const checksListResponse = z.object({
  success: z.literal(true),
  data: z.object({
    checks: z.array(
      z.object({
        checkId: z.string(),
        type: z.enum(["message", "url", "phone", "qr", "document", "job_offer"]),
        classification: classificationSchema,
        confidence: confidenceSchema,
        summary: z.string(),
        createdAt: z.string().datetime(),
        expiresAt: z.string().datetime().nullable(),
      })
    ),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
  }),
});

export const notImplementedResponse = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.literal("NOT_IMPLEMENTED"),
    message: z.string(),
  }),
});
