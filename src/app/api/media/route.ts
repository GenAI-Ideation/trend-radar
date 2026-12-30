import { NextResponse, type NextRequest } from "next/server";
import { metric } from "@vercel/functions";
import { verifyBearerSecret } from "@/lib/ingest-auth";
import { getMediaStorageBackend, putTrendMedia } from "@/lib/media-storage";
import {
  MEDIA_MAX_BYTES,
  PayloadTooLargeError,
  detectImageMagic,
  isValidMediaSlug,
  readStreamWithLimit,
} from "@/lib/media-validation.mjs";

export const runtime = "nodejs";

const MULTIPART_MAX_BYTES = MEDIA_MAX_BYTES + 32 * 1024;
const JSON_MAX_BYTES = Math.ceil((MEDIA_MAX_BYTES * 4) / 3) + 4096;

function safeMetric(
  name: string,
  value: number,
  tags?: Record<string, string>
): void {
  try {
    metric(name, value, tags);
  } catch {
    // Metrics must never disrupt media uploads
  }
}

function parseContentLength(headerVal: string | null): number | null {
  if (!headerVal) return null;
  const parsed = Number.parseInt(headerVal.trim(), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export async function POST(request: NextRequest) {
  const startedAt = performance.now();
  let outcome = "error";
  let backend: string = "unknown";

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

    const storageBackend = getMediaStorageBackend();
    backend = storageBackend;
    if (storageBackend === "unconfigured") {
      outcome = "storage_unconfigured";
      return NextResponse.json(
        { ok: false, error: "Media storage is not configured on the server." },
        { status: 503 }
      );
    }

    const contentTypeHeader = (
      request.headers.get("content-type") ?? ""
    ).toLowerCase();
    const declaredLength = parseContentLength(
      request.headers.get("content-length")
    );

    let slug: unknown =
      request.nextUrl.searchParams.get("slug")?.trim() ||
      request.headers.get("x-media-slug")?.trim() ||
      "";
    let imageBytes: Uint8Array;

    if (contentTypeHeader.includes("multipart/form-data")) {
      if (declaredLength !== null && declaredLength > MULTIPART_MAX_BYTES) {
        outcome = "payload_too_large";
        return NextResponse.json(
          { ok: false, error: `Media upload exceeds ${MEDIA_MAX_BYTES} byte limit.` },
          { status: 413 }
        );
      }

      const rawBody = await readStreamWithLimit(
        request.body,
        MULTIPART_MAX_BYTES
      );
      const boundedResponse = new Response(Buffer.from(rawBody), {
        headers: {
          "content-type": request.headers.get("content-type") ?? "multipart/form-data",
        },
      });
      let formData: FormData;
      try {
        formData = await boundedResponse.formData();
      } catch {
        outcome = "invalid_multipart";
        return NextResponse.json(
          { ok: false, error: "Invalid multipart/form-data payload." },
          { status: 400 }
        );
      }

      const formSlug = formData.get("slug");
      if (typeof formSlug === "string" && formSlug.trim()) {
        slug = formSlug.trim();
      }
      const fileEntry = formData.get("file");
      if (!fileEntry || typeof fileEntry === "string") {
        outcome = "missing_file";
        return NextResponse.json(
          { ok: false, error: "Multipart upload must include a binary 'file' field." },
          { status: 400 }
        );
      }
      if (fileEntry.size > MEDIA_MAX_BYTES) {
        outcome = "payload_too_large";
        return NextResponse.json(
          { ok: false, error: `Image exceeds maximum size of ${MEDIA_MAX_BYTES} bytes.` },
          { status: 413 }
        );
      }
      imageBytes = new Uint8Array(await fileEntry.arrayBuffer());
    } else if (contentTypeHeader.includes("application/json")) {
      if (declaredLength !== null && declaredLength > JSON_MAX_BYTES) {
        outcome = "payload_too_large";
        return NextResponse.json(
          { ok: false, error: `Media JSON payload exceeds ${MEDIA_MAX_BYTES} byte image limit.` },
          { status: 413 }
        );
      }

      const rawBody = await readStreamWithLimit(request.body, JSON_MAX_BYTES);
      let body: unknown;
      try {
        body = JSON.parse(new TextDecoder().decode(rawBody));
      } catch {
        outcome = "invalid_json";
        return NextResponse.json(
          { ok: false, error: "Request body must be valid JSON." },
          { status: 400 }
        );
      }

      if (!body || typeof body !== "object") {
        outcome = "validation_error";
        return NextResponse.json(
          { ok: false, error: "JSON payload must be an object." },
          { status: 400 }
        );
      }

      const rec = body as Record<string, unknown>;
      if (typeof rec.slug === "string" && rec.slug.trim()) {
        slug = rec.slug.trim();
      }
      if (typeof rec.dataBase64 !== "string" || rec.dataBase64.trim().length === 0) {
        outcome = "validation_error";
        return NextResponse.json(
          { ok: false, error: "JSON upload requires non-empty 'dataBase64'." },
          { status: 400 }
        );
      }
      const cleanB64 = rec.dataBase64.replace(/\s+/g, "");
      if (!/^[A-Za-z0-9+/]+=*$/.test(cleanB64)) {
        outcome = "validation_error";
        return NextResponse.json(
          { ok: false, error: "dataBase64 is not valid base64." },
          { status: 400 }
        );
      }
      imageBytes = new Uint8Array(Buffer.from(cleanB64, "base64"));
    } else {
      // Raw binary upload (image/webp, image/png, image/jpeg, application/octet-stream)
      if (declaredLength !== null && declaredLength > MEDIA_MAX_BYTES) {
        outcome = "payload_too_large";
        return NextResponse.json(
          { ok: false, error: `Image exceeds maximum size of ${MEDIA_MAX_BYTES} bytes.` },
          { status: 413 }
        );
      }
      imageBytes = await readStreamWithLimit(request.body, MEDIA_MAX_BYTES);
    }

    if (!isValidMediaSlug(slug)) {
      outcome = "invalid_slug";
      return NextResponse.json(
        {
          ok: false,
          error:
            "Invalid slug: must be 2-140 char lowercase kebab-case (pass via multipart 'slug', JSON 'slug', ?slug=, or x-media-slug).",
        },
        { status: 400 }
      );
    }

    if (imageBytes.byteLength === 0) {
      outcome = "empty_body";
      return NextResponse.json(
        { ok: false, error: "Uploaded image is empty." },
        { status: 400 }
      );
    }

    if (imageBytes.byteLength > MEDIA_MAX_BYTES) {
      outcome = "payload_too_large";
      return NextResponse.json(
        { ok: false, error: `Image exceeds maximum size of ${MEDIA_MAX_BYTES} bytes.` },
        { status: 413 }
      );
    }

    const detectedType = detectImageMagic(imageBytes);
    if (!detectedType) {
      outcome = "invalid_magic";
      return NextResponse.json(
        {
          ok: false,
          error:
            "Unsupported or corrupted image format. Magic bytes must be valid WebP, PNG, or JPEG.",
        },
        { status: 415 }
      );
    }

    const saved = await putTrendMedia({
      slug,
      contentType: detectedType,
      bytes: imageBytes,
    });
    backend = saved.backend;

    const sha8 = saved.sha256.slice(0, 8);
    const url = `/api/media/${slug}?v=${sha8}`;
    outcome = "success";

    safeMetric("media.bytes", saved.sizeBytes, {
      content_type: detectedType,
      backend: saved.backend,
    });

    return NextResponse.json({
      ok: true,
      slug,
      url,
      sha256: saved.sha256,
      sizeBytes: saved.sizeBytes,
      contentType: detectedType,
    });
  } catch (error) {
    if (error instanceof PayloadTooLargeError) {
      outcome = "payload_too_large";
      return NextResponse.json(
        { ok: false, error: `Image exceeds maximum size of ${MEDIA_MAX_BYTES} bytes.` },
        { status: 413 }
      );
    }
    outcome = "error";
    console.error("[POST /api/media] unexpected error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to store media asset." },
      { status: 500 }
    );
  } finally {
    safeMetric("media.upload", 1, { outcome, backend });
    safeMetric(
      "media.upload_duration_ms",
      Math.round(performance.now() - startedAt),
      { outcome, backend }
    );
  }
}
