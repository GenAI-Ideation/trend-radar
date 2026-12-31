import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  COVER_PATCH_MAX_BYTES,
  INGEST_MAX_BYTES,
  MEDIA_MAX_BYTES,
  PayloadTooLargeError,
  detectImageMagic,
  extractMediaSlugFromCoverUrl,
  isValidCoverAccentColor,
  isValidCoverImageUrl,
  isValidMediaSlug,
  matchesIfNoneMatch,
  readJsonBodyWithLimit,
  readStreamWithLimit,
} from "./media-validation.mjs";
import {
  coverUpdatePayloadSchema,
  ingestPayloadSchema,
} from "./publish-schema.mjs";
import { verifyBearerSecret } from "./ingest-auth.ts";
import { processManifestUploads } from "../../pipeline/upload-covers.mjs";
import { parseWrapperArgs } from "../../pipeline/blender/run-batch.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

// Minimal valid 1x1 PNG (signature + 13-byte IHDR + 10-byte IDAT + 0-byte IEND)
const VALID_1X1_PNG = new Uint8Array(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64"
  )
);

// Minimal valid 1x1 lossless WebP (RIFF + size + WEBP + VP8L + 0x2F signature)
const VALID_1X1_WEBP = new Uint8Array(
  Buffer.from(
    "UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=",
    "base64"
  )
);

const REAL_STUDIO_JPEG = new Uint8Array(
  fs.readFileSync(path.join(repoRoot, "public/studio/fluted-glass.jpg"))
);

test("detectImageMagic validates full JPEG, PNG, WebP structure and rejects truncated/corrupt headers", () => {
  assert.equal(detectImageMagic(REAL_STUDIO_JPEG), "image/jpeg");
  assert.equal(detectImageMagic(VALID_1X1_PNG), "image/png");
  assert.equal(detectImageMagic(VALID_1X1_WEBP), "image/webp");

  // Truncated 16-byte payloads with valid magic prefixes MUST be rejected
  const truncatedWebp = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x80, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    0x56, 0x50, 0x38, 0x20,
  ]);
  const truncatedPng = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52,
  ]);
  const truncatedJpeg = new Uint8Array([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    0x01, 0x00, 0x00, 0x01,
  ]);

  assert.equal(detectImageMagic(truncatedWebp), null);
  assert.equal(detectImageMagic(truncatedPng), null);
  assert.equal(detectImageMagic(truncatedJpeg), null);

  // Truncated real JPEG (missing EOI) & truncated real PNG (missing IEND)
  assert.equal(detectImageMagic(REAL_STUDIO_JPEG.slice(0, 64)), null);
  assert.equal(detectImageMagic(VALID_1X1_PNG.slice(0, VALID_1X1_PNG.length - 8)), null);

  // PNG with zero width in IHDR
  const zeroWidthPng = new Uint8Array(VALID_1X1_PNG);
  zeroWidthPng[19] = 0; // width byte = 0
  assert.equal(detectImageMagic(zeroWidthPng), null);

  // Non-image payloads
  const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>");
  const riffWav = new Uint8Array(40);
  riffWav.set([0x52, 0x49, 0x46, 0x46, 0x20, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45], 0);
  assert.equal(detectImageMagic(svg), null);
  assert.equal(detectImageMagic(riffWav), null);
});

