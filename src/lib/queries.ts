import { cache } from "react";
import { unstable_cache } from "next/cache";
import { and, count, desc, eq, ilike, ne, or, sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  briefings,
  labExperiments,
  trendItems,
  type BriefingRecord,
  type EditionSlot,
  type SignalStrength,
  type SourcePlatform,
  type TrendCategory,
  type TrendItemRecord,
  type TrendSourceLink,
} from "@/db/schema";
import type { LabQuery, TrendsQuery } from "@/lib/ingest-schema";

export interface PublishedBriefing {
  id: string;
  slug: string;
  editionDate: string;
  editionSlot: EditionSlot;
  title: string;
  subtitle: string;
  executiveSummary: string;
  keyTakeaways: string[];
  sourcesCovered: string[];
  itemCount: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublishedTrendItem {
  id: string;
  briefingId: string;
  briefingSlug?: string;
  briefingTitle?: string;
  editionDate?: string;
  editionSlot?: EditionSlot;
  slug: string;
  title: string;
  originalTitle: string | null;
  oneLiner: string;
  deepDive: string;
  whyItMatters: string;
  communityPulse: string | null;
  category: TrendCategory;
  tags: string[];
  importanceScore: number;
  signalStrength: SignalStrength;
  crossSourceCount: number;
  primarySource: SourcePlatform;
  primaryUrl: string;
  sources: TrendSourceLink[];
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HomePageData {
  dbConfigured: boolean;
  latestBriefing: PublishedBriefing | null;
  latestItems: PublishedTrendItem[];
  radarItems: PublishedTrendItem[];
  recentBriefings: PublishedBriefing[];
  totalPublishedBriefings: number;
  totalPublishedTrends: number;
}

export interface BriefingDetailData {
  briefing: PublishedBriefing;
  items: PublishedTrendItem[];
  previousBriefing: Pick<
    PublishedBriefing,
    "slug" | "title" | "editionDate" | "editionSlot"
  > | null;
  nextBriefing: Pick<
    PublishedBriefing,
    "slug" | "title" | "editionDate" | "editionSlot"
  > | null;
}

export interface TrendDetailData {
  item: PublishedTrendItem;
  briefing: PublishedBriefing;
  relatedItems: PublishedTrendItem[];
}

export interface ArchiveData {
  dbConfigured: boolean;
  briefings: PublishedBriefing[];
  stats: {
    totalBriefings: number;
    totalTrends: number;
    crossChannelTrends: number;
    sourceBreakdown: Record<string, number>;
    categoryBreakdown: Record<string, number>;
  };
}

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  return value.toISOString();
}

function isRelationMissingError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as {
    code?: unknown;
    message?: unknown;
    cause?: { code?: unknown; message?: unknown };
  };
  if (err.code === "42P01" || err.cause?.code === "42P01") {
    return true;
  }
  const msg = `${String(err.message ?? "")} ${String(err.cause?.message ?? "")}`;
  return /relation\s+"[^"]+"\s+does not exist/i.test(msg);
}

function serializeBriefing(row: BriefingRecord): PublishedBriefing {
  return {
    id: row.id,
    slug: row.slug,
    editionDate: row.editionDate,
    editionSlot: row.editionSlot,
    title: row.title,
    subtitle: row.subtitle,
    executiveSummary: row.executiveSummary,
    keyTakeaways: Array.isArray(row.keyTakeaways) ? row.keyTakeaways : [],
    sourcesCovered: Array.isArray(row.sourcesCovered) ? row.sourcesCovered : [],
    itemCount: row.itemCount,
    publishedAt: toIso(row.publishedAt),
    createdAt: toIso(row.createdAt) ?? new Date(0).toISOString(),
    updatedAt: toIso(row.updatedAt) ?? new Date(0).toISOString(),
  };
}

const CACHE_REVALIDATE_SECONDS = 3600;

