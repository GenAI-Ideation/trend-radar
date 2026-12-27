#!/usr/bin/env node
/**
 * Runs monetize-kit's `doctor` command against Trend Radar's monetize.config.json.
 *
 * Usage:
 *   npm run monetize:doctor
 *   npm run monetize:doctor -- --live http://127.0.0.1:3000
 *   npm run monetize:doctor -- --strict-placeholders --live https://trend-radar.example.com
 */

import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const configPath = path.join(repoRoot, "monetize.config.json");
const defaultKitDir = "/Users/minyounglee/projects/monetize-kit";
const kitDir = path.resolve(process.env.MONETIZE_KIT_DIR || defaultKitDir);
const cliBinPath = path.join(kitDir, "packages/cli/dist/bin.js");

if (!fs.existsSync(kitDir)) {
  console.error(
    `[monetize:doctor] monetize-kit directory not found at ${kitDir}.\n` +
      "Set MONETIZE_KIT_DIR=/path/to/monetize-kit and re-run."
  );
  process.exit(1);
}

if (!fs.existsSync(cliBinPath)) {
  console.log(`[monetize:doctor] Building monetize-kit CLI in ${kitDir}...`);
  execFileSync("npm", ["run", "build"], { cwd: kitDir, stdio: "inherit" });
}

const extraArgs = process.argv.slice(2);
const hasConfigFlag = extraArgs.some(
  (arg) => arg === "--config" || arg.startsWith("--config=")
);

const args = [
  cliBinPath,
  "doctor",
  ...(hasConfigFlag ? [] : ["--config", configPath]),
  ...extraArgs,
];

const result = spawnSync(process.execPath, args, {
  cwd: repoRoot,
  stdio: "inherit",
});

process.exit(result.status ?? 1);
