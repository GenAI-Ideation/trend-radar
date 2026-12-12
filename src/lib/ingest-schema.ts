import { z } from "zod";

export const editionSlotSchema = z.enum([
  "morning",
  "midday",
  "evening",
  "night",
  "special",
]);

export const trendCategorySchema = z.enum([
  "ai-models",
  "agents",
  "dev-tools",
  "infra",
  "product",
  "open-source",
  "industry",
]);

export const signalStrengthSchema = z.enum([
  "breaking",
  "trending",
  "notable",
  "deep-read",
]);

export const sourcePlatformSchema = z.enum([
  "geeknews",
  "hackernews",
  "x",
  "threads",
  "web",
]);

const httpUrlSchema = z
  .string()
  .trim()
  .url("Valid URL required")
  .refine(
    (val) => val.startsWith("https://") || val.startsWith("http://"),
    "URL must use http:// or https://"
  );

const slugSchema = z
  .string()
  .trim()
  .min(3, "Slug must be at least 3 characters")
  .max(140, "Slug must be at most 140 characters")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must be lowercase kebab-case (a-z, 0-9, hyphens)"
  );

export const trendSourceLinkSchema = z.object({
  platform: sourcePlatformSchema,
  url: httpUrlSchema,
  discussionUrl: httpUrlSchema.optional(),
  title: z.string().trim().min(1).max(300).optional(),
  author: z.string().trim().min(1).max(120).optional(),
  points: z.number().int().min(0).max(1_000_000).optional(),
  comments: z.number().int().min(0).max(1_000_000).optional(),
  excerpt: z.string().trim().max(1000).optional(),
});

export const ingestTrendItemSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(4).max(200),
  originalTitle: z.string().trim().min(1).max(300).optional(),
  oneLiner: z.string().trim().min(10).max(400),
  deepDive: z.string().trim().min(40).max(20000),
  whyItMatters: z.string().trim().min(10).max(1500),
  communityPulse: z.string().trim().max(3000).optional(),
  category: trendCategorySchema,
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  importanceScore: z.number().int().min(1).max(100).default(70),
  signalStrength: signalStrengthSchema.default("notable"),
  crossSourceCount: z.number().int().min(1).max(10).optional(),
  primarySource: sourcePlatformSchema,
  primaryUrl: httpUrlSchema,
  sources: z.array(trendSourceLinkSchema).min(1).max(10),
});

export const ingestBriefingSchema = z.object({
  slug: slugSchema,
  editionDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "editionDate must be YYYY-MM-DD"),
  editionSlot: editionSlotSchema,
  title: z.string().trim().min(4).max(200),
  subtitle: z.string().trim().min(8).max(400),
  executiveSummary: z.string().trim().min(20).max(4000),
  keyTakeaways: z.array(z.string().trim().min(4).max(300)).min(1).max(10),
  sourcesCovered: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  publishedAt: z.string().datetime({ offset: true }).optional(),
});

export const ingestRunMetaSchema = z.object({
  runKey: z.string().trim().min(3).max(160),
  status: z.enum(["success", "partial", "failed"]).default("success"),
  sourcesScanned: z.record(z.string(), z.number().int().min(0)).default({}),
  durationMs: z.number().int().min(0).max(86_400_000).optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const ingestPayloadSchema = z
  .object({
    publish: z.boolean().default(false),
    briefing: ingestBriefingSchema,
    items: z.array(ingestTrendItemSchema).min(1).max(40),
    run: ingestRunMetaSchema.optional(),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    data.items.forEach((item, index) => {
      if (seen.has(item.slug)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", index, "slug"],
          message: `Duplicate trend item slug: ${item.slug}`,
        });
      }
      seen.add(item.slug);
    });
  });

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
