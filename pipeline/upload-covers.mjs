#!/usr/bin/env node
/**
 * Zero-dependency Trend Radar 3D cover uploader (Node 22+).
 *
 * Uploads rendered WebP/PNG/JPEG covers from batch_render.py manifest.json
 * to POST /api/media, and either:
 *   1) Patches --briefing <path/to/briefing.json> with coverImageUrl & coverAccentColor
 *      before validate-and-publish.mjs runs, OR
 *   2) Updates live articles directly via --patch-live (PATCH /api/trends/[slug]/cover)
 *      for zero-redeploy backfills.
 *
 * Usage:
 *   node --env-file="$HOME/.config/trend-radar/env" pipeline/upload-covers.mjs \
 *     --manifest "$WORK/covers/manifest.json" --briefing "$WORK/briefing.json"
 *
 *   node --env-file="$HOME/.config/trend-radar/env" pipeline/upload-covers.mjs \
 *     --manifest "$WORK/covers/manifest.json" --patch-live
 */

import fs from "node:fs/promises";
import path from "node:path";
import {
  MEDIA_MAX_BYTES,
  detectImageMagic,
  isValidCoverAccentColor,
  isValidMediaSlug,
} from "../src/lib/media-validation.mjs";

function parseArgs(argv) {
  const opts = {
    manifest: null,
    briefing: null,
    patchLive: false,
    dryRun: false,
    url: process.env.TREND_RADAR_URL?.trim() || null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--manifest" && argv[i + 1]) opts.manifest = argv[++i];
    else if (arg === "--briefing" && argv[i + 1]) opts.briefing = argv[++i];
    else if (arg === "--patch-live") opts.patchLive = true;
    else if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--url" && argv[i + 1]) opts.url = argv[++i];
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.manifest) {
    console.error(
      "Usage: node pipeline/upload-covers.mjs --manifest <manifest.json> [--briefing <briefing.json>] [--patch-live] [--dry-run] [--url <baseUrl>]"
    );
    process.exit(1);
  }

  const manifestPath = path.resolve(opts.manifest);
  const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  const entries = Array.isArray(manifest?.items) ? manifest.items : [];
  if (entries.length === 0) {
    console.log("[upload-covers] Manifest has 0 items. Nothing to upload.");
    return;
  }

  const baseUrl = (opts.url || "").replace(/\/+$/, "");
  const secret = process.env.INGEST_API_SECRET?.trim();
  if (!opts.dryRun) {
    if (!baseUrl) {
      console.error("[upload-covers] TREND_RADAR_URL (or --url) is required.");
      process.exit(1);
    }
    if (!secret) {
      console.error("[upload-covers] INGEST_API_SECRET env var is required.");
      process.exit(1);
    }
  }

  const uploadedBySlug = new Map();
  let uploadedCount = 0;
  let skippedCount = 0;

  for (const entry of entries) {
    if (!entry?.ok || !entry.imagePath || !isValidMediaSlug(entry.slug)) {
      skippedCount += 1;
      continue;
    }

    const bytes = new Uint8Array(await fs.readFile(entry.imagePath));
    if (bytes.byteLength === 0 || bytes.byteLength > MEDIA_MAX_BYTES) {
      console.warn(
        `[upload-covers] Skipping ${entry.slug}: invalid size (${bytes.byteLength} bytes, cap ${MEDIA_MAX_BYTES})`
      );
      skippedCount += 1;
      continue;
    }
    const detected = detectImageMagic(bytes);
    if (!detected) {
      console.warn(
        `[upload-covers] Skipping ${entry.slug}: unsupported image magic bytes`
      );
      skippedCount += 1;
      continue;
    }

    const accentColor = isValidCoverAccentColor(entry.accentColor)
      ? entry.accentColor.toUpperCase()
      : null;

    if (opts.dryRun) {
      const mockUrl = `/api/media/${entry.slug}?v=00000000`;
      uploadedBySlug.set(entry.slug, {
        coverImageUrl: mockUrl,
        coverAccentColor: accentColor,
      });
      uploadedCount += 1;
      console.log(
        `[upload-covers:dry-run] ${entry.slug} (${detected}, ${(bytes.byteLength / 1024).toFixed(1)} KB) -> ${mockUrl}`
      );
      continue;
    }

    const uploadUrl = `${baseUrl}/api/media?slug=${encodeURIComponent(entry.slug)}`;
    const res = await fetch(uploadUrl, {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": detected,
      },
      body: bytes,
      signal: AbortSignal.timeout(30_000),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok || typeof json?.url !== "string") {
      console.error(
        `[upload-covers] Upload failed for ${entry.slug} (HTTP ${res.status}):`,
        json
      );
      skippedCount += 1;
      continue;
    }

    uploadedBySlug.set(entry.slug, {
      coverImageUrl: json.url,
      coverAccentColor: accentColor,
    });
    uploadedCount += 1;
    console.log(
      `[upload-covers] Uploaded ${entry.slug} (${(bytes.byteLength / 1024).toFixed(1)} KB) -> ${json.url}`
    );

    if (opts.patchLive) {
      const patchUrl = `${baseUrl}/api/trends/${encodeURIComponent(entry.slug)}/cover`;
      const patchRes = await fetch(patchUrl, {
        method: "PATCH",
        redirect: "error",
        headers: {
          Authorization: `Bearer ${secret}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          coverImageUrl: json.url,
          ...(accentColor ? { coverAccentColor: accentColor } : {}),
        }),
        signal: AbortSignal.timeout(20_000),
      });
      const patchJson = await patchRes.json().catch(() => ({}));
      if (!patchRes.ok || !patchJson?.ok) {
        console.error(
          `[upload-covers] Live cover patch failed for ${entry.slug} (HTTP ${patchRes.status}):`,
          patchJson
        );
      } else {
        console.log(`[upload-covers] Patched live cover for ${entry.slug}`);
      }
    }
  }

  if (opts.briefing && uploadedBySlug.size > 0) {
    const briefingPath = path.resolve(opts.briefing);
    const briefingDoc = JSON.parse(await fs.readFile(briefingPath, "utf8"));
    let patchedItems = 0;
    if (Array.isArray(briefingDoc?.items)) {
      for (const item of briefingDoc.items) {
        const meta = uploadedBySlug.get(item.slug);
        if (!meta) continue;
        item.coverImageUrl = meta.coverImageUrl;
        if (meta.coverAccentColor) {
          item.coverAccentColor = meta.coverAccentColor;
        }
        patchedItems += 1;
      }
      await fs.writeFile(
        briefingPath,
        `${JSON.stringify(briefingDoc, null, 2)}\n`,
        "utf8"
      );
      console.log(
        `[upload-covers] Patched ${patchedItems} items in ${briefingPath}`
      );
    }
  }

  console.log(
    `[upload-covers] Summary: ${uploadedCount} uploaded, ${skippedCount} skipped.`
  );
}

main().catch((err) => {
  console.error("[upload-covers] Fatal error:", err);
  process.exit(1);
});
