import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  AI_PROSE_PATTERN,
  MARKETING_EMOJI_PATTERN,
  SLIDE_WORD_HARD_LIMIT,
  buildContentBriefFromTrend,
  countWords,
  scoreTrendItem,
  selectTopTrendItem,
} from "./brief-builder.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");

const richItem = {
  slug: "2026-12-28-h12-fluted-glass-test",
  briefingSlug: "2026-12-28-h12",
  editionDate: "2026-12-28",
  title: "GPT-6.3 Astra: 출력 토큰 83% 축소로 에이전트 실행 비용 $6.13 달성",
  originalTitle: "GPT-6.3 Astra cuts output tokens by 83%",
  oneLiner:
    "추론 압축 기법으로 과제당 비용을 $24.50에서 $6.13으로 줄이면서 지능 지수 64점을 유지한 실측 결과가 공개되었습니다.",
  whyItMatters:
    "코딩 에이전트와 상시 배치 파이프라인의 핵심 비용 병목인 출력 토큰 단가를 4분의 1 수준으로 낮춰 팀 단위 도입 문턱이 크게 내려갑니다.",
  deepDive: [
    "## 벤치마크 핵심 수치 비교",
    "",
    "실측 데이터에서 출력 토큰이 83% 감소했고 응답 지연은 42초에서 11초로 단축되었습니다.",
    "",
    "- **토큰 압축**: 기존 대비 1/6 수준으로 장문 추론을 압축합니다.",
    "- **비용 절감**: 100회 배치 실행 시 $2,450에서 $613으로 감소합니다.",
    "- **지연 시간**: 평균 응답 시간이 42초에서 11초로 줄어듭니다.",
    "- **검증 과제**: 장기 멀티스텝 코딩에서는 엣지 케이스 정확도 비교가 필요합니다.",
    "",
    "## 실무 도입 체크포인트",
    "",
    "전면 교체 전에 기존 프롬프트 50건으로 A/B 테스트를 수행해야 합니다.",
  ].join("\n"),
  communityPulse:
    "HN(342점·댓글 189개)에서는 비용 절감 폭에 호평이 이어졌으나 장기 추론 안정성 검증 요구도 높았습니다.",
  category: "ai-models",
  tags: ["openai", "agents", "benchmark", "cost"],
  importanceScore: 93,
  signalStrength: "breaking",
  crossSourceCount: 3,
  primarySource: "hackernews",
  primaryUrl: "https://example.com/gpt-6-3-astra",
  sources: [
    {
      platform: "hackernews",
      url: "https://example.com/gpt-6-3-astra",
      points: 342,
      comments: 189,
    },
    {
      platform: "geeknews",
      url: "https://news.hada.io/topic?id=12345",
      points: 58,
      comments: 24,
    },
  ],
  publishedAt: "2026-12-28T03:00:00.000Z",
};

test("brief-builder.mjs stays pure ESM with zero node:fs or node:path imports", () => {
  const src = fs.readFileSync(path.join(__dirname, "brief-builder.mjs"), "utf8");
  assert.equal(src.includes("node:fs"), false);
  assert.equal(src.includes("node:path"), false);
});

test("buildContentBriefFromTrend extracts rich 6-slide deck, SNS captions, and SEO blocks from full deepDive", () => {
  const config = JSON.parse(
    fs.readFileSync(path.join(repoRoot, "monetize.config.json"), "utf8")
  );
  const score = scoreTrendItem(richItem);
  const brief = buildContentBriefFromTrend(richItem, config, { score });

  assert.equal(brief.brand.preset, "fluted-glass");
  assert.ok(brief.slides.slide01.powerHook.includes("\n"));
  assert.equal(brief.slides.slide02.before.points.length, 3);
  assert.equal(brief.slides.slide02.after.points.length, 3);
  assert.equal(brief.slides.slide03.items.length, 4);
  assert.equal(brief.slides.slide04.bands.length, 3);
  assert.equal(brief.slides.slide05.hud.bars.length, 4);
  assert.equal(brief.slides.slide06.checklist.length, 3);

  // Confirm rich deepDive bullets were extracted into Slide 03
  const slide03Names = brief.slides.slide03.items.map((i) => i.name);
  assert.ok(slide03Names.some((n) => n.includes("토큰") || n.includes("비용")));

  // Confirm zero AI prose or emojis in slides
  const slidesJson = JSON.stringify(brief.slides);
  assert.equal((slidesJson.match(AI_PROSE_PATTERN) || []).length, 0);
  assert.equal((slidesJson.match(MARKETING_EMOJI_PATTERN) || []).length, 0);

  // Confirm slide word budgets
  assert.ok(countWords(brief.slides.slide01.powerHook) <= SLIDE_WORD_HARD_LIMIT);
  assert.ok(brief.sns.xPost.includes(`/trends/${richItem.slug}`));
  assert.ok(brief.sns.reelsScript.length === 4);
  assert.ok(brief.blog.comparisonRows.length >= 3);
  assert.ok(brief.blog.faq.length === 3);
});

test("buildContentBriefFromTrend degrades gracefully when deepDive is empty", () => {
  const emptyDeepItem = { ...richItem, deepDive: "", communityPulse: null };
  const brief = buildContentBriefFromTrend(emptyDeepItem, {});

  assert.ok(brief.slides.slide01.powerHook.length > 0);
  assert.ok(brief.slides.slide03.items.length >= 3);
  assert.equal(brief.slides.slide04.bands.length, 3);
  assert.equal(brief.slides.slide06.checklist.length, 3);
});

test("selectTopTrendItem picks highest scoring candidate deterministically", () => {
  const lowItem = {
    ...richItem,
    slug: "2026-12-28-h12-low-signal",
    importanceScore: 52,
    signalStrength: "notable",
    crossSourceCount: 1,
    deepDive: "간단한 업데이트 안내.",
    sources: [{ platform: "web", url: "https://example.com/low" }],
  };
  const res = selectTopTrendItem([lowItem, richItem], { force: true });
  assert.equal(res.selected.slug, richItem.slug);
});

test("studio glass artworks and Korean OG fonts are bundled on disk", () => {
  const studioFiles = [
    "public/studio/fluted-glass.jpg",
    "public/studio/liquid-glass.jpg",
    "public/studio/liquid-chrome.jpg",
    "public/studio/glass-block.jpg",
  ];
  for (const rel of studioFiles) {
    const abs = path.join(repoRoot, rel);
    assert.equal(fs.existsSync(abs), true, `Missing studio asset: ${rel}`);
    const size = fs.statSync(abs).size;
    assert.ok(size > 20_000 && size < 400_000, `Unexpected asset size for ${rel}: ${size}`);
  }

  for (const rel of [
    "src/assets/fonts/Pretendard-Bold.subset.woff",
    "src/assets/fonts/Pretendard-Medium.subset.woff",
  ]) {
    const abs = path.join(repoRoot, rel);
    assert.equal(fs.existsSync(abs), true, `Missing OG font: ${rel}`);
    assert.ok(fs.statSync(abs).size > 100_000, `OG font too small: ${rel}`);
  }
});
