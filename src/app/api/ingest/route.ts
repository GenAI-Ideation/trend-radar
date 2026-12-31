import { after, NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { metric } from "@vercel/functions";
import { getDb, isDatabaseConfigured } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { briefings, ingestRuns, trendItems } from "@/db/schema";
import { getSiteUrl } from "@/lib/constants";
import { verifyBearerSecret } from "@/lib/ingest-auth";
import { ingestPayloadSchema } from "@/lib/ingest-schema";
import {
  INGEST_MAX_BYTES,
  PayloadTooLargeError,
  readJsonBodyWithLimit,
} from "@/lib/media-validation.mjs";
import { dispatchBriefingNotifications } from "@/lib/notifications";

function safeMetric(
  name: string,
  value: number,
  tags?: Record<string, string>
): void {
  try {
    metric(name, value, tags);
  } catch {
    // Metrics must never break ingestion
  }
}

export async function POST(request: NextRequest) {
  const startedAt = performance.now();
  let outcome = "error";

  try {
    const expectedSecret = process.env.INGEST_API_SECRET?.trim();
    if (!expectedSecret) {
      outcome = "misconfigured";
      return NextResponse.json(
        { ok: false, error: "INGEST_API_SECRET is not configured on the server." },
        { status: 503 }
      );
    }

    if (!verifyBearerSecret(request.headers.get("authorization"), expectedSecret)) {
      outcome = "unauthorized";
      return NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!isDatabaseConfigured()) {
      outcome = "db_unconfigured";
      return NextResponse.json(
        { ok: false, error: "DATABASE_URL is not configured on the server." },
        { status: 503 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await readJsonBodyWithLimit(request, INGEST_MAX_BYTES);
    } catch (err) {
      if (err instanceof PayloadTooLargeError) {
        outcome = "payload_too_large";
        return NextResponse.json(
          {
            ok: false,
            error: `Ingest payload exceeds maximum size of ${INGEST_MAX_BYTES} bytes.`,
          },
          { status: 413 }
        );
      }
      outcome = "invalid_json";
      return NextResponse.json(
        { ok: false, error: "Request body must be valid JSON." },
        { status: 400 }
      );
    }

    const parsed = ingestPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      outcome = "validation_error";
      return NextResponse.json(
        {
          ok: false,
          error: "Payload validation failed",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const { publish, briefing, items, run } = parsed.data;
    await ensureSchema();
    const db = getDb();
    const now = new Date();
    const targetStatus = publish ? ("published" as const) : ("draft" as const);
    const publishedAt = publish
      ? briefing.publishedAt
        ? new Date(briefing.publishedAt)
        : now
      : null;

    const hourly = briefing.editionSlot.startsWith("h");
    const derivedSourcesCovered =
      !hourly && briefing.sourcesCovered && briefing.sourcesCovered.length > 0
        ? briefing.sourcesCovered
        : Array.from(
            new Set(
              items.flatMap((item) => [
                item.primarySource,
                ...item.sources.map((s) => s.platform),
              ])
            )
          );

    const [existing] = hourly
      ? await db.select({ status: briefings.status }).from(briefings).where(eq(briefings.slug, briefing.slug))
      : [];
    if (existing?.status === "published") {
      outcome = "conflict";
      return NextResponse.json({ error: "Hourly edition already published." }, { status: 409 });
    }

    const edition = {
      ...briefing,
      sourcesCovered: derivedSourcesCovered,
      itemCount: items.length,
      status: targetStatus,
      publishedAt,
      updatedAt: now,
    };
    const insertEdition = db.insert(briefings).values(edition);
    const newHour = hourly && !existing;
    // Check the draft status again under the row lock. Only the winning write
    // returns an ID for the stories, so a competing publisher cannot change them.
    const writeEdition = newHour
      ? insertEdition
      : insertEdition.onConflictDoUpdate({
          target: briefings.slug,
          set: edition,
          setWhere: hourly ? eq(briefings.status, "draft") : undefined,
        });
    const savedEdition = db.$with("saved_edition").as(
      writeEdition.returning({ id: briefings.id, slug: briefings.slug, status: briefings.status })
    );

    const itemValues = items.map((item) => {
      const uniquePlatforms = new Set<string>([
        item.primarySource,
        ...item.sources.map((s) => s.platform),
      ]);
      const crossSourceCount = hourly ? uniquePlatforms.size : item.crossSourceCount ?? uniquePlatforms.size;

      return {
        briefingId: sql`(select id from saved_edition)`,
        slug: item.slug,
        title: item.title,
        originalTitle: item.originalTitle ?? null,
        oneLiner: item.oneLiner,
        deepDive: item.deepDive,
        whyItMatters: item.whyItMatters,
        communityPulse: item.communityPulse ?? null,
        category: item.category,
        tags: item.tags,
        importanceScore: item.importanceScore,
        signalStrength: item.signalStrength,
        crossSourceCount,
        primarySource: item.primarySource,
        primaryUrl: item.primaryUrl,
        sources: item.sources,
        coverImageUrl: item.coverImageUrl ?? null,
        coverAccentColor: item.coverAccentColor ?? null,
        coverKicker: item.coverKicker ?? null,
        coverHeadline: item.coverHeadline ?? null,
        status: targetStatus,
        publishedAt,
        updatedAt: now,
      };
    });

    const explicitKickerSlugs = items
      .filter((item) => item.coverKicker !== undefined)
      .map((item) => item.slug);
    const explicitHeadlineSlugs = items
      .filter((item) => item.coverHeadline !== undefined)
      .map((item) => item.slug);

    const insertItems = db.insert(trendItems).values(itemValues);
    const writeItems = newHour
      ? insertItems
      : insertItems.onConflictDoUpdate({
          target: trendItems.slug,
          set: {
            briefingId: sql`excluded.briefing_id`,
            title: sql`excluded.title`,
            originalTitle: sql`excluded.original_title`,
            oneLiner: sql`excluded.one_liner`,
            deepDive: sql`excluded.deep_dive`,
            whyItMatters: sql`excluded.why_it_matters`,
            communityPulse: sql`excluded.community_pulse`,
            category: sql`excluded.category`,
            tags: sql`excluded.tags`,
            importanceScore: sql`excluded.importance_score`,
            signalStrength: sql`excluded.signal_strength`,
            crossSourceCount: sql`excluded.cross_source_count`,
            primarySource: sql`excluded.primary_source`,
            primaryUrl: sql`excluded.primary_url`,
            sources: sql`excluded.sources`,
            coverImageUrl: sql`coalesce(excluded.cover_image_url, ${trendItems.coverImageUrl})`,
            coverAccentColor: sql`coalesce(excluded.cover_accent_color, ${trendItems.coverAccentColor})`,
            coverKicker:
              explicitKickerSlugs.length > 0
                ? sql`case when excluded.slug = any(array[${sql.join(
                    explicitKickerSlugs.map((s) => sql`${s}`),
                    sql`, `
                  )}]::text[]) then excluded.cover_kicker else ${trendItems.coverKicker} end`
                : trendItems.coverKicker,
            coverHeadline:
              explicitHeadlineSlugs.length > 0
                ? sql`case when excluded.slug = any(array[${sql.join(
                    explicitHeadlineSlugs.map((s) => sql`${s}`),
                    sql`, `
                  )}]::text[]) then excluded.cover_headline else ${trendItems.coverHeadline} end`
                : trendItems.coverHeadline,
            status: sql`excluded.status`,
            publishedAt: sql`excluded.published_at`,
            updatedAt: sql`excluded.updated_at`,
          },
        });

    const savedItems = db.$with("saved_items").as(writeItems.returning({ id: trendItems.id }));
    const briefingId = sql`(select id from briefings where slug = ${briefing.slug})`;
    const runKey = run?.runKey ?? `${briefing.slug}:${targetStatus}`;
    const writeRun = db
      .insert(ingestRuns)
      .values({
        runKey,
        briefingId,
        status: run?.status ?? "success",
        sourcesScanned: run?.sourcesScanned ?? {},
        itemsIngested: items.length,
        durationMs: run?.durationMs ?? Math.round(performance.now() - startedAt),
        notes: run?.notes ?? null,
      })
      .onConflictDoUpdate({
        target: ingestRuns.runKey,
        set: {
          briefingId,
          status: run?.status ?? "success",
          sourcesScanned: run?.sourcesScanned ?? {},
          itemsIngested: items.length,
          durationMs:
            run?.durationMs ?? Math.round(performance.now() - startedAt),
          notes: run?.notes ?? null,
        },
      });

    // Neon executes the batch in one transaction. No half-published hourly editions.
    const [[upsertedBriefing]] = await db.batch([
      db.with(savedEdition, savedItems).select().from(savedEdition),
      writeRun,
    ]);

    let revalidated = false;
    let warmedPaths: string[] = [];
    if (publish) {
      revalidateTag("briefings", { expire: 0 });
      revalidateTag("trends", { expire: 0 });
      revalidatePath("/");
      revalidatePath("/archive");
      revalidatePath("/rss.xml");
      revalidatePath(`/briefings/${upsertedBriefing.slug}`);
      for (const item of items) {
        revalidatePath(`/trends/${item.slug}`);
      }
      revalidated = true;

      const topTrendPaths = [...items]
        .sort((a, b) => (b.importanceScore ?? 70) - (a.importanceScore ?? 70))
        .slice(0, 3)
        .map((item) => `/trends/${item.slug}`);

      warmedPaths = [
        "/",
        `/briefings/${upsertedBriefing.slug}`,
        "/archive",
        "/rss.xml",
        ...topTrendPaths,
      ];

      const origin = (request.nextUrl.origin || getSiteUrl()).replace(/\/+$/, "");
      const notificationPayload = {
        id: upsertedBriefing.id,
        slug: upsertedBriefing.slug,
        editionDate: briefing.editionDate,
        editionSlot: briefing.editionSlot,
        title: briefing.title,
        subtitle: briefing.subtitle,
        executiveSummary: briefing.executiveSummary,
        keyTakeaways: briefing.keyTakeaways,
        itemCount: items.length,
        items: items.map((item) => {
          const uniquePlatforms = new Set<string>([
            item.primarySource,
            ...item.sources.map((s) => s.platform),
          ]);
          return {
            slug: item.slug,
            title: item.title,
            oneLiner: item.oneLiner,
            category: item.category,
            importanceScore: item.importanceScore,
            crossSourceCount: hourly
              ? uniquePlatforms.size
              : item.crossSourceCount ?? uniquePlatforms.size,
          };
        }),
      };

      const pathsToWarm = [...warmedPaths];
      after(async () => {
        const tasks: Array<Promise<unknown>> = [
          dispatchBriefingNotifications(notificationPayload, {
            baseUrl: /^https?:\/\//.test(origin) ? origin : getSiteUrl(),
          }).catch((dispatchErr) => {
            console.error("[POST /api/ingest] notification dispatch failed:", dispatchErr);
          }),
        ];

        if (/^https?:\/\//.test(origin)) {
          tasks.push(
            (async () => {
              const warmStart = performance.now();
              let okCount = 0;
              await Promise.allSettled(
                pathsToWarm.map(async (routePath) => {
                  try {
                    const res = await fetch(`${origin}${routePath}`, {
                      headers: {
                        "user-agent": "trend-radar-cache-warmer/1.0",
                      },
                      signal: AbortSignal.timeout(15_000),
                    });
                    // Drain body so the route finishes rendering into ISR cache cleanly
                    await res.arrayBuffer();
                    if (res.ok) okCount += 1;
                  } catch (warmErr) {
                    console.warn(
                      `[POST /api/ingest] warmup failed for ${routePath}:`,
                      warmErr
                    );
                  }
                })
              );
              safeMetric(
                "ingest.warmup_duration_ms",
                Math.round(performance.now() - warmStart),
                {
                  outcome: okCount === pathsToWarm.length ? "success" : "partial",
                }
              );
            })()
          );
        }

        await Promise.allSettled(tasks);
      });
    }

    outcome = publish ? "published" : "draft_saved";
    safeMetric("ingest.items_upserted", items.length, {
      mode: publish ? "publish" : "draft",
    });

    return NextResponse.json({
      ok: true,
      briefingId: upsertedBriefing.id,
      slug: upsertedBriefing.slug,
      status: upsertedBriefing.status,
      itemsUpserted: items.length,
      revalidated,
      warmedPaths,
    });
  } catch (error) {
    const dbError = (error instanceof Error ? error.cause ?? error : error) as {
      code?: string;
      table?: string;
      column?: string;
    };
    // A lost draft race leaves saved_edition empty. The non-null FK aborts the batch.
    const lostDraftRace = dbError?.code === "23502" &&
      dbError.table === "trend_items" && dbError.column === "briefing_id";
    if (dbError?.code === "23505" || lostDraftRace) {
      outcome = "conflict";
      return NextResponse.json({ error: "Edition or story slug already exists." }, { status: 409 });
    }
    outcome = "error";
    console.error("[POST /api/ingest] unexpected error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to ingest briefing." },
      { status: 500 }
    );
  } finally {
    safeMetric("ingest.request", 1, { outcome });
    safeMetric("ingest.duration_ms", Math.round(performance.now() - startedAt), {
      outcome,
    });
  }
}
