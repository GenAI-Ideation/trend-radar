#!/usr/bin/env node
/**
 * Cross-platform hard wall-clock timeout supervisor for Blender headless batch_render.py.
 * macOS lacks GNU `timeout`, so this tiny zero-dependency Node wrapper ensures a stalled
 * GPU render can never block the 4-hour Trend Radar publish cron.
 *
 * Usage:
 *   node pipeline/blender/run-batch.mjs --timeout-sec 300 -- \
 *     --input "$WORK/briefing.json" --out-dir "$WORK/covers" --samples 24 --res 1080x1350
 */

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BATCH_SCRIPT = path.join(__dirname, "batch_render.py");
const DEFAULT_BLENDER_BIN =
  process.env.BLENDER_BIN?.trim() ||
  "/Applications/Blender.app/Contents/MacOS/Blender";

export function parseWrapperArgs(argv) {
  let timeoutSec = 300;
  let blenderBin = DEFAULT_BLENDER_BIN;
  const sepIdx = argv.indexOf("--");
  const head = sepIdx === -1 ? argv : argv.slice(0, sepIdx);
  const tail = sepIdx === -1 ? [] : argv.slice(sepIdx + 1);

  for (let i = 0; i < head.length; i += 1) {
    if (head[i] === "--timeout-sec" && head[i + 1]) {
      timeoutSec = Number.parseFloat(head[++i]);
    } else if (head[i] === "--blender" && head[i + 1]) {
      blenderBin = head[++i];
    }
  }
  if (!Number.isFinite(timeoutSec) || timeoutSec <= 0) {
    timeoutSec = 300;
  }
  return { timeoutSec, blenderBin, batchArgs: tail };
}

async function main() {
  const { timeoutSec, blenderBin, batchArgs } = parseWrapperArgs(
    process.argv.slice(2)
  );

  if (!fs.existsSync(blenderBin)) {
    console.warn(
      `[run-batch] Blender binary not found at ${blenderBin}; skipping 3D cover render.`
    );
    process.exit(0);
  }

  const child = spawn(
    blenderBin,
    ["--background", "--factory-startup", "--python", BATCH_SCRIPT, "--", ...batchArgs],
    { stdio: "inherit" }
  );

  let timedOut = false;
  let killTimer = null;

  const timer = setTimeout(() => {
    timedOut = true;
    console.error(
      `[run-batch] Blender batch exceeded ${timeoutSec}s wall-clock timeout; sending SIGTERM...`
    );
    child.kill("SIGTERM");
    killTimer = setTimeout(() => {
      console.error("[run-batch] Process still alive after 5s grace; sending SIGKILL.");
      child.kill("SIGKILL");
    }, 5000);
    killTimer.unref();
  }, Math.round(timeoutSec * 1000));
  timer.unref();

  const exitCode = await new Promise((resolve) => {
    child.on("close", (code, signal) => {
      clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      if (timedOut) resolve(124);
      else if (typeof code === "number") resolve(code);
      else resolve(signal ? 128 : 1);
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      if (killTimer) clearTimeout(killTimer);
      console.error("[run-batch] Failed to spawn Blender:", err.message);
      resolve(1);
    });
  });

  process.exit(exitCode);
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main();
}