const TREND_SUMMARY_COLUMNS = {
  id: trendItems.id,
  briefingId: trendItems.briefingId,
  slug: trendItems.slug,
  title: trendItems.title,
  originalTitle: trendItems.originalTitle,
  oneLiner: trendItems.oneLiner,
  whyItMatters: trendItems.whyItMatters,
  communityPulse: trendItems.communityPulse,
  category: trendItems.category,
  tags: trendItems.tags,
  importanceScore: trendItems.importanceScore,
  signalStrength: trendItems.signalStrength,
  crossSourceCount: trendItems.crossSourceCount,
  primarySource: trendItems.primarySource,
  primaryUrl: trendItems.primaryUrl,
  sources: trendItems.sources,
  status: trendItems.status,
  publishedAt: trendItems.publishedAt,
  createdAt: trendItems.createdAt,
  updatedAt: trendItems.updatedAt,
};

type TrendSummaryRow = Omit<TrendItemRecord, "deepDive"> & {
  deepDive?: string;
};

function serializeTrendItem(
  row: TrendSummaryRow,
  briefingMeta?: {
    slug: string;
    title: string;
    editionDate: string;
    editionSlot: EditionSlot;
  }
): PublishedTrendItem {
  return {
    id: row.id,
    briefingId: row.briefingId,
    briefingSlug: briefingMeta?.slug,
    briefingTitle: briefingMeta?.title,
    editionDate: briefingMeta?.editionDate,
    editionSlot: briefingMeta?.editionSlot,
    slug: row.slug,
    title: row.title,
    originalTitle: row.originalTitle ?? null,
    oneLiner: row.oneLiner,
    deepDive: row.deepDive ?? "",
    whyItMatters: row.whyItMatters,
    communityPulse: row.communityPulse ?? null,
    category: row.category,
    tags: Array.isArray(row.tags) ? row.tags : [],
    importanceScore: row.importanceScore,
    signalStrength: row.signalStrength,
    crossSourceCount: row.crossSourceCount,
    primarySource: row.primarySource,
    primaryUrl: row.primaryUrl,
    sources: Array.isArray(row.sources) ? row.sources : [],
    publishedAt: toIso(row.publishedAt),
    createdAt: toIso(row.createdAt) ?? new Date(0).toISOString(),
    updatedAt: toIso(row.updatedAt) ?? new Date(0).toISOString(),
  };
}

const getCachedLatestPublishedAt = unstable_cache(
  async (): Promise<string | null> => {
    const db = getDb();
    const [latest] = await db
      .select({ publishedAt: briefings.publishedAt })
      .from(briefings)
      .where(eq(briefings.status, "published"))
      .orderBy(desc(briefings.publishedAt), desc(briefings.editionDate))
      .limit(1);
    return toIso(latest?.publishedAt);
  },
  ["latest-published-at"],
  { tags: ["briefings"], revalidate: CACHE_REVALIDATE_SECONDS }
);

export const getLatestPublishedAt = cache(async (): Promise<string | null> => {
  if (!isDatabaseConfigured()) return null;
  try {
    return await getCachedLatestPublishedAt();
  } catch (error) {
    if (isRelationMissingError(error)) return null;
    throw error;
  }
});

