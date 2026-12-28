import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import {
  AI_PROSE_PATTERN,
  MARKETING_EMOJI_PATTERN,
  buildContentBriefFromTrend,
  sanitizeDirectKorean,
  scoreTrendItem,
  selectTopTrendItem,
} from "./lib/monetize-content-helpers.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const dailyScriptPath = path.join(repoRoot, "scripts/monetize-content-daily.mjs");
const configPath = path.join(repoRoot, "monetize.config.json");
const monetizeKitDir = process.env.MONETIZE_KIT_DIR || "/Users/minyounglee/projects/monetize-kit";

function createFixtureItems() {
  return [
    {
      slug: "2026-12-28-minor-gossip-update",
      title: "간단한 UI 색상 변경 소식 ✨",
      oneLiner: "일부 버튼 색상이 소폭 변경되었습니다.",
      whyItMatters: "소소한 디자인 업데이트입니다.",
      deepDive: "큰 변화 없이 일부 스타일만 조정되었습니다.",
      communityPulse: "",
      category: "product",
      tags: ["ui"],
      importanceScore: 55,
      signalStrength: "notable",
      crossSourceCount: 1,
      primarySource: "rss",
      primaryUrl: "https://example.com/minor-ui",
      sources: [{ platform: "rss", url: "https://example.com/minor-ui", points: 5, comments: 1 }],
      publishedAt: "2026-12-28T01:00:00.000Z",
      editionDate: "2026-12-28",
      briefingSlug: "2026-12-28-h08",
    },
    {
      slug: "2026-12-28-h08-agent-cost-benchmark",
      title: "🚀 GPT-6.3 Astra, 추론 출력 토큰 1/6 축소로 에이전트 과제 비용 $6.13 달성 🔥",
      oneLiner:
        "OpenAI의 새 모델이 지능 지수 64점을 유지하면서도 출력 토큰을 6분의 1로 줄여 과제당 비용을 $6.13까지 낮췄습니다. ✨ https://bit.ly/demo-short",
      whyItMatters:
        "에이전트 자동화 비용의 70% 이상을 차지하는 출력 토큰이 1/6로 줄어들면 상시 배치와 코딩 에이전트의 손익분기점이 완전히 달라집니다. 지금 바로 적용해보세요!",
      deepDive: [
        "## 핵심 벤치마크 및 비용 구조 비교",
        "",
        "Artificial Analysis 실측 데이터에 따르면 기존 모델 대비 출력 토큰이 83% 감소하며 과제당 비용이 $24.50에서 $6.13으로 4분의 1 수준까지 하락했습니다.",
        "",
        "- **출력 토큰 절감**: 기존 대비 1/6 수준으로 불필요한 장문 추론을 압축합니다.",
        "- **과제당 비용 하락**: 100회 배치 실행 시 $2,450에서 $613으로 운영 비용이 줄어듭니다.",
        "- **응답 지연 개선**: 평균 응답 시간이 42초에서 11초로 단축됩니다.",
        "- **실무 검증 포인트**: 복잡한 장기 추론 과제에서는 정확도 저하 여부를 반드시 비교 테스트해야 합니다.",
        "",
        "## 실무 도입 시 점검할 제약 조건",
        "",
        "단일 벤치마크 점수만 보고 전면 교체하기보다 기존 프롬프트 50건으로 A/B 검증을 먼저 수행하십시오.",
      ].join("\n"),
      communityPulse:
        "HN(342점·댓글 189개)과 GeekNews에서는 비용 4분의 1 절감에 호평이 이어졌지만, 장기 멀티스텝 코딩 과제에서는 출력 압축으로 인한 엣지 케이스 누락 여부를 직접 검증해야 한다는 반론도 많았습니다.",
      category: "ai-models",
      tags: ["openai", "benchmark", "cost-efficiency", "agents"],
      importanceScore: 94,
      signalStrength: "breaking",
      crossSourceCount: 3,
      primarySource: "hackernews",
      primaryUrl: "https://example.com/gpt-6-3-astra",
      sources: [
        {
          platform: "hackernews",
          url: "https://example.com/gpt-6-3-astra",
          discussionUrl: "https://news.ycombinator.com/item?id=999001",
          points: 342,
          comments: 189,
        },
        {
          platform: "geeknews",
          url: "https://example.com/gpt-6-3-astra",
          discussionUrl: "https://news.hada.io/topic?id=999001",
          points: 48,
          comments: 21,
        },
      ],
      publishedAt: "2026-12-28T02:00:00.000Z",
      editionDate: "2026-12-28",
      briefingSlug: "2026-12-28-h08",
    },
    {
      slug: "2026-12-28-h08-rust-cache-proxy",
      title: "Rust 기반 경량 캐시 프록시, 10만 RPS 환경서 메모리 48% 절감 실측",
      oneLiner:
        "오픈소스 캐시 프록시 벤치마크에서 기존 프록시 대비 메모리 사용량을 48% 줄이고 p99 지연을 3.2ms로 낮춘 실험 결과가 공개됐습니다.",
      whyItMatters:
        "트래픽 스파이크가 잦은 셀프호스팅 API 서버 운영자가 캐시 계층 비용을 절반 가까이 절감할 수 있는 실전 대안입니다.",
      deepDive: [
        "## 실측 벤치마크 비교",
        "",
        "10만 RPS 부하 테스트에서 기존 프록시 대비 메모리 48% 절감과 p99 지연 3.2ms를 기록했습니다.",
        "",
        "- **메모리 효율**: 4GB에서 2.1GB로 감소.",
        "- **처리 지연**: p99 8.5ms에서 3.2ms로 단축.",
        "- **운영 호환성**: 표준 HTTP 캐시 헤더 100% 지원.",
      ].join("\n"),
      communityPulse:
        "HN(210점·댓글 95개)에서 설정 단순성과 오픈소스 벤치마크 재현성이 높게 평가됐습니다.",
      category: "infra",
      tags: ["rust", "proxy", "benchmark", "infra"],
      importanceScore: 86,
      signalStrength: "trending",
      crossSourceCount: 2,
      primarySource: "hackernews",
      primaryUrl: "https://example.com/rust-cache-proxy",
      sources: [
        {
          platform: "hackernews",
          url: "https://example.com/rust-cache-proxy",
          points: 210,
          comments: 95,
        },
      ],
      publishedAt: "2026-12-28T01:30:00.000Z",
      editionDate: "2026-12-28",
      briefingSlug: "2026-12-28-h08",
    },
  ];
}

