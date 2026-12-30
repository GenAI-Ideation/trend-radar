import { NextResponse, type NextRequest } from "next/server";
import { getMediaStorageBackend, getTrendMedia } from "@/lib/media-storage";
import {
  isValidMediaSlug,
  matchesIfNoneMatch,
} from "@/lib/media-validation.mjs";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!isValidMediaSlug(slug)) {
    return NextResponse.json(
      { ok: false, error: "Invalid media slug." },
      { status: 400 }
    );
  }

  if (getMediaStorageBackend() === "unconfigured") {
    return NextResponse.json(
      { ok: false, error: "Media storage is not configured." },
      { status: 503 }
    );
  }

  try {
    const record = await getTrendMedia(slug);
    if (!record) {
      return NextResponse.json(
        { ok: false, error: "Media not found." },
        { status: 404 }
      );
    }

    const etag = `"${record.sha256}"`;
    const versionParam = request.nextUrl.searchParams.get("v")?.trim() ?? "";
    const isImmutableVersion =
      versionParam.length >= 8 &&
      (versionParam === record.sha256.slice(0, 8) ||
        versionParam === record.sha256);

    const cacheControl = isImmutableVersion
      ? "public, max-age=31536000, s-maxage=31536000, immutable"
      : "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";

    const sharedHeaders: Record<string, string> = {
      ETag: etag,
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*",
    };

    if (matchesIfNoneMatch(request.headers.get("if-none-match"), etag)) {
      return new Response(null, {
        status: 304,
        headers: sharedHeaders,
      });
    }

    return new Response(Buffer.from(record.bytes), {
      status: 200,
      headers: {
        ...sharedHeaders,
        "Content-Type": record.contentType,
        "Content-Length": String(record.bytes.byteLength),
      },
    });
  } catch (error) {
    console.error(`[GET /api/media/${slug}] unexpected error:`, error);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch media asset." },
      { status: 500 }
    );
  }
}
