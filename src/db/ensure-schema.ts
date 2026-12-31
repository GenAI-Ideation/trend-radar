import { neon } from "@neondatabase/serverless";

let schemaReadyPromise: Promise<void> | null = null;
let schemaReadyUrl: string | null = null;

async function runSchemaMigrations(databaseUrl: string): Promise<void> {
  const sql = neon(databaseUrl);

  // Execute each DDL statement individually for Neon HTTP compatibility.
  await sql`
    CREATE TABLE IF NOT EXISTS "briefings" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      "slug" text NOT NULL,
      "edition_date" text NOT NULL,
      "edition_slot" text NOT NULL,
      "title" text NOT NULL,
      "subtitle" text NOT NULL,
      "executive_summary" text NOT NULL,
      "key_takeaways" jsonb DEFAULT '[]'::jsonb NOT NULL,
      "sources_covered" jsonb DEFAULT '[]'::jsonb NOT NULL,
      "item_count" integer DEFAULT 0 NOT NULL,
      "status" text DEFAULT 'draft' NOT NULL,
      "published_at" timestamp with time zone,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "briefings_slug_unique" UNIQUE("slug")
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS "trend_items" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      "briefing_id" uuid NOT NULL,
      "slug" text NOT NULL,
      "title" text NOT NULL,
      "original_title" text,
      "one_liner" text NOT NULL,
      "deep_dive" text NOT NULL,
      "why_it_matters" text NOT NULL,
      "community_pulse" text,
      "category" text NOT NULL,
      "tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
      "importance_score" integer DEFAULT 70 NOT NULL,
      "signal_strength" text DEFAULT 'notable' NOT NULL,
      "cross_source_count" integer DEFAULT 1 NOT NULL,
      "primary_source" text NOT NULL,
      "primary_url" text NOT NULL,
      "sources" jsonb DEFAULT '[]'::jsonb NOT NULL,
      "cover_image_url" text,
      "cover_accent_color" text,
      "cover_kicker" text,
      "cover_headline" text,
      "status" text DEFAULT 'draft' NOT NULL,
      "published_at" timestamp with time zone,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "trend_items_slug_unique" UNIQUE("slug"),
      CONSTRAINT "trend_items_briefing_id_briefings_id_fk"
        FOREIGN KEY ("briefing_id") REFERENCES "briefings"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    )
  `;

  await sql`ALTER TABLE "trend_items" ADD COLUMN IF NOT EXISTS "cover_image_url" text`;
  await sql`ALTER TABLE "trend_items" ADD COLUMN IF NOT EXISTS "cover_accent_color" text`;
  await sql`ALTER TABLE "trend_items" ADD COLUMN IF NOT EXISTS "cover_kicker" text`;
  await sql`ALTER TABLE "trend_items" ADD COLUMN IF NOT EXISTS "cover_headline" text`;

  await sql`
    CREATE TABLE IF NOT EXISTS "trend_media" (
      "slug" text PRIMARY KEY NOT NULL,
      "content_type" text NOT NULL,
      "sha256" text NOT NULL,
      "size_bytes" integer NOT NULL,
      "data_base64" text NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS "lab_experiments" (
      "trend_id" uuid PRIMARY KEY REFERENCES "trend_items"("id") ON DELETE CASCADE,
      "experiment" jsonb NOT NULL,
      "revision" integer DEFAULT 1 NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS "lab_experiments_updated_at_idx" ON "lab_experiments" ("updated_at")`;

  await sql`
    CREATE TABLE IF NOT EXISTS "ingest_runs" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      "run_key" text NOT NULL,
      "briefing_id" uuid,
      "status" text NOT NULL,
      "sources_scanned" jsonb DEFAULT '{}'::jsonb NOT NULL,
      "items_ingested" integer DEFAULT 0 NOT NULL,
      "duration_ms" integer,
      "notes" text,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "ingest_runs_run_key_unique" UNIQUE("run_key"),
      CONSTRAINT "ingest_runs_briefing_id_briefings_id_fk"
        FOREIGN KEY ("briefing_id") REFERENCES "briefings"("id") ON DELETE SET NULL ON UPDATE NO ACTION
    )
  `;

  await sql`CREATE INDEX IF NOT EXISTS "briefings_edition_date_idx" ON "briefings" USING btree ("edition_date")`;
  await sql`CREATE INDEX IF NOT EXISTS "briefings_status_idx" ON "briefings" USING btree ("status")`;
  await sql`CREATE INDEX IF NOT EXISTS "briefings_status_published_at_idx" ON "briefings" USING btree ("status", "published_at")`;

  await sql`CREATE INDEX IF NOT EXISTS "trend_items_briefing_id_idx" ON "trend_items" USING btree ("briefing_id")`;
  await sql`CREATE INDEX IF NOT EXISTS "trend_items_category_idx" ON "trend_items" USING btree ("category")`;
  await sql`CREATE INDEX IF NOT EXISTS "trend_items_primary_source_idx" ON "trend_items" USING btree ("primary_source")`;
  await sql`CREATE INDEX IF NOT EXISTS "trend_items_status_idx" ON "trend_items" USING btree ("status")`;
  await sql`CREATE INDEX IF NOT EXISTS "trend_items_status_score_idx" ON "trend_items" USING btree ("status", "importance_score")`;

  await sql`CREATE INDEX IF NOT EXISTS "ingest_runs_briefing_id_idx" ON "ingest_runs" USING btree ("briefing_id")`;

  await sql`
    CREATE TABLE IF NOT EXISTS "subscribers" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      "email" text NOT NULL,
      "status" text DEFAULT 'pending' NOT NULL,
      "cadence" text DEFAULT 'daily_morning' NOT NULL,
      "verify_token" text NOT NULL,
      "unsubscribe_token" text NOT NULL,
      "verified_at" timestamp with time zone,
      "unsubscribed_at" timestamp with time zone,
      "last_sent_edition_date" text,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "subscribers_email_unique" UNIQUE("email"),
      CONSTRAINT "subscribers_verify_token_unique" UNIQUE("verify_token"),
      CONSTRAINT "subscribers_unsubscribe_token_unique" UNIQUE("unsubscribe_token")
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS "subscribers_status_cadence_idx" ON "subscribers" USING btree ("status", "cadence")`;

  await sql`
    CREATE TABLE IF NOT EXISTS "delivery_logs" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
      "briefing_id" uuid NOT NULL,
      "channel" text NOT NULL,
      "recipient_key" text NOT NULL,
      "status" text NOT NULL,
      "provider_message_id" text,
      "error_message" text,
      "created_at" timestamp with time zone DEFAULT now() NOT NULL,
      CONSTRAINT "delivery_logs_briefing_id_briefings_id_fk"
        FOREIGN KEY ("briefing_id") REFERENCES "briefings"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    )
  `;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS "delivery_logs_briefing_channel_recipient_uidx" ON "delivery_logs" ("briefing_id", "channel", "recipient_key")`;
  await sql`CREATE INDEX IF NOT EXISTS "delivery_logs_briefing_id_idx" ON "delivery_logs" USING btree ("briefing_id")`;
}

/**
 * Idempotently ensures Trend Radar's Neon Postgres tables and indexes exist.
 * Memoized per warm server instance; clears cache on error so subsequent calls retry.
 */
export async function ensureSchema(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  if (schemaReadyPromise && schemaReadyUrl === databaseUrl) {
    return schemaReadyPromise;
  }

  schemaReadyUrl = databaseUrl;
  schemaReadyPromise = runSchemaMigrations(databaseUrl).catch((error) => {
    schemaReadyPromise = null;
    schemaReadyUrl = null;
    throw error;
  });

  return schemaReadyPromise;
}