test("deterministic Top 1 selection prioritizes practicality, buzz, and evidence density", () => {
  const items = createFixtureItems();
  const scores = items.map((item) => ({ slug: item.slug, score: scoreTrendItem(item) }));
  assert.ok(scores[1].score.totalScore > scores[2].score.totalScore);
  assert.ok(scores[2].score.totalScore > scores[0].score.totalScore);

  const selection1 = selectTopTrendItem(items);
  const selection2 = selectTopTrendItem(items);
  assert.equal(selection1.selected.slug, "2026-12-28-h08-agent-cost-benchmark");
  assert.equal(selection2.selected.slug, selection1.selected.slug);
  assert.equal(selection1.score.totalScore, selection2.score.totalScore);
});

test("duplicate prevention skips published slugs and respects --force", () => {
  const items = createFixtureItems();
  const historySlugs = new Set(["2026-12-28-h08-agent-cost-benchmark"]);

  const nextSelection = selectTopTrendItem(items, { historySlugs, force: false });
  assert.equal(nextSelection.selected.slug, "2026-12-28-h08-rust-cache-proxy");
  assert.equal(nextSelection.skippedCount, 1);

  assert.throws(
    () =>
      selectTopTrendItem(items, {
        slug: "2026-12-28-h08-agent-cost-benchmark",
        historySlugs,
        force: false,
      }),
    /이미 제작 히스토리/
  );

  const forced = selectTopTrendItem(items, {
    slug: "2026-12-28-h08-agent-cost-benchmark",
    historySlugs,
    force: true,
  });
  assert.equal(forced.selected.slug, "2026-12-28-h08-agent-cost-benchmark");
});

test("sanitizer strips AI prose endings, marketing emojis, and short affiliate URLs", () => {
  const dirty =
    "🚀 비용을 70% 절감합니다! 지금 바로 적용해보세요 ✨ https://bit.ly/demo-short 확인하시기 바랍니다.";
  const cleaned = sanitizeDirectKorean(dirty);
  assert.equal((cleaned.match(AI_PROSE_PATTERN) || []).length, 0);
  assert.equal((cleaned.match(MARKETING_EMOJI_PATTERN) || []).length, 0);
  assert.equal(cleaned.includes("bit.ly"), false);

  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const brief = buildContentBriefFromTrend(createFixtureItems()[1], config);
  const slidesBlob = JSON.stringify(brief.slides);
  assert.equal((slidesBlob.match(AI_PROSE_PATTERN) || []).length, 0);
  assert.equal((slidesBlob.match(MARKETING_EMOJI_PATTERN) || []).length, 0);
  assert.equal(slidesBlob.includes("bit.ly"), false);
  assert.equal(brief.brand.preset, "fluted-glass");
  assert.equal(brief.brand.accentColor, "#7DD3FC");
  assert.ok(brief.brand.ctaUrl.includes("/trends/2026-12-28-h08-agent-cost-benchmark"));
  assert.ok(brief.blog.firstPartyEvidence.length >= 2);
  assert.ok(brief.blog.comparisonRows.length >= 3);
  assert.ok(brief.blog.faq.length >= 2);
});

