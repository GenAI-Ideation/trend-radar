#!/usr/bin/env node
/**
 * Trend Radar SVG Thumbnail Linter (Zero external dependencies)
 *
 * Validates custom editorial SVG thumbnails for security, inline uniqueness,
 * explicit viewBox, and payload size budget.
 *
 * Usage:
 *   node .agents/skills/trend-svg-thumbnail/scripts/lint-svg.mjs path/to/card.svg
 */

import fs from "node:fs/promises";
import path from "node:path";

const WARN_BYTES = 40 * 1024;
const MAX_BYTES = 150 * 1024;

async function lintFile(filePath) {
  const resolved = path.resolve(filePath);
  const raw = await fs.readFile(resolved, "utf8");
  const bytes = Buffer.byteLength(raw, "utf8");
  const errors = [];
  const warnings = [];

  if (!raw.includes("<svg")) {
    errors.push("Missing <svg> root element.");
  }
  if (!/viewBox=["']\s*0\s+0\s+\d+\s+\d+\s*["']/.test(raw)) {
    errors.push('Missing explicit viewBox="0 0 <w> <h>" attribute.');
  }
  if (bytes > MAX_BYTES) {
    errors.push(`File size (${bytes} bytes) exceeds hard limit (${MAX_BYTES} bytes).`);
  } else if (bytes > WARN_BYTES) {
    warnings.push(`File size (${bytes} bytes) exceeds ideal web thumbnail target (${WARN_BYTES} bytes).`);
  }

  // Strict security rules for inline React/HTML SVGs
  if (/<script\b/i.test(raw)) {
    errors.push("Forbidden <script> tag detected.");
  }
  if (/\son[a-z]+\s*=/i.test(raw)) {
    errors.push("Forbidden inline event handler attribute (on*) detected.");
  }
  if (/<foreignObject\b/i.test(raw)) {
    errors.push("Forbidden <foreignObject> tag detected.");
  }
  if (/<image\b[^>]*https?:/i.test(raw)) {
    errors.push("Forbidden external <image> URL detected.");
  }
  if (/<style\b/i.test(raw)) {
    warnings.push("Avoid <style> blocks inside inline SVGs to prevent cross-card CSS leaks.");
  }

  // Check defs IDs for generic unprefixed names that collide across cards
  const genericIds = [...raw.matchAll(/\bid=["'](bg|grad|glow|grid|clip|shadow|accent|pattern)["']/gi)];
  if (genericIds.length > 0) {
    errors.push(
      `Unprefixed generic <defs> id(s) found (${genericIds.map((m) => m[1]).join(", ")}). Use a unique slug-based prefix.`
    );
  }

  return { file: resolved, bytes, errors, warnings };
}

async function main() {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    console.error("Usage: node lint-svg.mjs <file1.svg> [file2.svg ...]");
    process.exit(1);
  }

  let hasErrors = false;
  for (const f of files) {
    const res = await lintFile(f);
    if (res.errors.length > 0) {
      hasErrors = true;
      console.error(`FAIL ${res.file} (${res.bytes}B):`);
      for (const e of res.errors) console.error(`  - [ERROR] ${e}`);
    } else {
      console.log(`PASS ${res.file} (${res.bytes}B)`);
    }
    for (const w of res.warnings) {
      console.warn(`  - [WARN]  ${w}`);
    }
  }

  if (hasErrors) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
