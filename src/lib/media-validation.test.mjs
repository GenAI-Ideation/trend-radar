import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  MEDIA_MAX_BYTES,
  PayloadTooLargeError,
  detectImageMagic,
  extractMediaSlugFromCoverUrl,
  isValidCoverAccentColor,
  isValidCoverImageUrl,
  isValidMediaSlug,
  matchesIfNoneMatch,
  readStreamWithLimit,
} from "./media-validation.mjs";
import {
  coverUpdatePayloadSchema,
  ingestPayloadSchema,
} from "./publish-schema.mjs";
import { verifyBearerSecret } from "./ingest-auth.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

test("detectImageMagic accepts valid WebP, PNG, JPEG and rejects spoofed/corrupt payloads", () => {
  const webp = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    0x56, 0x50, 0x38, 0x20,
  ]);
  const png = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  ]);
  const jpeg = new Uint8Array([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
  ]);

  assert.equal(detectImageMagic(webp), "image/webp");
  assert.equal(detectImageMagic(png), "image/png");
  assert.equal(detectImageMagic(jpeg), "image/jpeg");

  const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>");
  const html = new TextEncoder().encode("<!doctype html><html><body>xss</body></html>");
  const riffWav = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45,
  ]);
  const tiny = new Uint8Array([0xff, 0xd8, 0xff]);

  assert.equal(detectImageMagic(svg), null);
  assert.equal(detectImageMagic(html), null);
  assert.equal(detectImageMagic(riffWav), null);
  assert.equal(detectImageMagic(tiny), null);
});

test("readStreamWithLimit enforces 512 KB cap BEFORE buffering unbounded memory", async () => {
  assert.equal(MEDIA_MAX_BYTES, 512 * 1024);

  let pulledChunks = 0;
  const oversizedStream = new ReadableStream({
    pull(controller) {
      pulledChunks += 1;
      controller.enqueue(new Uint8Array(128 * 1024)); // 128 KB per chunk
      if (pulledChunks >= 50) controller.close();
    },
  });

  await assert.rejects(
    () => readStreamWithLimit(oversizedStream, MEDIA_MAX_BYTES),
    PayloadTooLargeError
  );
  // Must cancel as soon as 5th 128KB chunk crosses 512KB (640KB), never pulling all 50 chunks
  assert.ok(pulledChunks <= 6, `Expected early abort, pulled ${pulledChunks} chunks`);

  const exactStream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(256 * 1024));
      controller.enqueue(new Uint8Array(256 * 1024));
      controller.close();
    },
  });
  const okBytes = await readStreamWithLimit(exactStream, MEDIA_MAX_BYTES);
  assert.equal(okBytes.byteLength, MEDIA_MAX_BYTES);
});

test("slug validation rejects traversal, uppercase, spaces, and oversize strings", () => {
  assert.equal(isValidMediaSlug("2026-12-30-h20-confusedtcp-linux-kernel-rce"), true);
  assert.equal(isValidMediaSlug("ab"), true);

  for (const bad of [
    "",
    "a",
    "-leading-dash",
    "UpperCase",
    "../etc/passwd",
    "foo/bar",
    "foo bar",
    "foo?bar=1",
    "a".repeat(122),
    null,
    undefined,
  ]) {
    assert.equal(isValidMediaSlug(bad), false, `Expected invalid slug: ${String(bad)}`);
  }
});

test("coverImageUrl allowlist & coverAccentColor reject external, javascript:, data:, and XSS payloads", () => {
  assert.equal(
    isValidCoverImageUrl("/api/media/2026-12-30-h20-confusedtcp?v=a1b2c3d4"),
    true
  );
  assert.equal(
    isValidCoverImageUrl("/api/media/2026-12-30-h20-confusedtcp"),
    true
  );
  assert.equal(
    extractMediaSlugFromCoverUrl("/api/media/2026-12-30-h20-confusedtcp?v=a1b2c3d4"),
    "2026-12-30-h20-confusedtcp"
  );

  for (const badUrl of [
    "javascript:alert(1)",
    "data:image/webp;base64,UklGRh4=",
    "https://evil.example.com/api/media/foo",
    "http://localhost:3000/api/media/foo",
    "//evil.example.com/api/media/foo",
    "/api/media/../secret",
    "/api/media/foo?v=<script>",
    "/api/media/foo?v=123",
    "/studio/fluted-glass.jpg",
    "",
  ]) {
    assert.equal(isValidCoverImageUrl(badUrl), false, `Expected rejected coverUrl: ${badUrl}`);
    assert.equal(extractMediaSlugFromCoverUrl(badUrl), null);
    assert.equal(
      coverUpdatePayloadSchema.safeParse({ coverImageUrl: badUrl }).success,
      false
    );
  }

  assert.equal(isValidCoverAccentColor("#FF2A4B"), true);
  assert.equal(isValidCoverAccentColor("#d4ff00"), true);
  for (const badColor of ["#FFF", "FF2A4B", "red", "#GGGGGG", "url(javascript:1)", ""]) {
    assert.equal(isValidCoverAccentColor(badColor), false, `Expected rejected color: ${badColor}`);
    assert.equal(
      coverUpdatePayloadSchema.safeParse({
        coverImageUrl: "/api/media/valid-slug?v=deadbeef",
        coverAccentColor: badColor,
      }).success,
      false
    );
  }

  // Clearing cover with null is valid
  assert.equal(
    coverUpdatePayloadSchema.safeParse({ coverImageUrl: null, coverAccentColor: null }).success,
    true
  );
});

