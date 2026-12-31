import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { Experiment, IngestPayload } from "@/lib/ingest-schema";

export type EditionSlot = IngestPayload["briefing"]["editionSlot"];
export type BriefingStatus = "draft" | "published" | "archived";
export type TrendItemStatus = "draft" | "published";
export type TrendCategory =
  | "ai-models"
  | "agents"
  | "dev-tools"
  | "infra"
  | "product"
  | "open-source"
  | "industry";
export type SignalStrength = "breaking" | "trending" | "notable" | "deep-read";
export type SourcePlatform = IngestPayload["items"][number]["primarySource"];
export type IngestRunStatus = "success" | "partial" | "failed";
export type SubscriberStatus = "pending" | "active" | "unsubscribed";
export type SubscriberCadence = "daily_morning" | "every_edition";
export type DeliveryChannel = "email" | "telegram";
export type DeliveryStatus = "sent" | "failed" | "skipped";

export interface TrendSourceLink {
  platform: SourcePlatform;
  url: string;
  discussionUrl?: string;
  title?: string;
  author?: string;
  points?: number;
  comments?: number;
  excerpt?: string;
}

export const briefings = pgTable(
  "briefings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    editionDate: text("edition_date").notNull(),
    editionSlot: text("edition_slot").$type<EditionSlot>().notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle").notNull(),
    executiveSummary: text("executive_summary").notNull(),
    keyTakeaways: jsonb("key_takeaways").$type<string[]>().notNull().default([]),
    sourcesCovered: jsonb("sources_covered").$type<string[]>().notNull().default([]),
    itemCount: integer("item_count").notNull().default(0),
    status: text("status").$type<BriefingStatus>().notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("briefings_edition_date_idx").on(table.editionDate),
    index("briefings_status_idx").on(table.status),
    index("briefings_status_published_at_idx").on(table.status, table.publishedAt),
  ]
);

export const trendItems = pgTable(
  "trend_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    briefingId: uuid("briefing_id")
      .notNull()
      .references(() => briefings.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    originalTitle: text("original_title"),
    oneLiner: text("one_liner").notNull(),
    deepDive: text("deep_dive").notNull(),
    whyItMatters: text("why_it_matters").notNull(),
    communityPulse: text("community_pulse"),
    category: text("category").$type<TrendCategory>().notNull(),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    importanceScore: integer("importance_score").notNull().default(70),
    signalStrength: text("signal_strength")
      .$type<SignalStrength>()
      .notNull()
      .default("notable"),
    crossSourceCount: integer("cross_source_count").notNull().default(1),
    primarySource: text("primary_source").$type<SourcePlatform>().notNull(),
    primaryUrl: text("primary_url").notNull(),
    sources: jsonb("sources").$type<TrendSourceLink[]>().notNull().default([]),
    coverImageUrl: text("cover_image_url"),
    coverAccentColor: text("cover_accent_color"),
    coverKicker: text("cover_kicker"),
    coverHeadline: text("cover_headline"),
    status: text("status").$type<TrendItemStatus>().notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("trend_items_briefing_id_idx").on(table.briefingId),
    index("trend_items_category_idx").on(table.category),
    index("trend_items_primary_source_idx").on(table.primarySource),
    index("trend_items_status_idx").on(table.status),
    index("trend_items_status_score_idx").on(table.status, table.importanceScore),
  ]
);

export const labExperiments = pgTable(
  "lab_experiments",
  {
    trendId: uuid("trend_id").primaryKey().references(() => trendItems.id, { onDelete: "cascade" }),
    experiment: jsonb("experiment").$type<Experiment>().notNull(),
    revision: integer("revision").notNull().default(1),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("lab_experiments_updated_at_idx").on(table.updatedAt)]
);

export const ingestRuns = pgTable(
  "ingest_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    runKey: text("run_key").notNull().unique(),
    briefingId: uuid("briefing_id").references(() => briefings.id, {
      onDelete: "set null",
    }),
    status: text("status").$type<IngestRunStatus>().notNull(),
    sourcesScanned: jsonb("sources_scanned")
      .$type<Record<string, number>>()
      .notNull()
      .default({}),
    itemsIngested: integer("items_ingested").notNull().default(0),
    durationMs: integer("duration_ms"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("ingest_runs_briefing_id_idx").on(table.briefingId)]
);

export const subscribers = pgTable(
  "subscribers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull().unique(),
    status: text("status").$type<SubscriberStatus>().notNull().default("pending"),
    cadence: text("cadence")
      .$type<SubscriberCadence>()
      .notNull()
      .default("daily_morning"),
    verifyToken: text("verify_token").notNull().unique(),
    unsubscribeToken: text("unsubscribe_token").notNull().unique(),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
    lastSentEditionDate: text("last_sent_edition_date"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("subscribers_status_cadence_idx").on(table.status, table.cadence),
  ]
);

export const deliveryLogs = pgTable(
  "delivery_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    briefingId: uuid("briefing_id")
      .notNull()
      .references(() => briefings.id, { onDelete: "cascade" }),
    channel: text("channel").$type<DeliveryChannel>().notNull(),
    recipientKey: text("recipient_key").notNull(),
    status: text("status").$type<DeliveryStatus>().notNull(),
    providerMessageId: text("provider_message_id"),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("delivery_logs_briefing_channel_recipient_uidx").on(
      table.briefingId,
      table.channel,
      table.recipientKey
    ),
    index("delivery_logs_briefing_id_idx").on(table.briefingId),
  ]
);

export const trendMedia = pgTable("trend_media", {
  slug: text("slug").primaryKey(),
  contentType: text("content_type").notNull(),
  sha256: text("sha256").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  dataBase64: text("data_base64").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type BriefingRecord = typeof briefings.$inferSelect;
export type NewBriefingRecord = typeof briefings.$inferInsert;
export type TrendItemRecord = typeof trendItems.$inferSelect;
export type NewTrendItemRecord = typeof trendItems.$inferInsert;
export type TrendMediaRecord = typeof trendMedia.$inferSelect;
export type NewTrendMediaRecord = typeof trendMedia.$inferInsert;
export type IngestRunRecord = typeof ingestRuns.$inferSelect;
export type SubscriberRecord = typeof subscribers.$inferSelect;
export type DeliveryLogRecord = typeof deliveryLogs.$inferSelect;