const getCachedHomePageData = unstable_cache(
  async (): Promise<HomePageData> => {
    const db = getDb();

    // Single parallel round-trip (eliminates 2-wave DB waterfall & unused COUNT queries,
    // and omits heavy `deepDive` Markdown blobs that are never rendered on the homepage).
    const [recentRows, radarRows] = await Promise.all([
      db
        .select()
        .from(briefings)
        .where(eq(briefings.status, "published"))
        .orderBy(desc(briefings.publishedAt), desc(briefings.editionDate))
        .limit(6),
      db
        .select({
          item: TREND_SUMMARY_COLUMNS,
          briefingSlug: briefings.slug,
          briefingTitle: briefings.title,
          editionDate: briefings.editionDate,
          editionSlot: briefings.editionSlot,
        })
        .from(trendItems)
        .innerJoin(briefings, eq(trendItems.briefingId, briefings.id))
        .where(
          and(
            eq(trendItems.status, "published"),
            eq(briefings.status, "published")
          )
        )
        .orderBy(desc(trendItems.publishedAt), desc(trendItems.importanceScore))
        .limit(48),
    ]);

    const recentBriefings = recentRows.map(serializeBriefing);
    const latestBriefing = recentBriefings[0] ?? null;

    if (!latestBriefing) {
      return {
        dbConfigured: true,
        latestBriefing: null,
        latestItems: [],
        radarItems: [],
        recentBriefings: [],
        totalPublishedBriefings: 0,
        totalPublishedTrends: 0,
      };
    }

    const radarItems = radarRows.map((row) =>
      serializeTrendItem(row.item, {
        slug: row.briefingSlug,
        title: row.briefingTitle,
        editionDate: row.editionDate,
        editionSlot: row.editionSlot,
      })
    );

    let latestItems = radarItems
      .filter((item) => item.briefingId === latestBriefing.id)
      .sort((a, b) => b.importanceScore - a.importanceScore);

    // Rare fallback only if the latest briefing wasn't fully captured in the top-48 window
    if (latestItems.length < latestBriefing.itemCount) {
      const latestItemRows = await db
        .select(TREND_SUMMARY_COLUMNS)
        .from(trendItems)
        .where(
          and(
            eq(trendItems.briefingId, latestBriefing.id),
            eq(trendItems.status, "published")
          )
        )
        .orderBy(desc(trendItems.importanceScore), desc(trendItems.publishedAt));

      latestItems = latestItemRows.map((row) =>
        serializeTrendItem(row, {
          slug: latestBriefing.slug,
          title: latestBriefing.title,
          editionDate: latestBriefing.editionDate,
          editionSlot: latestBriefing.editionSlot,
        })
      );
    }

    return {
      dbConfigured: true,
      latestBriefing,
      latestItems,
      radarItems,
      recentBriefings,
      totalPublishedBriefings: recentBriefings.length,
      totalPublishedTrends: radarItems.length,
    };
  },
  ["home-page-data-v2"],
  { tags: ["briefings", "trends"], revalidate: CACHE_REVALIDATE_SECONDS }
);

export const getHomePageData = cache(async (): Promise<HomePageData> => {
  if (!isDatabaseConfigured()) {
    return {
      dbConfigured: false,
      latestBriefing: null,
      latestItems: [],
      radarItems: [],
      recentBriefings: [],
      totalPublishedBriefings: 0,
      totalPublishedTrends: 0,
    };
  }
  try {
    return await getCachedHomePageData();
  } catch (error) {
    if (isRelationMissingError(error)) {
      return {
        dbConfigured: true,
        latestBriefing: null,
        latestItems: [],
        radarItems: [],
        recentBriefings: [],
        totalPublishedBriefings: 0,
        totalPublishedTrends: 0,
      };
    }
    throw error;
  }
});

const getCachedBriefingBySlug = unstable_cache(
  async (slug: string): Promise<BriefingDetailData | null> => {
    const db = getDb();

    const [briefingRow] = await db
      .select()
      .from(briefings)
      .where(and(eq(briefings.slug, slug), eq(briefings.status, "published")))
      .limit(1);

    if (!briefingRow) return null;

    const [itemRows, allPublishedNav] = await Promise.all([
      db
        .select(TREND_SUMMARY_COLUMNS)
        .from(trendItems)
        .where(
          and(
            eq(trendItems.briefingId, briefingRow.id),
            eq(trendItems.status, "published")
          )
        )
        .orderBy(desc(trendItems.importanceScore), desc(trendItems.publishedAt)),
      db
        .select({
          slug: briefings.slug,
          title: briefings.title,
          editionDate: briefings.editionDate,
          editionSlot: briefings.editionSlot,
        })
        .from(briefings)
        .where(eq(briefings.status, "published"))
        .orderBy(desc(briefings.publishedAt), desc(briefings.editionDate)),
    ]);

    const currentIndex = allPublishedNav.findIndex((b) => b.slug === slug);
    const nextBriefing =
      currentIndex > 0 ? allPublishedNav[currentIndex - 1] : null;
    const previousBriefing =
      currentIndex >= 0 && currentIndex < allPublishedNav.length - 1
        ? allPublishedNav[currentIndex + 1]
        : null;

    const briefing = serializeBriefing(briefingRow);
    const items = itemRows.map((row) =>
      serializeTrendItem(row, {
        slug: briefing.slug,
        title: briefing.title,
        editionDate: briefing.editionDate,
        editionSlot: briefing.editionSlot,
      })
    );

    return {
      briefing,
      items,
      previousBriefing,
      nextBriefing,
    };
  },
  ["briefing-by-slug-v2"],
  { tags: ["briefings", "trends"], revalidate: CACHE_REVALIDATE_SECONDS }
);