test("ingestPayloadSchema validates optional cover fields and rejects unsafe URLs", () => {
  const sample = JSON.parse(
    fs.readFileSync(path.join(repoRoot, "pipeline/sample-briefing.json"), "utf8")
  );
  const withValidCover = {
    ...sample,
    items: sample.items.map((item, idx) =>
      idx === 0
        ? {
            ...item,
            coverImageUrl: `/api/media/${item.slug}?v=deadbeef`,
            coverAccentColor: "#38BDF8",
          }
        : item
    ),
  };
  assert.equal(ingestPayloadSchema.safeParse(withValidCover).success, true);

  const withExternalCover = {
    ...sample,
    items: sample.items.map((item, idx) =>
      idx === 0 ? { ...item, coverImageUrl: "https://attacker.tld/cover.webp" } : item
    ),
  };
  assert.equal(ingestPayloadSchema.safeParse(withExternalCover).success, false);
});

test("verifyBearerSecret fails closed on missing, malformed, or mismatched credentials", () => {
  assert.equal(verifyBearerSecret("Bearer super-secret-token", "super-secret-token"), true);
  assert.equal(verifyBearerSecret("Bearer wrong-token", "super-secret-token"), false);
  assert.equal(verifyBearerSecret("Basic super-secret-token", "super-secret-token"), false);
  assert.equal(verifyBearerSecret(null, "super-secret-token"), false);
  assert.equal(verifyBearerSecret("Bearer ", ""), false);
});

test("matchesIfNoneMatch supports strong, weak, list, and wildcard ETags", () => {
  const etag = '"abcdef0123456789"';
  assert.equal(matchesIfNoneMatch(etag, etag), true);
  assert.equal(matchesIfNoneMatch(`W/${etag}`, etag), true);
  assert.equal(matchesIfNoneMatch(`"other", ${etag}`, etag), true);
  assert.equal(matchesIfNoneMatch("*", etag), true);
  assert.equal(matchesIfNoneMatch('"different"', etag), false);
  assert.equal(matchesIfNoneMatch(null, etag), false);
});

test("schema.ts, ensure-schema.ts, and ingest/route.ts maintain DDL parity and COALESCE cover preservation", () => {
  const schemaSrc = fs.readFileSync(path.join(repoRoot, "src/db/schema.ts"), "utf8");
  const ensureSrc = fs.readFileSync(path.join(repoRoot, "src/db/ensure-schema.ts"), "utf8");
  const ingestSrc = fs.readFileSync(path.join(repoRoot, "src/app/api/ingest/route.ts"), "utf8");
  const mediaRouteSrc = fs.readFileSync(path.join(repoRoot, "src/app/api/media/route.ts"), "utf8");
  const coverRouteSrc = fs.readFileSync(
    path.join(repoRoot, "src/app/api/trends/[slug]/cover/route.ts"),
    "utf8"
  );

  // Schema & DDL parity
  for (const token of ["cover_image_url", "cover_accent_color", "trend_media", "data_base64", "size_bytes"]) {
    assert.ok(schemaSrc.includes(token), `schema.ts missing ${token}`);
    assert.ok(ensureSrc.includes(token), `ensure-schema.ts missing ${token}`);
  }
  assert.ok(ensureSrc.includes('ALTER TABLE "trend_items" ADD COLUMN IF NOT EXISTS "cover_image_url"'));
  assert.ok(ensureSrc.includes('ALTER TABLE "trend_items" ADD COLUMN IF NOT EXISTS "cover_accent_color"'));

  // COALESCE preservation on ingest upsert conflict
  assert.match(ingestSrc, /coalesce\(excluded\.cover_image_url,\s*\$\{trendItems\.coverImageUrl\}\)/i);
  assert.match(ingestSrc, /coalesce\(excluded\.cover_accent_color,\s*\$\{trendItems\.coverAccentColor\}\)/i);

  // Fail-closed auth on both write routes
  assert.ok(mediaRouteSrc.includes("verifyBearerSecret"));
  assert.ok(coverRouteSrc.includes("verifyBearerSecret"));
});

test("CardPatternBackdrop & CardNewsCoverCard keep fallback to legacy glass pattern and dark scrim", () => {
  const backdropSrc = fs.readFileSync(
    path.join(repoRoot, "src/components/card-news/card-pattern-backdrop.tsx"),
    "utf8"
  );
  const coverCardSrc = fs.readFileSync(
    path.join(repoRoot, "src/components/card-news/card-news-cover-card.tsx"),
    "utf8"
  );
  const slideSrc = fs.readFileSync(
    path.join(repoRoot, "src/components/card-news/card-news-slide.tsx"),
    "utf8"
  );
  const canvasSrc = fs.readFileSync(
    path.join(repoRoot, "src/lib/card-news/canvas-export.ts"),
    "utf8"
  );

  assert.ok(backdropSrc.includes("resolveSafeCoverImageUrl"));
  assert.ok(backdropSrc.includes("onError"));
  assert.ok(coverCardSrc.includes("COVER_HERO_SCRIM"));
  assert.ok(coverCardSrc.includes("hasCustomCover"));
  assert.ok(slideSrc.includes("COVER_INNER_SCRIM"));
  assert.ok(canvasSrc.includes("drawCustomCoverBackdrop"));
  assert.ok(canvasSrc.includes("resolveSafeCoverImageUrl"));
});
