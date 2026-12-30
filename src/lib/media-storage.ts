import { createHash, createHmac } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { trendMedia } from "@/db/schema";
import { detectImageMagic } from "@/lib/media-validation.mjs";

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
  const region = process.env.AWS_REGION?.trim() || "auto";
  return {
    endpoint: endpoint.replace(/\/+$/, ""),
    bucket,
    accessKeyId,
    secretAccessKey,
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
    Authorization: authorization,
    ...extraHeaders,
  };
  return { url, headers: outHeaders };
}

function s3ObjectKey(slug: string): string {
  return `trend-radar/covers/${slug}`;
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
    const bytes = new Uint8Array(await res.arrayBuffer());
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

  await ensureSchema();
  const db = getDb();
  const [row] = await db
    .select()
    .from(trendMedia)
    .where(eq(trendMedia.slug, slug))
    .limit(1);

  if (!row) return null;
  const bytes = new Uint8Array(Buffer.from(row.dataBase64, "base64"));
  const detected = detectImageMagic(bytes);
  const contentType: MediaContentType =
    detected ??
    (row.contentType === "image/png" || row.contentType === "image/jpeg"
      ? row.contentType
      : "image/webp");

  return {
    slug: row.slug,
    contentType,
    sha256: row.sha256,
    sizeBytes: bytes.byteLength,
    bytes,
    updatedAt: row.updatedAt,
  };
}