export const getPublishedBriefingBySlug = cache(
  async (slug: string): Promise<BriefingDetailData | null> => {
    if (!isDatabaseConfigured()) return null;
    try {
      return await getCachedBriefingBySlug(slug);
    } catch (error) {
      if (isRelationMissingError(error)) return null;
      throw error;
    }
  }
);

const getCachedTrendBySlug = unstable_cache(
  async (slug: string): Promise<TrendDetailData | null> => {
    const db = getDb();

    const [joined] = await db
      .select({
        item: trendItems,
        briefing: briefings,
      })
      .from(trendItems)
      .innerJoin(briefings, eq(trendItems.briefingId, briefings.id))
      .where(
        and(
          eq(trendItems.slug, slug),
          eq(trendItems.status, "published"),
          eq(briefings.status, "published")
        )
      )
      .limit(1);

    if (!joined) return null;

    const briefing = serializeBriefing(joined.briefing);
    const item = serializeTrendItem(joined.item, {
      slug: briefing.slug,
      title: briefing.title,
      editionDate: briefing.editionDate,
      editionSlot: briefing.editionSlot,
    });

    const relatedRows = await db
      .select({
        item: TREND_SUMMARY_COLUMNS,
        briefingSlug: briefings.slug,
        briefingTitle: briefings.title,
        editionDate: briefings.editionDate,
        editionSlot: briefings.editionSlot,
      })
      .from(trendItems)
      .innerJoin(briefings, eq(trendItems.briefingId, briefings.id))
      .where(
        and(
          eq(trendItems.status, "published"),
          eq(briefings.status, "published"),
          ne(trendItems.id, joined.item.id),
          or(
            eq(trendItems.briefingId, joined.briefing.id),
            eq(trendItems.category, joined.item.category)
          )
        )
      )
      .orderBy(desc(trendItems.importanceScore), desc(trendItems.publishedAt))
      .limit(4);

    const relatedItems = relatedRows.map((row) =>
      serializeTrendItem(row.item, {
        slug: row.briefingSlug,
        title: row.briefingTitle,
        editionDate: row.editionDate,
        editionSlot: row.editionSlot,
      })
    );

    return {
      item,
      briefing,
      relatedItems,
    };
  },
  ["trend-by-slug-v2"],
  { tags: ["briefings", "trends"], revalidate: CACHE_REVALIDATE_SECONDS }
);

export const getPublishedTrendBySlug = cache(
  async (slug: string): Promise<TrendDetailData | null> => {
    if (!isDatabaseConfigured()) return null;
    try {
      return await getCachedTrendBySlug(slug);
    } catch (error) {
      if (isRelationMissingError(error)) return null;
      throw error;
    }
  }
);

const getCachedArchiveData = unstable_cache(
  async (): Promise<ArchiveData> => {
    const db = getDb();

    const [briefingRows, trendSummaryRows] = await Promise.all([
      db
        .select()
        .from(briefings)
        .where(eq(briefings.status, "published"))
        .orderBy(desc(briefings.editionDate), desc(briefings.publishedAt)),
      db
        .select({
          primarySource: trendItems.primarySource,
          category: trendItems.category,
          crossSourceCount: trendItems.crossSourceCount,
        })
        .from(trendItems)
        .innerJoin(briefings, eq(trendItems.briefingId, briefings.id))
        .where(
          and(
            eq(trendItems.status, "published"),
            eq(briefings.status, "published")
          )
        ),
    ]);

    const sourceBreakdown: Record<string, number> = {};
    const categoryBreakdown: Record<string, number> = {};
    let crossChannelTrends = 0;

    for (const row of trendSummaryRows) {
      sourceBreakdown[row.primarySource] =
        (sourceBreakdown[row.primarySource] ?? 0) + 1;
      categoryBreakdown[row.category] =
        (categoryBreakdown[row.category] ?? 0) + 1;
      if (row.crossSourceCount >= 2) {
        crossChannelTrends += 1;
      }
    }

    return {
      dbConfigured: true,
      briefings: briefingRows.map(serializeBriefing),
      stats: {
        totalBriefings: briefingRows.length,
        totalTrends: trendSummaryRows.length,
        crossChannelTrends,
        sourceBreakdown,
        categoryBreakdown,
      },
    };
  },
  ["archive-data"],
  { tags: ["briefings", "trends"], revalidate: CACHE_REVALIDATE_SECONDS }
);