test("readStreamWithLimit & readJsonBodyWithLimit enforce 512 KB, 8 KB, and 4 MiB caps BEFORE unbounded buffering", async () => {
  assert.equal(MEDIA_MAX_BYTES, 512 * 1024);
  assert.equal(COVER_PATCH_MAX_BYTES, 8 * 1024);
  assert.equal(INGEST_MAX_BYTES, 4 * 1024 * 1024);

  let pulledChunks = 0;
  const oversizedStream = new ReadableStream({
    pull(controller) {
      pulledChunks += 1;
      controller.enqueue(new Uint8Array(128 * 1024));
      if (pulledChunks >= 50) controller.close();
    },
  });

  await assert.rejects(
    () => readStreamWithLimit(oversizedStream, MEDIA_MAX_BYTES),
    PayloadTooLargeError
  );
  assert.ok(pulledChunks <= 6, `Expected early abort, pulled ${pulledChunks} chunks`);

  // PATCH cover 8 KB cap rejects oversized JSON with PayloadTooLargeError
  const bigJson = JSON.stringify({ coverImageUrl: "/api/media/ok", pad: "x".repeat(10_000) });
  const bigReq = new Request("http://localhost/api/trends/ok/cover", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: bigJson,
  });
  await assert.rejects(
    () => readJsonBodyWithLimit(bigReq, COVER_PATCH_MAX_BYTES),
    PayloadTooLargeError
  );

  const okReq = new Request("http://localhost/api/trends/ok/cover", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ coverImageUrl: "/api/media/valid-slug?v=deadbeef" }),
  });
  const parsed = await readJsonBodyWithLimit(okReq, COVER_PATCH_MAX_BYTES);
  assert.deepEqual(parsed, { coverImageUrl: "/api/media/valid-slug?v=deadbeef" });
});

