import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { metric } from "@vercel/functions";
import { getDb, isDatabaseConfigured } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { briefings, trendItems } from "@/db/schema";
import { verifyBearerSecret } from "@/lib/ingest-auth";
import {
  COVER_PATCH_MAX_BYTES,
  PayloadTooLargeError,
  isValidMediaSlug,
  readJsonBodyWithLimit,
} from "@/lib/media-validation.mjs";
import { coverUpdatePayloadSchema } from "@/lib/publish-schema.mjs";

export const runtime = "nodejs";

function safeMetric(
  name: string,
  value: number,
  tags?: Record<string, string>
): void {
  try {
    metric(name, value, tags);
  } catch {
    // Metrics must never break cover updates
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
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

    const { slug } = await context.params;
    if (!isValidMediaSlug(slug)) {
      outcome = "invalid_slug";
      return NextResponse.json(
        { ok: false, error: "Invalid trend slug." },
        { status: 400 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await readJsonBodyWithLimit(request, COVER_PATCH_MAX_BYTES);
    } catch (err) {
      if (err instanceof PayloadTooLargeError) {
        outcome = "payload_too_large";
        return NextResponse.json(
          {
            ok: false,
            error: `Request body exceeds maximum size of ${COVER_PATCH_MAX_BYTES} bytes.`,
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

    const parsed = coverUpdatePayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      outcome = "validation_error";
      return NextResponse.json(
        {
          ok: false,
          error: "Invalid cover update payload.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    await ensureSchema();
    const db = getDb();

    const updateSet: {
      coverImageUrl?: string | null;
      coverAccentColor?: string | null;
      coverKicker?: string | null;
      coverHeadline?: string | null;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };
    if (parsed.data.coverImageUrl !== undefined) {
      updateSet.coverImageUrl = parsed.data.coverImageUrl;
    }
    if (parsed.data.coverAccentColor !== undefined) {
      updateSet.coverAccentColor = parsed.data.coverAccentColor;
    } else if (parsed.data.coverImageUrl === null) {
      updateSet.coverAccentColor = null;
    }
    if (parsed.data.coverKicker !== undefined) {
      updateSet.coverKicker = parsed.data.coverKicker;
    }
    if (parsed.data.coverHeadline !== undefined) {
      updateSet.coverHeadline = parsed.data.coverHeadline;
    }

    const [updated] = await db
      .update(trendItems)
      .set(updateSet)
      .where(eq(trendItems.slug, slug))
      .returning({
        slug: trendItems.slug,
        briefingId: trendItems.briefingId,
        coverImageUrl: trendItems.coverImageUrl,
        coverAccentColor: trendItems.coverAccentColor,
        coverKicker: trendItems.coverKicker,
        coverHeadline: trendItems.coverHeadline,
      });

    if (!updated) {
      outcome = "not_found";
      return NextResponse.json(
        { ok: false, error: "Trend item not found." },
        { status: 404 }
      );
    }

    const [parentBriefing] = await db
      .select({ slug: briefings.slug })
      .from(briefings)
      .where(eq(briefings.id, updated.briefingId))
      .limit(1);

    revalidateTag("trends", { expire: 0 });
    revalidateTag("briefings", { expire: 0 });
    revalidatePath("/");
    revalidatePath("/archive");
    revalidatePath(`/trends/${slug}`);
    if (parentBriefing?.slug) {
      revalidatePath(`/briefings/${parentBriefing.slug}`);
    }

    outcome = "success";
    return NextResponse.json({
      ok: true,
      slug: updated.slug,
      coverImageUrl: updated.coverImageUrl,
      coverAccentColor: updated.coverAccentColor,
      coverKicker: updated.coverKicker,
      coverHeadline: updated.coverHeadline,
    });
  } catch (error) {
    outcome = "error";
    console.error("[PATCH /api/trends/[slug]/cover] unexpected error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to update trend cover." },
      { status: 500 }
    );
  } finally {
    safeMetric("trends.cover_update", 1, { outcome });
    safeMetric(
      "trends.cover_update_duration_ms",
      Math.round(performance.now() - startedAt),
      { outcome }
    );
  }
}
