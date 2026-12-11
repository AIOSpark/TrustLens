import { z } from "zod";

export const apiSuccessEnvelope = z.object({
  success: z.literal(true),
  data: z.unknown(),
});

export const apiErrorEnvelope = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

export const paginationQuery = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type ApiSuccessEnvelope = z.infer<typeof apiSuccessEnvelope>;
export type ApiErrorEnvelope = z.infer<typeof apiErrorEnvelope>;
