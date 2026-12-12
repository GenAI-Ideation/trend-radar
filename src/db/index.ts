import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type TrendRadarDb = NeonHttpDatabase<typeof schema>;

let cachedDb: TrendRadarDb | null = null;
let cachedUrl: string | null = null;

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && url.length > 0);
}

/**
 * Lazily creates and caches the Drizzle Neon HTTP client.
 * Never initializes at module top level so `next build` works cleanly without DATABASE_URL.
 */
export function getDb(): TrendRadarDb {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  if (cachedDb && cachedUrl === url) {
    return cachedDb;
  }

  const sql = neon(url);
  cachedDb = drizzle(sql, { schema });
  cachedUrl = url;
  return cachedDb;
}
