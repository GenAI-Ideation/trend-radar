import { NextResponse, type NextRequest } from "next/server";
import { metric } from "@vercel/functions";
import { trendsQuerySchema } from "@/lib/ingest-schema";
import { queryPublishedTrends } from "@/lib/queries";

export async function GET(request: NextRequest) {
  const startedAt = performance.now();
  let outcome = "error";

  try {
    const sp = request.nextUrl.searchParams;
    const rawParams = {
      q: sp.get("q") || undefined,
      category: sp.get("category") || undefined,
      source: sp.get("source") || undefined,
      signal: sp.get("signal") || undefined,
      briefing: sp.get("briefing") || undefined,
      sort: sp.get("sort") || undefined,
      limit: sp.get("limit") || undefined,
      offset: sp.get("offset") || undefined,
    };

    const parsed = trendsQuerySchema.safeParse(rawParams);
    if (!parsed.success) {
      outcome = "validation_error";
      return NextResponse.json(
        {
          ok: false,
          error: "Invalid query parameters",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const { items, total } = await queryPublishedTrends(parsed.data);
    outcome = "success";

    return NextResponse.json(
      {
        ok: true,
        items,
        total,
        limit: parsed.data.limit,
        offset: parsed.data.offset,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error) {
    outcome = "error";
    console.error("[GET /api/trends] unexpected error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to load trends." },
      { status: 500 }
    );
  } finally {
    metric("trends_api.request", 1, { outcome });
    metric(
      "trends_api.duration_ms",
      Math.round(performance.now() - startedAt),
      { outcome }
    );
  }
}
