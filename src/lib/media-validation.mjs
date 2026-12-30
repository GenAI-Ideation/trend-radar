/**
 * Pure media & cover validation utilities shared by schemas, API routes, and tests.
 * Zero framework or database dependencies.
 */

export const MEDIA_MAX_BYTES = 512 * 1024; // 512 KB hard cap

export const MEDIA_SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,120}$/;

export const COVER_IMAGE_URL_REGEX =
  /^\/api\/media\/[a-z0-9][a-z0-9-]{1,120}(?:\?v=[a-f0-9]{8,64})?$/;

export const COVER_ACCENT_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export class PayloadTooLargeError extends Error {
  /** @param {number} maxBytes */
  constructor(maxBytes) {
    super(`Payload exceeds maximum allowed size of ${maxBytes} bytes.`);
    this.name = "PayloadTooLargeError";
    this.maxBytes = maxBytes;
  }
}

/**
 * Validate a media/trend slug strictly (prevents path traversal & injection).
 * @param {unknown} value
 * @returns {value is string}
 */
export function isValidMediaSlug(value) {
  return typeof value === "string" && MEDIA_SLUG_REGEX.test(value);
}

/**
 * Validate a same-origin cover image URL (strict allowlist: /api/media/<slug>[?v=<hex>]).
 * Rejects external URLs, protocol-relative URLs, javascript:, data:, and traversal.
 * @param {unknown} value
 * @returns {value is string}
 */
export function isValidCoverImageUrl(value) {
  return typeof value === "string" && COVER_IMAGE_URL_REGEX.test(value);
}

/**
 * Validate a 6-digit hex accent color (#RRGGBB).
 * @param {unknown} value
 * @returns {value is string}
 */
export function isValidCoverAccentColor(value) {
  return typeof value === "string" && COVER_ACCENT_COLOR_REGEX.test(value);
}

/**
 * Extract the validated media slug from a same-origin cover URL.
 * @param {string | null | undefined} coverUrl
 * @returns {string | null}
 */
export function extractMediaSlugFromCoverUrl(coverUrl) {
  if (!isValidCoverImageUrl(coverUrl)) return null;
  const withoutPrefix = coverUrl.slice("/api/media/".length);
  const qIdx = withoutPrefix.indexOf("?");
  const slug = qIdx === -1 ? withoutPrefix : withoutPrefix.slice(0, qIdx);
  return isValidMediaSlug(slug) ? slug : null;
}

/**
 * Strictly inspect actual binary magic bytes to determine image MIME type.
 * Returns "image/webp" | "image/png" | "image/jpeg" | null.
 * @param {Uint8Array} bytes
 * @returns {"image/webp" | "image/png" | "image/jpeg" | null}
 */
export function detectImageMagic(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 12) {
    return null;
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50 // P
  ) {
    return "image/webp";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  return null;
}

/**
 * Stream a Web ReadableStream (or Request body) into a Uint8Array while enforcing
 * a hard byte ceiling BEFORE buffering unbounded memory.
 * @param {ReadableStream<Uint8Array> | null | undefined} stream
 * @param {number} maxBytes
 * @returns {Promise<Uint8Array>}
 */
export async function readStreamWithLimit(stream, maxBytes) {
  if (!stream) return new Uint8Array(0);
  const reader = stream.getReader();
  /** @type {Uint8Array[]} */
  const chunks = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new PayloadTooLargeError(maxBytes);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

/**
 * Match an ETag against an HTTP If-None-Match header (supports weak tags & lists).
 * @param {string | null | undefined} ifNoneMatch
 * @param {string} etag
 * @returns {boolean}
 */
export function matchesIfNoneMatch(ifNoneMatch, etag) {
  if (!ifNoneMatch) return false;
  const trimmed = ifNoneMatch.trim();
  if (trimmed === "*") return true;
  const normalize = (tag) => tag.trim().replace(/^W\//i, "");
  const target = normalize(etag);
  return trimmed.split(",").some((part) => normalize(part) === target);
}