export const getArchiveData = cache(async (): Promise<ArchiveData> => {
  if (!isDatabaseConfigured()) {
    return {
      dbConfigured: false,
      briefings: [],
      stats: {
        totalBriefings: 0,
        totalTrends: 0,
        crossChannelTrends: 0,
        sourceBreakdown: {},
        categoryBreakdown: {},
      },
    };
  }
  try {
    return await getCachedArchiveData();
  } catch (error) {
    if (isRelationMissingError(error)) {
      return {
        dbConfigured: true,
        briefings: [],
        stats: {
          totalBriefings: 0,
          totalTrends: 0,
          crossChannelTrends: 0,
          sourceBreakdown: {},
          categoryBreakdown: {},
        },
      };
    }
    throw error;
  }
});

const getCachedFeedItems = unstable_cache(
  async (limit: number): Promise<PublishedTrendItem[]> => {
    const db = getDb();
    const rows = await db
      .select({
        item: TREND_SUMMARY_COLUMNS,
        briefingSlug: briefings.slug,
        briefingTitle: briefings.title,
        editionDate: briefings.editionDate,
        editionSlot: briefings.editionSlot,
      })
      .from(trendItems)
      .innerJoin(briefings, eq(trendItems.briefingId, briefings.id))
      .where(
        and(
          eq(trendItems.status, "published"),
          eq(briefings.status, "published")
        )
      )
      .orderBy(desc(trendItems.publishedAt), desc(trendItems.importanceScore))
      .limit(limit);

    return rows.map((row) =>
      serializeTrendItem(row.item, {
        slug: row.briefingSlug,
        title: row.briefingTitle,
        editionDate: row.editionDate,
        editionSlot: row.editionSlot,
      })
    );
  },
  ["rss-feed-items-v2"],
  { tags: ["briefings", "trends"], revalidate: CACHE_REVALIDATE_SECONDS }
);

export async function getPublishedTrendsForFeed(
  limit = 40
): Promise<PublishedTrendItem[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    return await getCachedFeedItems(limit);
  } catch (error) {
    if (isRelationMissingError(error)) return [];
    throw error;
  }
}

