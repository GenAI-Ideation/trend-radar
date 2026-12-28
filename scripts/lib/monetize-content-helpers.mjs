import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_BASE_URL,
  sanitizeBlogText,
} from "../../src/lib/card-news/brief-builder.mjs";

export * from "../../src/lib/card-news/brief-builder.mjs";

export function loadPublishedHistory(historyPath) {
  if (!fs.existsSync(historyPath)) {
    return { version: 1, updatedAt: null, entries: [] };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(historyPath, "utf8"));
    const entries = Array.isArray(raw.entries) ? raw.entries : [];
    return {
      version: Number(raw.version) || 1,
      updatedAt: raw.updatedAt ?? null,
      entries,
    };
  } catch {
    return { version: 1, updatedAt: null, entries: [] };
  }
}

export function savePublishedHistory(historyPath, history) {
  fs.mkdirSync(path.dirname(historyPath), { recursive: true });
  const payload = {
    version: 1,
    updatedAt: new Date().toISOString(),
    entries: history.entries,
  };
  fs.writeFileSync(historyPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

export function recordPublishedHistory(historyPath, entry) {
  const history = loadPublishedHistory(historyPath);
  const filtered = history.entries.filter((e) => e.slug !== entry.slug);
  filtered.unshift(entry);
  history.entries = filtered;
  savePublishedHistory(historyPath, history);
  return history;
}

export function loadTrendItemsFromFile(inputPath) {
  const resolved = path.resolve(inputPath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`입력 JSON 파일을 찾을 수 없습니다: ${resolved}`);
  }
  const raw = JSON.parse(fs.readFileSync(resolved, "utf8"));
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.items)) return raw.items;
  if (raw && typeof raw === "object" && raw.slug && raw.title) return [raw];
  throw new Error(
    `지원하지 않는 입력 JSON 형식입니다(${resolved}). 배열, { items: [...] }, 또는 단일 이슈 객체가 필요합니다.`
  );
}

export function buildDeliverySummaryMarkdown({
  item,
  brief,
  score,
  runDate,
  outputDir,
  repoRoot,
  qaSummary,
  renderedPngs,
  dataSource,
  baseUrl,
}) {
  const cleanBase = String(baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const issueUrl = `${cleanBase}/trends/${item.slug}`;
  const relDir = path.relative(repoRoot, outputDir) || outputDir;
  const pngStatus = renderedPngs
    ? "2160×2700 고해상도 PNG 6장 렌더링 완료"
    : "HTML 6장 생성 완료 (--no-render 또는 Chrome 미탐지)";

  const expectedFiles = [
    "brief.json",
    ...(renderedPngs
      ? [
          "cardnews/slide-01.png",
          "cardnews/slide-02.png",
          "cardnews/slide-03.png",
          "cardnews/slide-04.png",
          "cardnews/slide-05.png",
          "cardnews/slide-06.png",
        ]
      : [
          "cardnews/slide-01.html",
          "cardnews/slide-02.html",
          "cardnews/slide-03.html",
          "cardnews/slide-04.html",
          "cardnews/slide-05.html",
          "cardnews/slide-06.html",
        ]),
    "cardnews/preview-sheet.html",
    "captions.md",
    "blog/article.md",
    "blog/article.html",
    "blog/diagram.svg",
    "blog/naver-blog.md",
    "newsletter.md",
    "delivery-summary.md",
  ];

  const fileRows = expectedFiles
    .map((relFile) => {
      const full = path.join(outputDir, relFile);
      const exists = relFile === "delivery-summary.md" || fs.existsSync(full);
      const marker = exists ? "OK" : "MISSING";
      return `- [${marker}] \`${path.join(relDir, relFile)}\``;
    })
    .join("\n");

  return `# 오늘의 자동 콘텐츠 배달 요약 (${runDate})

## 5줄 핵심 요약
1. **선정 이슈 (Top 1):** ${item.title} (\`${item.slug}\`, 종합 ${score.totalScore}/100점 — 실용성 ${score.practicality} · 화제성 ${score.buzz} · 근거 밀도 ${score.evidenceDensity})
2. **한 줄 요지:** ${sanitizeBlogText(item.oneLiner || item.title)}
3. **품질 검수(QA):** \`monetize content qa --strict\` 통과 (오류 ${qaSummary.errors}건 · 경고 ${qaSummary.warnings}건)
4. **제작 완료 산출물:** 카드뉴스 6장(${pngStatus}) + 복붙 캡션/릴스 대본 + SEO/네이버 블로그 & SVG 도표 + 80:20 뉴스레터
5. **원문 & 구독 링크:** [이슈 브리핑 전문](${issueUrl}) · [TREND RADAR 무료 구독](${cleanBase}) (데이터 출처: \`${dataSource}\`)

---

## 생성 파일 목록 (\`${relDir}\`)
${fileRows}

---

## 빠른 발행 순서
1. \`${path.join(relDir, "cardnews/preview-sheet.html")}\` 또는 6장 PNG(\`slide-01.png\` ~ \`slide-06.png\`)를 열어 글자 잘림이 없는지 10초 확인합니다.
2. **인스타그램 · 스레드:** \`cardnews/slide-01.png\` ~ \`06.png\` 업로드 + \`captions.md\`의 1번 캡션 복붙.
3. **X(트위터):** \`captions.md\`의 2번 단건 글 복붙 + 표지(\`slide-01.png\`) 첨부.
4. **블로그:** 자체 블로그는 \`blog/article.md\` + \`blog/diagram.svg\`, 네이버 블로그는 \`blog/naver-blog.md\` + 카드뉴스 6장 업로드.
5. **뉴스레터:** \`newsletter.md\` 제목·미리보기·본문을 발송 도구에 붙여 넣어 예약 발송합니다.

> 브리프 ID: \`${brief.id}\` · 테마: \`${brief.brand.preset}\` (\`${brief.brand.accentColor}\`) · 핸들: \`${brief.brand.handle}\`
`;
}
