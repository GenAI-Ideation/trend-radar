// Run from the repo root with history available. Only parse source text.
import { execFileSync } from "node:child_process";
import ts from "typescript";

const snapshot = "7f295e3b57719ffb74fa8f5f708dc19ec7d25d25";
const names = ["SignalArtwork", "TrendCard", "SourceBadge", "SignalBadge", "CrossChannelBadge"];
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const files = git("ls-tree", "-r", "--name-only", snapshot, "src").trim().split("\n");
const totals = { files: 0, calls: 0, wholeBytes: 0, tagBytes: 0 };
const windows = [3, 8].map((radius) => ({ radius, bytes: 0, intact: 0 }));

for (const path of files.filter((name) => name.endsWith(".tsx"))) {
  const text = git("show", `${snapshot}:${path}`);
  const lines = text.split(/(?<=\n)/);
  const hits = lines.flatMap((line, index) =>
    names.some((name) => line.includes("<" + name)) ? [index] : []
  );
  if (!hits.length) continue;

  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest);
  const calls = [];
  function visit(node) {
    if (ts.isJsxSelfClosingElement(node) && names.includes(node.tagName.getText(source))) {
      const line = (offset) => source.getLineAndCharacterOfPosition(offset).line;
      calls.push([line(node.getStart(source)), line(node.end)]);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  if (calls.length !== hits.length) throw new Error(`Inspect mismatched calls in ${path}`);

  const size = (ranges) => lines.reduce((bytes, line, i) =>
    bytes + (ranges.some(([a, b]) => a <= i && i <= b) ? Buffer.byteLength(line) : 0), 0);
  totals.files++;
  totals.calls += calls.length;
  totals.wholeBytes += Buffer.byteLength(text);
  totals.tagBytes += size(calls);
  for (const window of windows) {
    const ranges = hits.map((i) => [i - window.radius, i + window.radius]);
    window.bytes += size(ranges);
    window.intact += calls.filter(([start, end]) =>
      lines.slice(start, end + 1).every((_, j) =>
        ranges.some(([a, b]) => a <= start + j && start + j <= b)
      )
    ).length;
  }
}
console.log(JSON.stringify({ snapshot, ...totals, windows }, null, 2));
