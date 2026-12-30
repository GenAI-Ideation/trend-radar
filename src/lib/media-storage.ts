import { createHash, createHmac } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { trendMedia } from "@/db/schema";
import {
  MEDIA_MAX_BYTES,
  PayloadTooLargeError,
  detectImageMagic,
  readStreamWithLimit,
} from "@/lib/media-validation.mjs";

export type MediaContentType = "image/webp" | "image/png" | "image/jpeg";

export interface StoredMediaObject {
  slug: string;
  contentType: MediaContentType;
  sha256: string;
  sizeBytes: number;
  bytes: Uint8Array;
  updatedAt: Date;
}

interface S3Config {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
  region: string;
}

function getS3Config(): S3Config | null {
  const bucket = process.env.AWS_S3_BUCKET?.trim();
  const endpoint = process.env.AWS_ENDPOINT_URL_S3?.trim();
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  if (!bucket || !endpoint || !accessKeyId || !secretAccessKey) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(endpoint);
  } catch {
    throw new Error("Invalid AWS_ENDPOINT_URL_S3 URL.");
  }
  if (parsed.pathname && parsed.pathname !== "/") {
    throw new Error(
      `AWS_ENDPOINT_URL_S3 must not include a non-root path prefix (got '${parsed.pathname}').`
    );
  }

  const region = process.env.AWS_REGION?.trim() || "auto";
  const sessionToken = process.env.AWS_SESSION_TOKEN?.trim() || undefined;
  return {
    endpoint: parsed.origin,
    bucket,
    accessKeyId,
    secretAccessKey,
    sessionToken,
    region,
  };
}

export function getMediaStorageBackend(): "s3" | "neon" | "unconfigured" {
  if (getS3Config()) return "s3";
  if (isDatabaseConfigured()) return "neon";
  return "unconfigured";
}

function sha256Hex(data: Uint8Array | string): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

function buildS3SignedRequest(
  cfg: S3Config,
  method: "GET" | "PUT",
  objectKey: string,
  payload: Uint8Array,
  extraHeaders: Record<string, string> = {}
): { url: string; headers: Record<string, string> } {
  const encodedKey = objectKey
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
  const parsedEndpoint = new URL(cfg.endpoint);
  const canonicalUri = `/${encodeURIComponent(cfg.bucket)}/${encodedKey}`;
  const url = `${parsedEndpoint.origin}${canonicalUri}`;

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(payload);

  const rawHeaders: Record<string, string> = {
    host: parsedEndpoint.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  if (cfg.sessionToken) {
    rawHeaders["x-amz-security-token"] = cfg.sessionToken;
  }
  for (const [k, v] of Object.entries(extraHeaders)) {
    rawHeaders[k.toLowerCase()] = v.trim();
  }

  const sortedKeys = Object.keys(rawHeaders).sort();
  const canonicalHeaders = sortedKeys
    .map((k) => `${k}:${rawHeaders[k]}\n`)
    .join("");
  const signedHeaders = sortedKeys.join(";");

  const canonicalRequest = [
    method,
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${cfg.region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${cfg.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, cfg.region);
  const kService = hmacSha256(kRegion, "s3");
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning)
    .update(stringToSign)
    .digest("hex");

  const authorization = `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const outHeaders: Record<string, string> = {
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    ...(cfg.sessionToken ? { "x-amz-security-token": cfg.sessionToken } : {}),
    Authorization: authorization,
    ...extraHeaders,
  };
  return { url, headers: outHeaders };
}

function s3ObjectKey(slug: string): string {
  return `trend-radar/covers/${slug}`;
}

function isUndefinedTableError(error: unknown): boolean {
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

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function putTrendMedia(input: {
  slug: string;
  contentType: MediaContentType;
  bytes: Uint8Array;
}): Promise<{ sha256: string; sizeBytes: number; backend: "s3" | "neon" }> {
  const sha256 = sha256Hex(input.bytes);
  const sizeBytes = input.bytes.byteLength;
  const s3 = getS3Config();

  if (s3) {
    const req = buildS3SignedRequest(
      s3,
      "PUT",
      s3ObjectKey(input.slug),
      input.bytes,
      {
        "content-type": input.contentType,
        "x-amz-meta-sha256": sha256,
      }
    );
    const res = await fetch(req.url, {
      method: "PUT",
      headers: req.headers,
      body: Buffer.from(input.bytes),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(
        `S3 media upload failed (HTTP ${res.status}): ${detail.slice(0, 200)}`
      );
    }
    return { sha256, sizeBytes, backend: "s3" };
  }

  await ensureSchema();
  const db = getDb();
  const dataBase64 = Buffer.from(input.bytes).toString("base64");
  const now = new Date();

  await db
    .insert(trendMedia)
    .values({
      slug: input.slug,
      contentType: input.contentType,
      sha256,
      sizeBytes,
      dataBase64,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: trendMedia.slug,
      set: {
        contentType: input.contentType,
        sha256,
        sizeBytes,
        dataBase64,
        updatedAt: now,
      },
    });

  return { sha256, sizeBytes, backend: "neon" };
}

export async function getTrendMedia(
  slug: string
): Promise<StoredMediaObject | null> {
  const s3 = getS3Config();
  if (s3) {
    const req = buildS3SignedRequest(
      s3,
      "GET",
      s3ObjectKey(slug),
      new Uint8Array(0)
    );
    const res = await fetch(req.url, {
      method: "GET",
      headers: req.headers,
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 404) return null;
    if (!res.ok) {
      throw new Error(`S3 media fetch failed (HTTP ${res.status})`);
    }
    let bytes: Uint8Array;
    try {
      bytes = await readStreamWithLimit(res.body, MEDIA_MAX_BYTES);
    } catch (err) {
      if (err instanceof PayloadTooLargeError) {
        return null;
      }
      throw err;
    }
    const detected = detectImageMagic(bytes);
    if (!detected) return null;
    const sha256 =
      res.headers.get("x-amz-meta-sha256")?.trim() || sha256Hex(bytes);
    const lastModified = res.headers.get("last-modified");
    return {
      slug,
      contentType: detected,
      sha256,
      sizeBytes: bytes.byteLength,
      bytes,
      updatedAt: lastModified ? new Date(lastModified) : new Date(),
    };
  }

  if (!isDatabaseConfigured()) {
    return null;
  }

  const db = getDb();
  const fetchRow = () =>
    withTimeout(
      db
        .select()
        .from(trendMedia)
        .where(eq(trendMedia.slug, slug))
        .limit(1),
      8_000,
      "Neon media read"
    );

  // Avoid running ensureSchema() (and its ALTER TABLE lock) on cold public GETs;
  // only initialize schema if trend_media does not exist yet (42P01).
  let rows;
  try {
    rows = await fetchRow();
  } catch (error) {
    if (isUndefinedTableError(error)) {
      await ensureSchema();
      rows = await fetchRow();
    } else {
      throw error;
    }
  }

  const row = rows[0];
  if (!row) return null;
  const bytes = new Uint8Array(Buffer.from(row.dataBase64, "base64"));
  const detected = detectImageMagic(bytes);
  if (!detected) return null;

  return {
    slug: row.slug,
    contentType: detected,
    sha256: row.sha256,
    sizeBytes: bytes.byteLength,
    bytes,
    updatedAt: row.updatedAt,
  };
}
