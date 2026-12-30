/**
 * Pure media & cover validation utilities shared by schemas, API routes, and tests.
 * Zero framework or database dependencies.
 */

export const MEDIA_MAX_BYTES = 512 * 1024; // 512 KB hard cap for images
export const COVER_PATCH_MAX_BYTES = 8 * 1024; // 8 KB cap for PATCH /api/trends/[slug]/cover
export const INGEST_MAX_BYTES = 4 * 1024 * 1024; // 4 MiB cap for POST /api/ingest

// Aligned with slugSchema in publish-schema.mjs (lowercase kebab-case, 2..140 chars)
export const MEDIA_SLUG_MAX_LENGTH = 140;
export const MEDIA_SLUG_REGEX = /^(?=.{2,140}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const COVER_IMAGE_URL_REGEX =
  /^\/api\/media\/(?=[a-z0-9-]{2,140}(?:\?|$))[a-z0-9]+(?:-[a-z0-9]+)*(?:\?v=[a-f0-9]{8,64})?$/;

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
 * Validate a media/trend slug strictly (2..140 char lowercase kebab-case).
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
 * Read unsigned 32-bit big-endian integer.
 * @param {Uint8Array} b
 * @param {number} off
 */
function readUint32BE(b, off) {
  return (
    ((b[off] << 24) | (b[off + 1] << 16) | (b[off + 2] << 8) | b[off + 3]) >>> 0
  );
}

/**
 * Read unsigned 32-bit little-endian integer.
 * @param {Uint8Array} b
 * @param {number} off
 */
function readUint32LE(b, off) {
  return (
    (b[off] | (b[off + 1] << 8) | (b[off + 2] << 16) | (b[off + 3] << 24)) >>> 0
  );
}

/**
 * Read unsigned 16-bit big-endian integer.
 * @param {Uint8Array} b
 * @param {number} off
 */
function readUint16BE(b, off) {
  return (b[off] << 8) | b[off + 1];
}

/**
 * Verify PNG structural integrity: signature + valid IHDR (non-zero W/H) + bounded chunks + IEND.
 * @param {Uint8Array} bytes
 */
function isValidPngStructure(bytes) {
  // Minimum valid PNG: 8 sig + 25 IHDR + 12 IEND = 45 bytes
  if (bytes.byteLength < 45) return false;
  if (
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47 ||
    bytes[4] !== 0x0d ||
    bytes[5] !== 0x0a ||
    bytes[6] !== 0x1a ||
    bytes[7] !== 0x0a
  ) {
    return false;
  }

  let offset = 8;
  let sawIhdr = false;
  let sawIend = false;
  let chunkCount = 0;

  while (offset + 12 <= bytes.byteLength) {
    chunkCount += 1;
    if (chunkCount > 4096) return false;
    const len = readUint32BE(bytes, offset);
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7]
    );
    const dataStart = offset + 8;
    const chunkEnd = dataStart + len + 4; // data + 4-byte CRC
    if (chunkEnd > bytes.byteLength) return false;

    if (chunkCount === 1) {
      if (type !== "IHDR" || len !== 13) return false;
      const width = readUint32BE(bytes, dataStart);
      const height = readUint32BE(bytes, dataStart + 4);
      if (width < 1 || height < 1 || width > 16384 || height > 16384) {
        return false;
      }
      sawIhdr = true;
    } else if (type === "IEND") {
      if (len !== 0) return false;
      sawIend = true;
      break;
    }

    offset = chunkEnd;
  }

  return sawIhdr && sawIend;
}

/**
 * Verify JPEG structural integrity: SOI (FF D8) + valid SOF with non-zero W/H + EOI (FF D9).
 * @param {Uint8Array} bytes
 */