export async function queryPublishedTrends(params: TrendsQuery): Promise<{
  items: PublishedTrendItem[];
  total: number;
}> {
  if (!isDatabaseConfigured()) {
    return { items: [], total: 0 };
  }

  const db = getDb();
  const conditions = [
    eq(trendItems.status, "published"),
    eq(briefings.status, "published"),
  ];

  if (params.category) {
    conditions.push(eq(trendItems.category, params.category));
  }
  if (params.source) {
    const source = JSON.stringify([{ platform: params.source }]);
    conditions.push(
      sql`(${trendItems.primarySource} = ${params.source} OR ${trendItems.sources} @> ${source}::jsonb)`
    );
  }
  if (params.signal) {
    conditions.push(eq(trendItems.signalStrength, params.signal));
  }
  if (params.briefing) {
    conditions.push(eq(briefings.slug, params.briefing));
  }
  if (params.q && params.q.length > 0) {
    const pattern = `%${params.q}%`;
    const searchCond = or(
      ilike(trendItems.title, pattern),
      ilike(trendItems.oneLiner, pattern),
      ilike(trendItems.deepDive, pattern),
      sql`${trendItems.tags}::text ILIKE ${pattern}`
    );
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  const whereClause = and(...conditions);
  const orderBy =
    params.sort === "recent"
      ? [desc(trendItems.publishedAt), desc(trendItems.importanceScore)]
      : [desc(trendItems.importanceScore), desc(trendItems.publishedAt)];

  try {
    const [rows, totalRows] = await Promise.all([
      db
        .select({
          item: trendItems,
          briefingSlug: briefings.slug,
          briefingTitle: briefings.title,
          editionDate: briefings.editionDate,
          editionSlot: briefings.editionSlot,
        })
        .from(trendItems)
        .innerJoin(briefings, eq(trendItems.briefingId, briefings.id))
        .where(whereClause)
        .orderBy(...orderBy)
        .limit(params.limit)
        .offset(params.offset),
      db
        .select({ value: count() })
        .from(trendItems)
        .innerJoin(briefings, eq(trendItems.briefingId, briefings.id))
        .where(whereClause),
    ]);

    return {
      items: rows.map((row) =>
        serializeTrendItem(row.item, {
          slug: row.briefingSlug,
          title: row.briefingTitle,
          editionDate: row.editionDate,
          editionSlot: row.editionSlot,
        })
      ),
      total: Number(totalRows[0]?.value ?? 0),
    };
  } catch (error) {
    if (isRelationMissingError(error)) {
      return { items: [], total: 0 };
    }
    throw error;
  }
}

const getCachedExperiments = unstable_cache(
  async ({ trend, status, page, briefing, limit }: LabQuery & { briefing?: string; limit: number }) => {
    const rows = await getDb()
      .select({
        trendSlug: trendItems.slug,
        trendTitle: trendItems.title,
        briefingSlug: briefings.slug,
        experiment: labExperiments.experiment,
        revision: labExperiments.revision,
        updatedAt: labExperiments.updatedAt,
      })
      .from(labExperiments)
      .innerJoin(trendItems, eq(labExperiments.trendId, trendItems.id))
      .innerJoin(briefings, eq(trendItems.briefingId, briefings.id))
      .where(and(
        eq(trendItems.status, "published"),
        eq(briefings.status, "published"),
        trend ? eq(trendItems.slug, trend) : undefined,
        briefing ? eq(briefings.slug, briefing) : undefined,
        status ? sql`${labExperiments.experiment}->>'status' = ${status}` : undefined
      ))
      .orderBy(desc(labExperiments.updatedAt), desc(labExperiments.trendId))
      .limit(limit + 1)
      .offset((page - 1) * limit);
    return {
      experiments: rows.slice(0, limit).map((row) => ({ ...row, updatedAt: row.updatedAt.toISOString() })),
      hasMore: rows.length > limit,
    };
  },
  ["lab-experiments"],
  { tags: ["lab", "trends"], revalidate: CACHE_REVALIDATE_SECONDS }
);

export async function getExperiments(query: Partial<LabQuery> & { briefing?: string; limit?: number } = {}) {
  const empty = { experiments: [], hasMore: false };
  if (!isDatabaseConfigured()) return empty;
  try {
    return await getCachedExperiments({ page: 1, limit: 12, ...query });
  } catch (error) {
    if (isRelationMissingError(error)) return empty;
    throw error;
  }
}

export type LabEntry = Awaited<ReturnType<typeof getExperiments>>["experiments"][number];

export async function getHealthStatus(): Promise<{
  ok: boolean;
  dbConfigured: boolean;
  dbConnected: boolean;
  schemaInitialized: boolean;
  latestPublishedAt: string | null;
  publishedBriefingsCount: number;
}> {
  const dbConfigured = isDatabaseConfigured();
  if (!dbConfigured) {
    return {
      ok: true,
      dbConfigured: false,
      dbConnected: false,
      schemaInitialized: false,
      latestPublishedAt: null,
      publishedBriefingsCount: 0,
    };
  }

  try {
    const db = getDb();
    const [countRows, latestRows] = await Promise.all([
      db
        .select({ value: count() })
        .from(briefings)
        .where(eq(briefings.status, "published")),
      db
        .select({ publishedAt: briefings.publishedAt })
        .from(briefings)
        .where(eq(briefings.status, "published"))
        .orderBy(desc(briefings.publishedAt))
        .limit(1),
    ]);

    return {
      ok: true,
      dbConfigured: true,
      dbConnected: true,
      schemaInitialized: true,
      latestPublishedAt: toIso(latestRows[0]?.publishedAt),
      publishedBriefingsCount: Number(countRows[0]?.value ?? 0),
    };
  } catch (error) {
    if (isRelationMissingError(error)) {
      return {
        ok: true,
        dbConfigured: true,
        dbConnected: true,
        schemaInitialized: false,
        latestPublishedAt: null,
        publishedBriefingsCount: 0,
      };
    }
    return {
      ok: false,
      dbConfigured: true,
      dbConnected: false,
      schemaInitialized: false,
      latestPublishedAt: null,
      publishedBriefingsCount: 0,
    };
  }
}