test("slug validation matches 140-char kebab-case parity with slugSchema across all validators", () => {
  const slug140 = `${"a".repeat(138)}-1`;
  const slug141 = `${"a".repeat(139)}-1`;
  assert.equal(slug140.length, 140);
  assert.equal(slug141.length, 141);

  assert.equal(isValidMediaSlug(slug140), true);
  assert.equal(isValidCoverImageUrl(`/api/media/${slug140}?v=deadbeef`), true);
  assert.equal(
    coverUpdatePayloadSchema.safeParse({ coverImageUrl: `/api/media/${slug140}?v=deadbeef` }).success,
    true
  );

  assert.equal(isValidMediaSlug(slug141), false);
  assert.equal(isValidCoverImageUrl(`/api/media/${slug141}?v=deadbeef`), false);

  for (const bad of [
    "",
    "a",
    "-leading-dash",
    "trailing-dash-",
    "double--dash",
    "UpperCase",
    "../etc/passwd",
    "foo/bar",
    "foo bar",
    "foo?bar=1",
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
    assert.equal(isValidCoverImageUrl(badUrl), false);
    assert.equal(extractMediaSlugFromCoverUrl(badUrl), null);
    assert.equal(
      coverUpdatePayloadSchema.safeParse({ coverImageUrl: badUrl }).success,
      false
    );
  }

  assert.equal(isValidCoverAccentColor("#FF2A4B"), true);
  for (const badColor of ["#FFF", "FF2A4B", "red", "#GGGGGG", "url(javascript:1)", ""]) {
    assert.equal(isValidCoverAccentColor(badColor), false);
    assert.equal(
      coverUpdatePayloadSchema.safeParse({
        coverImageUrl: "/api/media/valid-slug?v=deadbeef",
        coverAccentColor: badColor,
      }).success,
      false
    );
  }
  assert.equal(
    coverUpdatePayloadSchema.safeParse({ coverImageUrl: null, coverAccentColor: null }).success,
    true
  );
  assert.equal(coverUpdatePayloadSchema.safeParse({}).success, false);
  assert.equal(
    coverUpdatePayloadSchema.safeParse({
      coverKicker: "  CVE-2026-136270 · 26년 잠복  ",
      coverHeadline: "  26년 묵은 glibc  \r\n  로컬 루트 취약점  ",
    }).success,
    true
  );
  assert.equal(
    coverUpdatePayloadSchema.safeParse({ coverHeadline: "OpenTelemetry" }).success,
    true
  );
  assert.equal(
    coverUpdatePayloadSchema.safeParse({ coverKicker: null, coverHeadline: null }).success,
    true
  );
  // Reject control/invisible/bidi chars, backticks, >2 lines, >20 chars/line, empty
  for (const badPatch of [
    { coverKicker: "a" },
    { coverKicker: "line1\nline2" },
    { coverKicker: "with `backtick`" },
    { coverKicker: "zero\u200Bwidth" },
    { coverKicker: "bidi\u202Eattack" },
    { coverKicker: "ctrl\x07bell" },
    { coverHeadline: "abc" },
    { coverHeadline: "line1\nline2\nline3" },
    { coverHeadline: "123456789012345678901\nline2" },
    { coverHeadline: "with `backtick`\nline2" },
    { coverHeadline: "line1\u200B\nline2" },
    { coverHeadline: "line1\u202E\nline2" },
    { coverHeadline: "line1\u2028line2" },
  ]) {
    assert.equal(
      coverUpdatePayloadSchema.safeParse(badPatch).success,
      false,
      `Expected invalid cover patch: ${JSON.stringify(badPatch)}`
    );
  }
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

  const withExplicitClear = {
    ...sample,
    items: sample.items.map((item, idx) =>
      idx === 0 ? { ...item, coverKicker: null, coverHeadline: null } : item
    ),
  };
  assert.equal(ingestPayloadSchema.safeParse(withExplicitClear).success, true);

  const withExternalCover = {
    ...sample,
    items: sample.items.map((item, idx) =>
      idx === 0 ? { ...item, coverImageUrl: "https://attacker.tld/cover.jpg" } : item
    ),
  };
  assert.equal(ingestPayloadSchema.safeParse(withExternalCover).success, false);
});

test("verifyBearerSecret fails closed and matchesIfNoneMatch handles weak/list/wildcard ETags", () => {
  assert.equal(verifyBearerSecret("Bearer super-secret-token", "super-secret-token"), true);
  assert.equal(verifyBearerSecret("Bearer wrong-token", "super-secret-token"), false);
  assert.equal(verifyBearerSecret(null, "super-secret-token"), false);
  assert.equal(verifyBearerSecret("Bearer ", ""), false);

  const etag = '"abcdef0123456789"';
  assert.equal(matchesIfNoneMatch(etag, etag), true);
  assert.equal(matchesIfNoneMatch(`W/${etag}`, etag), true);
  assert.equal(matchesIfNoneMatch(`"other", ${etag}`, etag), true);
  assert.equal(matchesIfNoneMatch("*", etag), true);
  assert.equal(matchesIfNoneMatch('"different"', etag), false);
});

test("schema, storage, ingest, cover PATCH, and OG renderer preserve all security & reliability invariants", () => {
  const schemaSrc = fs.readFileSync(path.join(repoRoot, "src/db/schema.ts"), "utf8");
  const ensureSrc = fs.readFileSync(path.join(repoRoot, "src/db/ensure-schema.ts"), "utf8");
  const storageSrc = fs.readFileSync(path.join(repoRoot, "src/lib/media-storage.ts"), "utf8");
  const ingestSrc = fs.readFileSync(path.join(repoRoot, "src/app/api/ingest/route.ts"), "utf8");
  const coverSrc = fs.readFileSync(
    path.join(repoRoot, "src/app/api/trends/[slug]/cover/route.ts"),
    "utf8"
  );
  const ogSrc = fs.readFileSync(path.join(repoRoot, "src/lib/card-news/og-renderer.tsx"), "utf8");

  for (const token of [
    "cover_image_url",
    "cover_accent_color",
    "cover_kicker",
    "cover_headline",
    "trend_media",
    "data_base64",
    "size_bytes",
  ]) {
    assert.ok(schemaSrc.includes(token));
    assert.ok(ensureSrc.includes(token));
  }
  assert.match(ingestSrc, /coalesce\(excluded\.cover_image_url,\s*\$\{trendItems\.coverImageUrl\}\)/i);
  assert.match(ingestSrc, /coalesce\(excluded\.cover_accent_color,\s*\$\{trendItems\.coverAccentColor\}\)/i);
  assert.ok(ingestSrc.includes("explicitKickerSlugs"));
  assert.ok(ingestSrc.includes("explicitHeadlineSlugs"));
  assert.ok(ingestSrc.includes("readJsonBodyWithLimit"));
  assert.ok(ingestSrc.includes("safeMetric"));
  assert.ok(coverSrc.includes("readJsonBodyWithLimit"));
  assert.ok(coverSrc.includes("COVER_PATCH_MAX_BYTES"));

  // JSON-LD XSS escaping guard on /trends/[slug]
  const trendPageSrc = fs.readFileSync(
    path.join(repoRoot, "src/app/trends/[slug]/page.tsx"),
    "utf8"
  );
  assert.ok(trendPageSrc.includes('JSON.stringify(newsArticleJsonLd).replace(/</g, "\\\\u003c")'));
  assert.ok(trendPageSrc.includes('JSON.stringify(faqJsonLd).replace(/</g, "\\\\u003c")'));

  // Canvas 2D floor (42px) and 1-line y=860 positioning
  const canvasSrc = fs.readFileSync(
    path.join(repoRoot, "src/lib/card-news/canvas-export.ts"),
    "utf8"
  );
  assert.ok(canvasSrc.includes("fitHeadlineFontSize(ctx, hookLines, maxW, startFont, 42)"));
  assert.ok(canvasSrc.includes("hookLines.length <= 1 ? 860 : 780"));

  // S3 & cold-GET invariants
  assert.ok(storageSrc.includes("x-amz-security-token"));
  assert.ok(storageSrc.includes("non-root path prefix"));
  assert.ok(storageSrc.includes("readStreamWithLimit(res.body, MEDIA_MAX_BYTES)"));
  assert.ok(storageSrc.includes("isUndefinedTableError"));

  // OG renderer rejects WebP & eagerly materializes ImageResponse
  assert.equal(ogSrc.includes('verifiedType === "image/webp"'), false);
  assert.ok(ogSrc.includes('verifiedType === "image/jpeg" || verifiedType === "image/png"'));
  assert.ok(ogSrc.includes("await imgRes.arrayBuffer()"));
});

test("next/og ImageResponse renders valid JPEG cover distinctly from fluted-glass fallback while rejecting WebP", async () => {
  // Empirically verify @vercel/og (ImageResponse) renders distinct PNGs for a real JPEG cover vs fallback
  const { ImageResponse } = await import("next/og.js");
  const fallbackJpeg = fs.readFileSync(path.join(repoRoot, "public/studio/fluted-glass.jpg"));
  const topicJpeg = fs.readFileSync(path.join(repoRoot, "public/studio/liquid-chrome.jpg"));

  // Confirm structural guard rejects WebP for OG while allowing JPEG/PNG
  const ogAllow = (bytes) => {
    const t = detectImageMagic(bytes);
    return t === "image/jpeg" || t === "image/png";
  };
  assert.equal(ogAllow(new Uint8Array(topicJpeg)), true);
  assert.equal(ogAllow(VALID_1X1_PNG), true);
  assert.equal(ogAllow(VALID_1X1_WEBP), false);
  assert.equal(ogAllow(new Uint8Array(topicJpeg).slice(0, 32)), false);

  const renderCard = async (jpegBuf) => {
    const src = `data:image/jpeg;base64,${jpegBuf.toString("base64")}`;
    const res = new ImageResponse(
      {
        type: "div",
        props: {
          style: {
            width: "400px",
            height: "210px",
            display: "flex",
            position: "relative",
            backgroundColor: "#06070A",
          },
          children: {
            type: "img",
            props: {
              src,
              width: 400,
              height: 210,
              style: { width: "400px", height: "210px", objectFit: "cover" },
            },
          },
        },
      },
      { width: 400, height: 210 }
    );
    return new Uint8Array(await res.arrayBuffer());
  };

  const fallbackPng = await renderCard(fallbackJpeg);
  const topicPng = await renderCard(topicJpeg);

  assert.equal(detectImageMagic(fallbackPng), "image/png");
  assert.equal(detectImageMagic(topicPng), "image/png");
  assert.ok(topicPng.byteLength > 5_000, "Rendered JPEG OG PNG must not be a flat blank box");
  assert.equal(
    Buffer.from(fallbackPng).equals(Buffer.from(topicPng)),
    false,
    "Custom JPEG cover must produce visually distinct OG output from fallback"
  );
});

test("upload-covers processManifestUploads isolates per-item failures, retries transient errors, and still patches briefing.json", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "tr-upload-test-"));
  try {
    const imgPath = path.join(tmpDir, "cover.jpg");
    fs.writeFileSync(imgPath, REAL_STUDIO_JPEG);

    const briefingPath = path.join(tmpDir, "briefing.json");
    fs.writeFileSync(
      briefingPath,
      JSON.stringify({
        items: [
          { slug: "2026-12-30-h20-item-fail" },
          { slug: "2026-12-30-h20-item-retry-ok" },
          { slug: "2026-12-30-h20-item-patch-fail" },
        ],
      })
    );

    const calls = new Map();
    const mockFetch = async (url, init) => {
      const key = `${init.method} ${url}`;
      const count = (calls.get(key) ?? 0) + 1;
      calls.set(key, count);

      if (url.includes("item-fail")) {
        throw new Error("ECONNRESET");
      }
      if (url.includes("item-retry-ok") && init.method === "POST") {
        if (count === 1) return new Response("temp error", { status: 502 });
        return new Response(
          JSON.stringify({ ok: true, url: "/api/media/2026-12-30-h20-item-retry-ok?v=11112222" }),
          { status: 200 }
        );
      }
      if (url.includes("item-retry-ok") && init.method === "PATCH") {
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      if (url.includes("item-patch-fail") && init.method === "POST") {
        return new Response(
          JSON.stringify({ ok: true, url: "/api/media/2026-12-30-h20-item-patch-fail?v=33334444" }),
          { status: 200 }
        );
      }
      if (url.includes("item-patch-fail") && init.method === "PATCH") {
        return new Response(JSON.stringify({ ok: false, error: "Not found" }), { status: 404 });
      }
      return new Response("unexpected", { status: 500 });
    };

    const summary = await processManifestUploads({
      manifest: {
        items: [
          { slug: "2026-12-30-h20-item-fail", ok: true, imagePath: imgPath, accentColor: "#FF2A4B" },
          { slug: "2026-12-30-h20-item-retry-ok", ok: true, imagePath: imgPath, accentColor: "#D4FF00" },
          { slug: "2026-12-30-h20-item-patch-fail", ok: true, imagePath: imgPath, accentColor: "#38BDF8" },
          { slug: "2026-12-30-h20-item-skipped", ok: false },
        ],
      },
      briefingPath,
      patchLive: true,
      dryRun: false,
      baseUrl: "https://example.test",
      secret: "test-secret",
      fetchFn: mockFetch,
    });

    assert.equal(summary.uploaded, 2);
    assert.equal(summary.patched, 1);
    assert.equal(summary.skipped, 1);
    assert.equal(summary.failed, 2); // 1 upload failure + 1 patch failure

    const patchedBriefing = JSON.parse(fs.readFileSync(briefingPath, "utf8"));
    assert.equal(
      patchedBriefing.items[1].coverImageUrl,
      "/api/media/2026-12-30-h20-item-retry-ok?v=11112222"
    );
    assert.equal(patchedBriefing.items[1].coverAccentColor, "#D4FF00");
    assert.equal(patchedBriefing.items[0].coverImageUrl, undefined);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("run-batch.mjs parses timeout and forwards Blender batch arguments cleanly", () => {
  const parsed = parseWrapperArgs([
    "--timeout-sec",
    "180",
    "--",
    "--input",
    "/tmp/b.json",
    "--format",
    "jpeg",
  ]);
  assert.equal(parsed.timeoutSec, 180);
  assert.deepEqual(parsed.batchArgs, ["--input", "/tmp/b.json", "--format", "jpeg"]);
});
