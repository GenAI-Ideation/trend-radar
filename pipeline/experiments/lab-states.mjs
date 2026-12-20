// Run from the project root. Compile all records in memory without emitting files.
import { resolve } from "node:path";
import ts from "typescript";
import { experimentSchema } from "../../src/lib/publish-schema.mjs";

const plan = {
  title: "전송량 비교",
  hypothesis: "전송량이 기존보다 줄어들 것이다.",
  method: ["전송량을 비교한다."],
  criterion: "전송량 10% 이상 감소",
};
const options = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  allowJs: true, strict: true, noEmit: true, skipLibCheck: true,
};

// Each bit toggles one field. The expected combinations are specified independently of Zod.
const fields = [
  ["progress", "표본 100개 중 10개를 검사했다."],
  ["verdict", "inconclusive"],
  ["result", "두 조건의 차이를 판단할 만큼 표본이 충분하지 않았다."],
  ["limitations", "동일 장비에서 한 번만 검사했다."],
];
const required = { idea: 0, running: 1, blocked: 1, completed: 2 | 4 | 8 };
const lines = ['import type { Experiment } from "./src/lib/ingest-schema"'];
const cases = [];
for (const [status, expected] of Object.entries(required)) {
  for (let mask = 0; mask < 16; mask++) {
    const extra = Object.fromEntries(fields.filter((_, i) => mask & (1 << i)));
    const { verdict, ...rest } = extra;
    const tags = `status: "${status}" as const` + (verdict ? `, verdict: "${verdict}" as const` : "");
    const body = JSON.stringify({ ...plan, ...rest });
    const literal = `${body.slice(0, -1)}, ${tags}}`;
    const i = cases.length;
    const direct = lines.push(`const direct${i}: Experiment = ${literal};`);
    lines.push(`const tmp${i} = ${literal};`);
    const variable = lines.push(`const variable${i}: Experiment = tmp${i};`);
    const spread = lines.push(`const spread${i}: Experiment = { ...${body}, ${tags} };`);
    const runtime = experimentSchema.safeParse({ ...plan, status, ...extra }).success;
    cases.push({ status, valid: mask === expected, direct, variable, spread, runtime });
  }
}

const file = resolve("experiment-matrix.ts");
const host = ts.createCompilerHost(options);
const read = host.readFile;
host.readFile = (path) => path === file ? lines.join("\n") : read(path);
const program = ts.createProgram([file], options, host);
const rejected = new Set();
for (const d of ts.getPreEmitDiagnostics(program)) {
  const line = d.file?.fileName === file && d.file.getLineAndCharacterOfPosition(d.start).line + 1;
  if (!cases.some((c) => [c.direct, c.variable, c.spread].includes(line))) {
    throw new Error(`TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`);
  }
  rejected.add(line);
}

const counts = {};
for (const { status, valid, direct, variable, spread, runtime } of cases) {
  const key = status + (valid ? " valid" : " invalid");
  const row = counts[key] ??= { cases: 0, direct: 0, variable: 0, spread: 0, runtime: 0 };
  row.cases++;
  row.direct += Number(!rejected.has(direct));
  row.variable += Number(!rejected.has(variable));
  row.spread += Number(!rejected.has(spread));
  row.runtime += Number(runtime);
}
console.log("Accepted lab records by status and expected validity. TypeScript", ts.version);
console.table(counts);
