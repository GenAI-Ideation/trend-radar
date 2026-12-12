import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { metric } from "@vercel/functions";
import { getDb, isDatabaseConfigured } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { briefings, ingestRuns, trendItems } from "@/db/schema";
import { ingestPayloadSchema } from "@/lib/ingest-schema";

function verifyBearerSecret(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return false;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) return false;

  const actualBuf = Buffer.from(token, "utf8");
  const expectedBuf = Buffer.from(expectedSecret, "utf8");
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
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
      rawBody = await request.json();
    } catch {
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
    const targetStatus = publish ? "published" : "draft";
    const publishedAt = publish
      ? briefing.publishedAt
        ? new Date(briefing.publishedAt)
        : now
      : null;

    const derivedSourcesCovered =
      briefing.sourcesCovered && briefing.sourcesCovered.length > 0
        ? briefing.sourcesCovered
        : Array.from(
            new Set(
              items.flatMap((item) => [
                item.primarySource,
                ...item.sources.map((s) => s.platform),
              ])
            )
          );

    const [upsertedBriefing] = await db
      .insert(briefings)
      .values({
        slug: briefing.slug,
        editionDate: briefing.editionDate,
        editionSlot: briefing.editionSlot,
        title: briefing.title,
        subtitle: briefing.subtitle,
        executiveSummary: briefing.executiveSummary,
        keyTakeaways: briefing.keyTakeaways,
        sourcesCovered: derivedSourcesCovered,
        itemCount: items.length,
        status: targetStatus,
        publishedAt,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: briefings.slug,
        set: {
          editionDate: briefing.editionDate,
          editionSlot: briefing.editionSlot,
          title: briefing.title,
          subtitle: briefing.subtitle,
          executiveSummary: briefing.executiveSummary,
          keyTakeaways: briefing.keyTakeaways,
          sourcesCovered: derivedSourcesCovered,
          itemCount: items.length,
          status: targetStatus,
          publishedAt,
          updatedAt: now,
        },
      })
      .returning({
        id: briefings.id,
        slug: briefings.slug,
        status: briefings.status,
      });

    for (const item of items) {
      const uniquePlatforms = new Set<string>([
        item.primarySource,
        ...item.sources.map((s) => s.platform),
      ]);
      const crossSourceCount =
        item.crossSourceCount ?? Math.max(1, uniquePlatforms.size);

      await db
        .insert(trendItems)
        .values({
          briefingId: upsertedBriefing.id,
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
          status: targetStatus,
          publishedAt,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: trendItems.slug,
          set: {
            briefingId: upsertedBriefing.id,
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
            status: targetStatus,
            publishedAt,
            updatedAt: now,
          },
        });
    }

    const runKey = run?.runKey ?? `${briefing.slug}:${targetStatus}`;
    await db
      .insert(ingestRuns)
      .values({
        runKey,
        briefingId: upsertedBriefing.id,
        status: run?.status ?? "success",
        sourcesScanned: run?.sourcesScanned ?? {},
        itemsIngested: items.length,
        durationMs: run?.durationMs ?? Math.round(performance.now() - startedAt),
        notes: run?.notes ?? null,
      })
      .onConflictDoUpdate({
        target: ingestRuns.runKey,
        set: {
          briefingId: upsertedBriefing.id,
          status: run?.status ?? "success",
          sourcesScanned: run?.sourcesScanned ?? {},
          itemsIngested: items.length,
          durationMs:
            run?.durationMs ?? Math.round(performance.now() - startedAt),
          notes: run?.notes ?? null,
        },
      });

    let revalidated = false;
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
    }

    outcome = publish ? "published" : "draft_saved";
    metric("ingest.items_upserted", items.length, {
      mode: publish ? "publish" : "draft",
    });

    return NextResponse.json({
      ok: true,
      briefingId: upsertedBriefing.id,
      slug: upsertedBriefing.slug,
      status: upsertedBriefing.status,
      itemsUpserted: items.length,
      revalidated,
    });
  } catch (error) {
    outcome = "error";
    console.error("[POST /api/ingest] unexpected error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to ingest briefing." },
      { status: 500 }
    );
  } finally {
    metric("ingest.request", 1, { outcome });
    metric("ingest.duration_ms", Math.round(performance.now() - startedAt), {
      outcome,
    });
  }
}
