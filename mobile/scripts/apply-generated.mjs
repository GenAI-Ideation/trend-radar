import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(appRoot, "..");
const sourceGeneratedDir = path.resolve(
  process.env.MONETIZE_GENERATED_DIR ??
    path.join(repoRoot, ".monetize-generated")
);
const targetGeneratedDir = path.join(appRoot, "generated");

function copyIfExists(relPath) {
  const src = path.join(sourceGeneratedDir, relPath);
  const dst = path.join(targetGeneratedDir, relPath);
  if (!fs.existsSync(src)) {
    return false;
  }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
  return true;
}

const filesToCopy = [
  "native/capacitor.config.generated.ts",
  "native/ios/Info.plist.snippet.xml",
  "native/android/AndroidManifest.snippet.xml",
];

let copiedCount = 0;
for (const file of filesToCopy) {
  if (copyIfExists(file)) {
    console.log(`[trend-radar:mobile] Synced ${file}`);
    copiedCount += 1;
  }
}

if (copiedCount === 0) {
  console.log(
    `[trend-radar:mobile] Using committed files in ${targetGeneratedDir} ` +
      `(run \`npm run monetize:sync\` from repo root to regenerate from monetize.config.json).`
  );
}

const configPath = path.resolve(
  process.env.MONETIZE_CONFIG ?? path.join(repoRoot, "monetize.config.json")
);
if (fs.existsSync(configPath)) {
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const offlinePath = path.join(appRoot, "public/offline.html");
  if (fs.existsSync(offlinePath) && config.shell) {
    let html = fs.readFileSync(offlinePath, "utf8");
    html = html.replace(
      /(<h1 id="offline-title"[^>]*>)[\s\S]*?(<\/h1>)/,
      `$1${config.shell.offlineTitle}$2`
    );
    html = html.replace(
      /(<p id="offline-message"[^>]*>)[\s\S]*?(<\/p>)/,
      `$1${config.shell.offlineMessage}$2`
    );
    fs.writeFileSync(offlinePath, html, "utf8");
    console.log(
      "[trend-radar:mobile] Updated public/offline.html from monetize.config.json"
    );
  }
}

console.log("\nOne-time native merge reminders:");
console.log(
  "  - iOS:     Merge generated/native/ios/Info.plist.snippet.xml into ios/App/App/Info.plist"
);
console.log(
  "  - Android: Merge generated/native/android/AndroidManifest.snippet.xml into android/app/src/main/AndroidManifest.xml"
);