test("CLI runs strict QA (0 warnings) and builds full OSMU pack + delivery-summary.md offline (--no-render)", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "trend-radar-daily-test-"));
  const fixturePath = path.join(tmpRoot, "fixture.json");
  const outBaseDir = path.join(tmpRoot, "daily-content");
  const historyPath = path.join(outBaseDir, ".published-history.json");

  try {
    fs.writeFileSync(
      fixturePath,
      JSON.stringify({ ok: true, items: createFixtureItems() }, null, 2),
      "utf8"
    );

    // 1. Dry-run validates strict QA without creating output folder or history file
    const dryRunRes = spawnSync(
      process.execPath,
      [
        dailyScriptPath,
        "--input",
        fixturePath,
        "--out-dir",
        outBaseDir,
        "--history-file",
        historyPath,
        "--date",
        "2026-12-28",
        "--monetize-kit",
        monetizeKitDir,
        "--dry-run",
      ],
      { cwd: repoRoot, encoding: "utf8" }
    );
    assert.equal(
      dryRunRes.status,
      0,
      `Dry-run failed:\n${dryRunRes.stdout}\n${dryRunRes.stderr}`
    );
    assert.match(dryRunRes.stdout, /QA strict PASSED \(0 errors, 0 warnings\)/);
    assert.equal(fs.existsSync(historyPath), false);

    // 2. Full offline build (--no-render) generates brief, 4 OSMU packs, delivery-summary, and history
    const buildRes = spawnSync(
      process.execPath,
      [
        dailyScriptPath,
        "--input",
        fixturePath,
        "--out-dir",
        outBaseDir,
        "--history-file",
        historyPath,
        "--date",
        "2026-12-28",
        "--monetize-kit",
        monetizeKitDir,
        "--no-render",
      ],
      { cwd: repoRoot, encoding: "utf8" }
    );
    assert.equal(
      buildRes.status,
      0,
      `Build failed:\n${buildRes.stdout}\n${buildRes.stderr}`
    );
    assert.match(buildRes.stdout, /QA strict PASSED \(0 errors, 0 warnings\)/);

    const runDir = path.join(outBaseDir, "2026-12-28-h08-agent-cost-benchmark");
    const expectedFiles = [
      "brief.json",
      "cardnews/slide-01.html",
      "cardnews/slide-06.html",
      "cardnews/preview-sheet.html",
      "captions.md",
      "blog/article.md",
      "blog/article.html",
      "blog/diagram.svg",
      "blog/naver-blog.md",
      "newsletter.md",
      "delivery-summary.md",
    ];
    for (const rel of expectedFiles) {
      const target = path.join(runDir, rel);
      assert.equal(fs.existsSync(target), true, `Missing generated artifact: ${rel}`);
      assert.ok(fs.statSync(target).size > 100, `Artifact unexpectedly empty: ${rel}`);
    }

    const captions = fs.readFileSync(path.join(runDir, "captions.md"), "utf8");
    assert.match(captions, /https:\/\/trend-radar-xi-taupe\.vercel\.app\/trends\/2026-12-28-h08-agent-cost-benchmark/);

    const summary = fs.readFileSync(path.join(runDir, "delivery-summary.md"), "utf8");
    assert.match(summary, /5줄 핵심 요약/);
    assert.match(summary, /오류 0건 · 경고 0건/);

    const history = JSON.parse(fs.readFileSync(historyPath, "utf8"));
    assert.equal(history.entries.length, 1);
    assert.equal(history.entries[0].slug, "2026-12-28-h08-agent-cost-benchmark");

    // 3. Second run automatically skips already-published Top 1 and selects #2 candidate
    const secondRes = spawnSync(
      process.execPath,
      [
        dailyScriptPath,
        "--input",
        fixturePath,
        "--out-dir",
        outBaseDir,
        "--history-file",
        historyPath,
        "--date",
        "2026-12-28",
        "--monetize-kit",
        monetizeKitDir,
        "--no-render",
      ],
      { cwd: repoRoot, encoding: "utf8" }
    );
    assert.equal(
      secondRes.status,
      0,
      `Second build failed:\n${secondRes.stdout}\n${secondRes.stderr}`
    );
    assert.equal(
      fs.existsSync(path.join(outBaseDir, "2026-12-28-h08-rust-cache-proxy", "delivery-summary.md")),
      true
    );
    const updatedHistory = JSON.parse(fs.readFileSync(historyPath, "utf8"));
    assert.equal(updatedHistory.entries.length, 2);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
