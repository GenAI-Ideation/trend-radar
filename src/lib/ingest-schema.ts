import { z } from "zod";
import {
  experimentSchema,
  ingestPayloadSchema,
  ingestTrendItemSchema,
  signalStrengthSchema,
  sourcePlatformSchema,
  trendCategorySchema,
} from "./publish-schema.mjs";

export * from "./publish-schema.mjs";
export type Experiment = z.infer<typeof experimentSchema>;
export type IngestPayload = z.infer<typeof ingestPayloadSchema>;
export type IngestTrendItemInput = z.infer<typeof ingestTrendItemSchema>;

export const trendsQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: trendCategorySchema.optional(),
  source: sourcePlatformSchema.optional(),
  signal: signalStrengthSchema.optional(),
  briefing: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  sort: z.enum(["importance", "recent"]).default("importance"),
  limit: z.coerce.number().int().min(1).max(50).default(24),
  offset: z.coerce.number().int().min(0).max(5000).default(0),
});

export type TrendsQuery = z.infer<typeof trendsQuerySchema>;

export const labQuerySchema = z.object({
  trend: z.string().max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  status: z.enum(["idea", "running", "completed", "blocked"]).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

export type LabQuery = z.infer<typeof labQuerySchema>;
