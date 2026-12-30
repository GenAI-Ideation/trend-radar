import { z } from "zod";
import { discussionChannel } from "./communities.mjs";
import {
  COVER_ACCENT_COLOR_REGEX,
  COVER_IMAGE_URL_REGEX,
} from "./media-validation.mjs";

export const editionSlotSchema = z.enum([
  "morning",
  "midday",
  "evening",
  "night",
  "special",
  "h00", "h01", "h02", "h03", "h04", "h05", "h06", "h07",
  "h08", "h09", "h10", "h11", "h12", "h13", "h14", "h15",
  "h16", "h17", "h18", "h19", "h20", "h21", "h22", "h23",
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
  "reddit",
  "arcalive",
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
}).refine(
  (s) => !["reddit", "arcalive"].includes(s.platform) ||
    discussionChannel(s.platform, s.discussionUrl ?? s.url),
  "Provide a direct HTTPS discussion link from one of the monitored communities."
);

export const coverImageUrlSchema = z
  .string()
  .trim()
  .regex(
    COVER_IMAGE_URL_REGEX,
    "coverImageUrl must be a same-origin /api/media/<slug> path"
  );

export const coverAccentColorSchema = z
  .string()
  .trim()
  .regex(
    COVER_ACCENT_COLOR_REGEX,
    "coverAccentColor must be a 6-digit hex color (#RRGGBB)"
  );

export const coverUpdatePayloadSchema = z.strictObject({
  coverImageUrl: coverImageUrlSchema.nullable(),
  coverAccentColor: coverAccentColorSchema.nullable().optional(),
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
  coverImageUrl: coverImageUrlSchema.optional(),
  coverAccentColor: coverAccentColorSchema.optional(),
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
    const { briefing } = data;
    const hourly = briefing.editionSlot.startsWith("h");
    const hourKey = /^\d{4}-\d{2}-\d{2}-h\d{2}(?:-|$)/;
    if (hourly ? briefing.slug !== `${briefing.editionDate}-${briefing.editionSlot}` : hourKey.test(briefing.slug)) {
      ctx.addIssue({ code: "custom", path: ["briefing", "slug"], message: "Use YYYY-MM-DD-hHH only for the matching hourly edition (KST)." });
    }
    const seen = new Set();
    data.items.forEach((item, index) => {
      if (hourly ? !item.slug.startsWith(`${briefing.slug}-`) : hourKey.test(item.slug)) {
        ctx.addIssue({ code: "custom", path: ["items", index, "slug"], message: "Only stories from an hourly edition must use its YYYY-MM-DD-hHH- prefix." });
      }
      if (["reddit", "arcalive"].includes(item.primarySource) &&
          !item.sources.some((source) => source.platform === item.primarySource)) {
        ctx.addIssue({ code: "custom", path: ["items", index, "sources"], message: "Cite the primary community discussion." });
      }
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

const plan = {
  title: z.string().trim().min(4).max(160),
  hypothesis: z.string().trim().min(10).max(600),
  method: z.array(z.string().trim().min(4).max(600)).min(1).max(8),
  criterion: z.string().trim().min(8).max(400),
};

const measure = z.strictObject({
  label: z.string().trim().min(1).max(50),
  value: z.number().nonnegative(),
});

export const experimentSchema = z.discriminatedUnion("status", [
  z.strictObject({ ...plan, status: z.literal("idea") }),
  z.strictObject({
    ...plan,
    status: z.enum(["running", "blocked"]),
    progress: z.string().trim().min(8).max(800),
  }),
  z.strictObject({
    ...plan,
    status: z.literal("completed"),
    verdict: z.enum(["supported", "refuted", "inconclusive"]),
    result: z.string().trim().min(15).max(1600),
    limitations: z.string().trim().min(10).max(800),
    codeUrl: z.url().regex(/^https:\/\/github\.com\/GenAI-Ideation\/trend-radar\/blob\/[a-z0-9]+\/pipeline\/experiments\/[a-z0-9-]+\.mjs$/).optional(),
    comparison: z.strictObject({
      metric: z.string().trim().min(2).max(80),
      unit: z.string().trim().max(15),
      baseline: measure,
      variant: measure,
    }).optional(),
  }),
]);

export const labPayloadSchema = z.strictObject({
  trendSlug: slugSchema,
  revision: z.number().int().nonnegative().default(0),
  experiment: experimentSchema,
});