function isValidJpegStructure(bytes) {
  if (bytes.byteLength < 32) return false;
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    return false;
  }

  // Confirm EOI (FF D9) exists near end of buffer (allow small trailing padding)
  let hasEoi = false;
  const searchStart = Math.max(2, bytes.byteLength - 64);
  for (let i = bytes.byteLength - 2; i >= searchStart; i -= 1) {
    if (bytes[i] === 0xff && bytes[i + 1] === 0xd9) {
      hasEoi = true;
      break;
    }
  }
  if (!hasEoi) return false;

  // Walk JPEG marker segments until SOS (0xDA) to confirm valid SOF dimensions
  let offset = 2;
  let sawSof = false;
  let sawSos = false;
  let guard = 0;

  while (offset + 4 <= bytes.byteLength && guard < 2048) {
    guard += 1;
    // Skip any fill 0xFF bytes
    while (offset < bytes.byteLength && bytes[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= bytes.byteLength) break;
    const marker = bytes[offset];
    offset += 1;

    // Standalone markers without length
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (marker === 0xd9) {
      break;
    }
    if (offset + 2 > bytes.byteLength) return false;
    const segLen = readUint16BE(bytes, offset);
    if (segLen < 2 || offset + segLen > bytes.byteLength) return false;

    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);

    if (isSof) {
      if (segLen < 8) return false;
      const height = readUint16BE(bytes, offset + 3);
      const width = readUint16BE(bytes, offset + 5);
      if (width < 1 || height < 1 || width > 16384 || height > 16384) {
        return false;
      }
      sawSof = true;
    }

    if (marker === 0xda) {
      sawSos = true;
      break;
    }

    offset += segLen;
  }

  return sawSof && sawSos;
}

/**
 * Verify WebP structural integrity: RIFF header + consistent size + WEBP + valid VP8/VP8L/VP8X chunk.
 * @param {Uint8Array} bytes
 */
function isValidWebpStructure(bytes) {
  if (bytes.byteLength < 26) return false;
  if (
    bytes[0] !== 0x52 || // R
    bytes[1] !== 0x49 || // I
    bytes[2] !== 0x46 || // F
    bytes[3] !== 0x46 || // F
    bytes[8] !== 0x57 || // W
    bytes[9] !== 0x45 || // E
    bytes[10] !== 0x42 || // B
    bytes[11] !== 0x50 // P
  ) {
    return false;
  }

  const riffSize = readUint32LE(bytes, 4);
  const declaredTotal = riffSize + 8;
  if (riffSize < 18 || declaredTotal > bytes.byteLength) {
    return false;
  }

  const chunkFourCC = String.fromCharCode(
    bytes[12],
    bytes[13],
    bytes[14],
    bytes[15]
  );
  if (chunkFourCC !== "VP8 " && chunkFourCC !== "VP8L" && chunkFourCC !== "VP8X") {
    return false;
  }

  const firstChunkSize = readUint32LE(bytes, 16);
  const paddedSize = firstChunkSize + (firstChunkSize & 1);
  if (firstChunkSize < 10 || 20 + paddedSize > declaredTotal) {
    return false;
  }

  // Format-specific header signature sanity check
  if (chunkFourCC === "VP8 ") {
    // Keyframe start code 9D 01 2A at chunk payload offset +3..+5
    if (
      bytes.byteLength < 30 ||
      bytes[23] !== 0x9d ||
      bytes[24] !== 0x01 ||
      bytes[25] !== 0x2a
    ) {
      return false;
    }
  } else if (chunkFourCC === "VP8L") {
    // Lossless signature byte 0x2F at chunk payload offset 0
    if (bytes[20] !== 0x2f) return false;
  } else if (chunkFourCC === "VP8X") {
    // VP8X payload is strictly 10 bytes with non-zero canvas width & height (stored as dim-1)
    if (firstChunkSize !== 10 || bytes.byteLength < 30) return false;
  }

  return true;
}

/**
 * Strictly inspect actual binary magic bytes AND structural integrity.
 * Returns "image/webp" | "image/png" | "image/jpeg" | null.
 * @param {Uint8Array} bytes
 * @returns {"image/webp" | "image/png" | "image/jpeg" | null}
 */
export function detectImageMagic(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 26) {
    return null;
  }
  if (isValidWebpStructure(bytes)) return "image/webp";
  if (isValidPngStructure(bytes)) return "image/png";
  if (isValidJpegStructure(bytes)) return "image/jpeg";
  return null;
}

/**
 * Stream a Web ReadableStream into a Uint8Array while enforcing a hard byte
 * ceiling BEFORE buffering unbounded memory.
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
 * Parse a Request JSON body with strict streaming byte limit.
 * Throws PayloadTooLargeError on overflow or SyntaxError on malformed JSON.
 * @param {Request} request
 * @param {number} maxBytes
 * @returns {Promise<unknown>}
 */
export async function readJsonBodyWithLimit(request, maxBytes) {
  const rawLength = request.headers.get("content-length");
  if (rawLength) {
    const declared = Number.parseInt(rawLength.trim(), 10);
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new PayloadTooLargeError(maxBytes);
    }
  }
  const bytes = await readStreamWithLimit(request.body, maxBytes);
  const text = new TextDecoder().decode(bytes);
  return JSON.parse(text);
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
