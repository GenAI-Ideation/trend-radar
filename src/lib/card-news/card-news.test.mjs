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
  hasDanglingKoreanEnding,
  scoreTrendItem,
  selectTopTrendItem,
  stripInlineBackticks,
} from "./brief-builder.mjs";
import { assignGridCardLayout } from "./grid-layout.ts";
import { getCardVisualPattern } from "./visual-pattern.ts";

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

test("extractHeadlineHook eliminates repetitive 임팩트 fallback spam across diverse items", () => {
  const diverseItems = [
    {
      ...richItem,
      slug: "item-1-deepseek",
      title: "단일 GB10(128GB)에서 510GB `DeepSeek-V4.1-Flash-1214` 37.3 tok/s 달성: 2비트 전문가 양자화",
      oneLiner: "128GB 통합 메모리로 510GB 모델을 37.3 tok/s까지 끌어올린 실측 기록입니다.",
    },
    {
      ...richItem,
      slug: "item-2-bash",
      title: "“코딩 에이전트에 `read·write·edit` 빼고 Bash 하나면 충분” 실증: 240회 100% 통과",
      oneLiner: "전용 파일 도구를 빼고 Bash만 남겨도 성공률 100%와 입력 토큰 20~38% 절감을 기록했습니다.",
    },
    {
      ...richItem,
      slug: "item-3-riemann",
      title: "`Riemann-8K`(arXiv:2612.32252): 1,700만 줄 리만 가설 Lean 증명에서 채굴한 데이터로 수학 증명 2배 도약",
      oneLiner: "8,058건의 Lean 검증 데이터로 오픈웨이트 수학 증명 성능을 2배 끌어올렸습니다.",
    },
    {
      ...richItem,
      slug: "item-4-m4max",
      title: "M4 Max MacBook Pro에서 Linux 배터리 수명 최대 2.8배 연장: 유휴 2.38W 달성",
      oneLiner: "18개 커널 패치로 소비전력을 32~64% 줄이고 유휴 전력을 2.38W까지 낮췄습니다.",
    },
    {
      ...richItem,
      slug: "item-5-tinyasr",
      title: "텔레그램발 온디바이스 음성인식 `TinyASR`·`tinylid` 공개: 36MiB 팩으로 Common Voice 5.1%",
      oneLiner: "46MB RAM으로 75개 언어 실시간 음성인식을 처리하며 GPL-3.0으로 공개됐습니다.",
    },
    {
      ...richItem,
      slug: "item-6-pipden",
      title: "Show GN `pipden`: Ghostty 엔진·네이티브 Swift macOS 터미널, 재부팅 후 탭·Claude Code 대화 복원",
      oneLiner: "재부팅 후에도 Claude Code 대화와 작업공간을 자동 복원하는 macOS 터미널입니다.",
    },
    {
      ...richItem,
      slug: "item-7-win31",
      title: "IBM OS/2 2.x 내장 `Windows 3.1` 소스 코드 아카이브 유출: 클린룸 오염 경고",
      oneLiner: "IBM OS/2용 Windows 3.1 소스 코드 덤프가 유출되며 오픈소스 클린룸 오염 위험이 부각됐습니다.",
    },
    {
      ...richItem,
      slug: "item-8-mario",
      title: "`Super Mario Bros.`(1985) 컨트롤러 입력만으로 NES 2KB RAM에 W4A8 트랜스포머 탑재",
      oneLiner: "컨트롤러 입력 시퀀스만으로 1,797바이트 RAM에 초소형 트랜스포머를 주입했습니다.",
    },
    {
      ...richItem,
      slug: "item-9-cancer",
      title: "“대변 미생물 아종 ML로 대장암 90% 탐지” 보도, HN·GeekNews 교차 검증서 ‘특이도 33%’ 논란",
      oneLiner: "보도자료에 위양성률이 빠져 있고 공개 코드 재계산상 특이도가 크게 낮다는 지적이 쏟아졌습니다.",
    },
    {
      ...richItem,
      slug: "item-10-dolphin",
      title: "Dolphin 2612, 셰이더 다음 병목 ‘JIT 재컴파일 끊김’ 정면 돌파: `dcbf` 우회 제거",
      oneLiner: "데이터 지향 설계로 JIT 재컴파일 지연을 줄였습니다.",
    },
    {
      ...richItem,
      slug: "item-11-anubis",
      title: "AI 크롤러 차단 PoW 미들웨어 ‘Anubis’ 실효성 논쟁: 기본 설정의 `Mozilla` UA 조건",
      oneLiner: "기본 설정에서는 일반 브라우저만 지연시키고 전용 스크래퍼는 거의 막지 못한다는 반론이 충돌했습니다.",
    },
    {
      ...richItem,
      slug: "item-12-alloy",
      title: "100달러 미만 예산으로 처음부터 학습한 161M 하이브리드 모델 ‘Alloy-161M-Preview’ Apache 2.0 공개",
      oneLiner: "100달러 미만 연산비로 161M 하이브리드 언어모델을 학습해 Apache 2.0으로 공개했습니다.",
    },
  ];

  const hooks = [];
  for (const candidate of diverseItems) {
    const brief = buildContentBriefFromTrend(candidate, {});
    const hook = brief.slides.slide01.powerHook;
    hooks.push(hook);
    assert.equal(hook.includes("임팩트"), false, `Unexpected 임팩트 spam in: ${hook}`);
    assert.equal(hook.includes("`"), false, `Raw backtick leaked in hook: ${hook}`);
    assert.equal(brief.slides.slide01.leadIn.includes("`"), false, `Raw backtick leaked in leadIn`);
    assert.ok(countWords(hook) <= SLIDE_WORD_HARD_LIMIT);
  }

  // Every card should have a distinct headline hook
  assert.equal(new Set(hooks).size, diverseItems.length);
});

test("stripInlineBackticks removes markdown code fences and stray backticks cleanly", () => {
  assert.equal(
    stripInlineBackticks("단일 GB10에서 `DeepSeek-V4.1`과 `tinylid` 실행"),
    "단일 GB10에서 DeepSeek-V4.1과 tinylid 실행"
  );
  assert.equal(stripInlineBackticks("``nested`` and stray ` tick"), "nested and stray tick");
});

test("mix grid assignment guarantees even distribution and zero adjacent duplicate themes or templates in 3-col and 2-col grids", () => {
  const sampleDecks = Array.from({ length: 12 }, (_, idx) => ({
    slug: `2026-12-28-deck-${idx + 1}`,
    category: idx % 2 === 0 ? "ai-models" : "infra",
    slides: {
      slide05: {
        hud: {
          primaryStat: idx % 3 === 0 ? `${(idx + 1) * 10}%` : `${85 + (idx % 10)}점`,
        },
      },
    },
  }));

  const layout = assignGridCardLayout(sampleDecks, "mix");
  assert.equal(layout.length, 12);

  // Even distribution across all 4 studio textures and all 4 cover templates
  const themeCounts = new Map();
  const templateCounts = new Map();
  for (const slot of layout) {
    themeCounts.set(slot.themeId, (themeCounts.get(slot.themeId) ?? 0) + 1);
    templateCounts.set(slot.templateId, (templateCounts.get(slot.templateId) ?? 0) + 1);
  }
  assert.equal(themeCounts.size, 4);
  for (const count of themeCounts.values()) {
    assert.equal(count, 3);
  }
  assert.equal(templateCounts.size, 4);

  // Verify zero horizontal or vertical adjacency in BOTH 3-column and 2-column grids
  for (const cols of [3, 2]) {
    for (let i = 0; i < layout.length; i += 1) {
      if (i % cols !== 0) {
        assert.notEqual(
          layout[i].themeId,
          layout[i - 1].themeId,
          `Horizontal theme duplicate at idx ${i} (${cols}-col)`
        );
        assert.notEqual(
          layout[i].templateId,
          layout[i - 1].templateId,
          `Horizontal template duplicate at idx ${i} (${cols}-col)`
        );
      }
      if (i >= cols) {
        assert.notEqual(
          layout[i].themeId,
          layout[i - cols].themeId,
          `Vertical theme duplicate at idx ${i} (${cols}-col)`
        );
        assert.notEqual(
          layout[i].templateId,
          layout[i - cols].templateId,
          `Vertical template duplicate at idx ${i} (${cols}-col)`
        );
      }
    }
  }
});

test("getCardVisualPattern generates distinct, deterministic patterns per slug even within a single theme", () => {
  const slugs = [
    "2026-12-28-alpha",
    "2026-12-28-beta",
    "2026-12-28-gamma",
    "2026-12-28-delta",
    "2026-12-28-epsilon",
    "2026-12-28-zeta",
  ];

  const signatures = new Set();
  for (const slug of slugs) {
    const p1 = getCardVisualPattern(slug, "fluted-glass", "ai-models");
    const p2 = getCardVisualPattern(slug, "fluted-glass", "ai-models");
    assert.deepEqual(p1, p2, "Pattern must be deterministic for SSR/CSR hydration");

    const sig = `${p1.objectPositionX}:${p1.objectPositionY}:${p1.zoom}:${p1.flipX}:${p1.hueRotateDeg}:${p1.fluted.ribPitchPx}:${p1.fluted.prismBandX}`;
    signatures.add(sig);
  }
  assert.equal(signatures.size, slugs.length, "Every card in the same theme must have a distinct generated pattern");
});

test("intuitive editorial headline engine produces complete Korean headlines with zero robotic fillers or dangling modifiers", () => {
  const BANNED_FILLERS = ["핵심 지표", "임팩트", "실무 효용", "핵심 수치", "주요 변화", "효율 도약", "실측 검증"];

  const trickyRealWorldCases = [
    {
      ...richItem,
      slug: "case-claude-opus56",
      category: "agents",
      title: "Claude Opus 5.6 무단 코드 삭제 제보와 ‘에이전트 신뢰 위기’: 리팩터링 중 고정 UA 제거·연구 IP 중복 논란 확산",
      oneLiner: "Claude Opus 5.6이 리팩터링 도중 고정 User-Agent 코드를 경고 없이 삭제했다는 제보가 확산됐습니다.",
      expectLeadIncludes: "Claude Opus 5.6",
      expectHookIncludes: "에이전트 신뢰 위기",
    },
    {
      ...richItem,
      slug: "case-abstraction-layer",
      category: "agents",
      title: "소프트웨어의 다음 혁신은 추상화 계층을 걷어내는 데서 온다 — AI 에이전트가 바꾼 소프트웨어 엔지니어링",
      oneLiner: "AI 에이전트 시대에는 복잡한 추상화 계층을 걷어내는 설계가 경쟁력이 된다는 분석입니다.",
      expectLeadIncludes: "에이전트",
      expectHookIncludes: "추상화",
    },
    {
      ...richItem,
      slug: "case-troomi",
      category: "infra",
      title: "Troomi: 군사급 보안 내세운 키즈 스마트폰 앱, 평문 토큰과 취약한 API로 아동 위치 노출",
      oneLiner: "키즈 스마트폰 앱 Troomi에서 평문 토큰과 API 결함이 발견돼 아동 위치 정보가 노출됐습니다.",
      expectLeadIncludes: "Troomi",
      expectHookIncludes: "아동 위치 노출",
    },
    {
      ...richItem,
      slug: "case-hackerrank",
      category: "dev-tools",
      title: "코딩 테스트에 macOS 전체 디스크 접근 권한 요구가 정상인가 — HackerRank 데스크톱 감독 앱 논란",
      oneLiner: "HackerRank 감독 앱이 응시자에게 macOS 전체 디스크 접근 권한을 요구해 개발자 반발이 커졌습니다.",
      expectLeadIncludes: "HackerRank",
      expectHookIncludes: "전체 디스크 접근 권한",
    },
    {
      ...richItem,
      slug: "case-sony-playstation",
      category: "industry",
      title: "Sony PlayStation, 개인정보처리방침에 옵트아웃 없는 AI 학습 조항 추가 — 9월 시행 후 3개월 내 적용",
      oneLiner: "소니 플레이스테이션이 개인정보처리방침을 개정해 옵트아웃 없는 AI 학습 조항을 추가했습니다.",
      expectLeadIncludes: "Sony PlayStation",
      expectHookIncludes: "옵트아웃",
      forbidStatPattern: /개월/,
    },
    {
      ...richItem,
      slug: "case-md5-sha1-dualcoll",
      category: "infra",
      title: "MD5·SHA-1 최초 동시 충돌 실증(dualcoll): 16코어 CPU 20초 만에 같은 입력으로 두 해시 충돌",
      oneLiner: "16코어 CPU에서 단 20초 만에 MD5와 SHA-1 동시 충돌을 일으키는 실증이 공개됐습니다.",
      expectLeadIncludes: "MD5·SHA-1",
      expectHookIncludes: "충돌",
      forbidStatPattern: /초/,
    },
    {
      ...richItem,
      slug: "case-glibc-cve",
      category: "infra",
      title: "26년 묵은 glibc 로컬 루트 취약점(CVE-2026-136270): OUTPUT_CHARSET=UTF-7이 setuid 바이너리에 포맷 스트링을 여는 경로",
      oneLiner: "주요 리눅스 배포판에서 비밀번호 없이 루트 셸을 얻는 26년 묵은 취약점이 공개됐습니다.",
      communityPulse: "HN 1,158점·댓글 412개로 폭발적인 보안 경보가 이어졌습니다.",
      expectLeadIncludes: "glibc",
      expectHookIncludes: "로컬 루트 취약점",
      forbidStatPattern: /1,158점/,
    },
    {
      ...richItem,
      slug: "case-ansible-followup",
      category: "infra",
      title: "[후속·정정] Ansible Galaxy 장기 중단은 12월 7일 제로데이 인프라 침해 — 버전 고정도 무결성 못 지켜",
      oneLiner: "Ansible Galaxy 중단이 36시간 넘는 제로데이 프로덕션 침해로 확인됐습니다.",
      expectLeadIncludes: "Ansible Galaxy",
      expectHookIncludes: "제로데이 인프라 침해",
      forbidStatPattern: /시간/,
    },
    {
      ...richItem,
      slug: "case-unute-100k",
      category: "dev-tools",
      title: "Unute: 10만 사용자 규모 실시간 협업 상태 동기화 엔진 공개",
      oneLiner: "Unute가 10만 동시 사용자를 지원하는 경량 실시간 협업 엔진을 공개했습니다.",
      expectLeadIncludes: "Unute",
      expectHookIncludes: "협업 상태 동기화",
    },
    {
      ...richItem,
      slug: "case-gemini-price-double",
      category: "ai-models",
      title: "1월 1일부 Gemini 3.8·3.6 Flash 유료 API 단가 2배 전환 — 신형 4 Hydrogen과 가격 동일·캐시 역전 발생",
      oneLiner: "Gemini 3.8·3.6 Flash 유료 API 단가가 2배로 인상됐습니다.",
      expectLeadIncludes: "Gemini 3.8·3.6 Flash",
      expectHookIncludes: "단가 2배 전환",
    },
    {
      ...richItem,
      slug: "case-show-gn-sori-mp3",
      category: "open-source",
      title: "Show GN ‘sori-mp3’: C·FFI·unsafe 없는 순수 Rust MP3 코덱 — 모노 객관 지표 LAME 동등",
      oneLiner: "C와 unsafe 없이 순수 Rust로 작성된 MP3 코덱입니다.",
      expectLeadIncludes: "Show GN",
      expectHookIncludes: "순수 Rust MP3 코덱",
    },
    {
      ...richItem,
      slug: "case-claude-class-action",
      category: "industry",
      title: "[후속] Anthropic Claude Desktop 집단소송 제기(N.D. Cal.)와 ‘Glistening Summit’·데이터 보전 요청 확산",
      oneLiner: "북부캘리포니아 연방법원에 집단소송이 제기되고 데이터 보전 요청이 확산됐습니다.",
      expectLeadIncludes: "후속",
      expectHookIncludes: "집단소송",
    },
  ];

  for (const tc of trickyRealWorldCases) {
    const brief = buildContentBriefFromTrend(tc, {});
    const { leadIn, powerHook } = brief.slides.slide01;
    const { primaryStat, primaryUnit } = brief.slides.slide05.hud;
    const flatHook = powerHook.replace(/\n/g, " ");

    assert.ok(powerHook.includes("\n"), `Expected 2-line powerHook for ${tc.slug}: "${powerHook}"`);
    assert.equal(hasDanglingKoreanEnding(flatHook), false, `Dangling Korean ending in ${tc.slug}: "${flatHook}"`);
    assert.equal(/\[[^\]]+\]|CVE-|arXiv:|Show\s+[HG]N/i.test(flatHook), false, `Noisy tag/code leaked into powerHook for ${tc.slug}: "${flatHook}"`);

    for (const banned of BANNED_FILLERS) {
      assert.equal(flatHook.includes(banned), false, `Banned filler "${banned}" in powerHook for ${tc.slug}: "${flatHook}"`);
      assert.equal(primaryUnit.includes(banned), false, `Banned filler "${banned}" in primaryUnit for ${tc.slug}: "${primaryUnit}"`);
    }

    assert.ok(
      leadIn.includes(tc.expectLeadIncludes),
      `Expected leadIn "${leadIn}" to include "${tc.expectLeadIncludes}" for ${tc.slug}`
    );
    assert.ok(
      flatHook.includes(tc.expectHookIncludes),
      `Expected powerHook "${flatHook}" to include "${tc.expectHookIncludes}" for ${tc.slug}`
    );
    if (tc.forbidStatPattern) {
      assert.equal(
        tc.forbidStatPattern.test(primaryStat),
        false,
        `Forbidden stat "${primaryStat}" matched ${tc.forbidStatPattern} for ${tc.slug}`
      );
    }
    assert.ok(countWords(`${leadIn} ${flatHook}`) <= SLIDE_WORD_HARD_LIMIT);
  }
});

test("hasDanglingKoreanEnding accurately flags dangling modifiers/particles while allowing valid Korean nouns", () => {
  // Dangling fragments that MUST be flagged
  assert.equal(hasDanglingKoreanEnding("리팩터링 중 고정"), true);
  assert.equal(hasDanglingKoreanEnding("AI 에이전트가 바꾼"), true);
  assert.equal(hasDanglingKoreanEnding("군사급 보안 내세운"), true);
  assert.equal(hasDanglingKoreanEnding("지원 중인 모든"), true);
  assert.equal(hasDanglingKoreanEnding("에이전트가"), true);
  assert.equal(hasDanglingKoreanEnding("버전 고정도 무결성 못"), true);
  assert.equal(hasDanglingKoreanEnding("옵트아웃 없는"), true);
  assert.equal(hasDanglingKoreanEnding("AI 에이전트를 위한"), true);

  // Valid complete Korean headlines that MUST pass
  assert.equal(hasDanglingKoreanEnding("무단 코드 삭제 제보와 에이전트 신뢰 위기"), false);
  assert.equal(hasDanglingKoreanEnding("개인정보처리방침에 옵트아웃 없는 AI 학습 조항 추가"), false);
  assert.equal(hasDanglingKoreanEnding("코딩 테스트에 macOS 전체 디스크 권한 요구가 정상인가"), false);
  assert.equal(hasDanglingKoreanEnding("26년 묵은 glibc 로컬 루트 취약점"), false);
  assert.equal(hasDanglingKoreanEnding("듀얼스택 기본 설정서 14년 잠복한 원격 메모리 손상·RCE 경로"), false);
  assert.equal(hasDanglingKoreanEnding("thinking 비활성화 불가"), false);
  assert.equal(hasDanglingKoreanEnding("읽기만 되는 파일로 root가 된다"), false);
  assert.equal(hasDanglingKoreanEnding("보안 인증서"), false);
  assert.equal(hasDanglingKoreanEnding("투자 계약서"), false);
  assert.equal(hasDanglingKoreanEnding("차세대 프로세서"), false);
  assert.equal(hasDanglingKoreanEnding("시간당 최저가"), false);
  assert.equal(hasDanglingKoreanEnding("메모리 안전 길잡이"), false);
  assert.equal(hasDanglingKoreanEnding("합의문"), false);
  assert.equal(hasDanglingKoreanEnding("웹 보안 표준 재정의"), false);
});

test("explicit coverKicker and coverHeadline render verbatim including signs, periods, polite forms, and true 1-line headlines", () => {
  const verbatimCases = [
    ["삼성전자 영업이익\n-35% 급감", ["삼성전자 영업이익", "-35% 급감"]],
    ["네이버 클라우드\n보안 인증서", ["네이버 클라우드", "보안 인증서"]],
    ["AI 정상회의\n합의문 채택", ["AI 정상회의", "합의문 채택"]],
    ["국회 본회의\nAI 기본법 통과", ["국회 본회의", "AI 기본법 통과"]],
    ["애플 차세대\nM5 프로세서", ["애플 차세대", "M5 프로세서"]],
    ["집단소송 제기\nN.D. Cal.", ["집단소송 제기", "N.D. Cal."]],
    ["보안 업데이트\n지금 적용해보세요", ["보안 업데이트", "지금 적용해보세요"]],
  ];

  for (const [rawHeadline, expectedLines] of verbatimCases) {
    const brief = buildContentBriefFromTrend(
      {
        ...richItem,
        coverKicker: "공식 발표 · N.D. Cal.",
        coverHeadline: rawHeadline,
      },
      {}
    );
    assert.equal(brief.slides.slide01.leadIn, "공식 발표 · N.D. Cal.");
    assert.deepEqual(brief.slides.slide01.powerHook.split("\n"), expectedLines);
    assert.equal(brief.slides.slide01.accentHighlight, expectedLines[1]);
  }

  // True 1-line explicit coverHeadline must NOT fabricate a 2nd line and must keep accentHighlight empty
  for (const singleLine of ["OpenTelemetry", "DeepSeek-V4.1"]) {
    const brief = buildContentBriefFromTrend(
      {
        ...richItem,
        coverKicker: "오픈소스 릴리스",
        coverHeadline: `  ${singleLine}  `,
      },
      {}
    );
    assert.equal(brief.slides.slide01.powerHook, singleLine);
    assert.equal(brief.slides.slide01.powerHook.includes("\n"), false);
    assert.equal(brief.slides.slide01.accentHighlight, "");
  }

  // Subject for Slide 02 / Slide 06 / Blog / Newsletter / FAQ MUST come from item.title, NEVER coverHeadline line 1
  const subjectCheck = buildContentBriefFromTrend(
    {
      ...richItem,
      title: "OpenAI, 신규 추론 모델 가격 40% 인하 발표",
      coverHeadline: "오픈AI가\n가격 40% 인하",
    },
    {}
  );
  assert.equal(subjectCheck.slides.slide02.title.includes("오픈AI가"), false);
  assert.equal(subjectCheck.slides.slide06.checklist.join(" ").includes("오픈AI가"), false);
  assert.equal(subjectCheck.blog.faq.map((f) => f.question).join(" ").includes("오픈AI가"), false);
  assert.equal(subjectCheck.newsletter.valueTitle.includes("오픈AI가"), false);
  assert.ok(subjectCheck.slides.slide02.title.includes("OpenAI"));
});

test("metric extraction preserves multi-comma currencies, Unicode minus, A->B transition results, and strips unparenthesized community scores", () => {
  const multiComma = buildContentBriefFromTrend(
    {
      ...richItem,
      title: "대형 클라우드 비용 $1,200,000 및 12,345,678달러 계약 분석",
      oneLiner: "대규모 계약 비용 $1,200,000 분석입니다.",
      deepDive: "",
    },
    {}
  );
  assert.equal(multiComma.slides.slide05.hud.primaryStat, "$1,200,000");

  const unicodeMinus = buildContentBriefFromTrend(
    {
      ...richItem,
      title: "삼성전자 영업이익 −35% 급감 분석",
      oneLiner: "영업이익이 −35% 급감했습니다.",
      deepDive: "",
    },
    {}
  );
  assert.equal(unicodeMinus.slides.slide05.hud.primaryStat, "-35%");

  const transition = buildContentBriefFromTrend(
    {
      ...richItem,
      title: "3nm 공정 수율 60% → 80% 개선 실측",
      oneLiner: "3nm 공정 수율이 60%에서 80%로 개선됐습니다.",
      deepDive: "",
    },
    {}
  );
  assert.equal(transition.slides.slide05.hud.primaryStat, "80%");

  const communityLeak = buildContentBriefFromTrend(
    {
      ...richItem,
      title: "보안 이슈 분석",
      oneLiner: "HN 1,158점, HN 1,420표, Reddit 2.5K 업보트, Hacker News 980점 토론이 이어졌습니다.",
      deepDive: "",
      communityPulse: "레딧 3.2K 추천, HN 1,420표",
      importanceScore: 85,
    },
    {}
  );
  assert.equal(communityLeak.slides.slide05.hud.primaryStat, "85점");
  assert.equal(communityLeak.slides.slide01.leadIn.includes("Reddit 2.5K"), false);

  const paramScale = buildContentBriefFromTrend(
    {
      ...richItem,
      title: "1조 파라미터 오픈 모델 공개",
      oneLiner: "1조 파라미터 규모의 오픈 모델이 공개됐습니다.",
      deepDive: "",
    },
    {}
  );
  assert.equal(paramScale.slides.slide05.hud.primaryStat, "1조P");
  assert.equal(paramScale.slides.slide05.hud.primaryUnit, "모델 파라미터 규모");
});

test("adversarial fallback probes avoid colon leaks, polite-verb corruption, acronym-number entities, and raw URLs", () => {
  const m5 = buildContentBriefFromTrend(
    { ...richItem, title: "애플 M5: 차세대 프로세서", oneLiner: "애플이 차세대 M5 프로세서를 공개했습니다.", deepDive: "" },
    {}
  );
  assert.equal(m5.slides.slide01.powerHook.includes(":"), false);

  const h100 = buildContentBriefFromTrend(
    { ...richItem, title: "클라우드 H100: 시간당 최저가", oneLiner: "클라우드 H100 시간당 최저가가 갱신됐습니다.", deepDive: "" },
    {}
  );
  assert.equal(h100.slides.slide01.powerHook.includes("전환"), false);
  assert.ok(h100.slides.slide01.powerHook.includes("최저가"));

  const rust = buildContentBriefFromTrend(
    { ...richItem, title: "Rust 입문: 메모리 안전 길잡이", oneLiner: "Rust 메모리 안전 길잡이 문서가 공개됐습니다.", deepDive: "" },
    {}
  );
  assert.equal(rust.slides.slide01.powerHook.includes("전환"), false);
  assert.ok(rust.slides.slide01.powerHook.includes("길잡이"));

  const openai300 = buildContentBriefFromTrend(
    { ...richItem, title: "오픈AI 300억 달러 투자 유치", oneLiner: "오픈AI가 300억 달러 투자를 유치했습니다.", deepDive: "" },
    {}
  );
  assert.equal(openai300.slides.slide01.leadIn, "오픈AI");
  assert.equal(openai300.slides.slide05.hud.primaryStat, "300억달러");

  const rawUrl = buildContentBriefFromTrend(
    { ...richItem, title: "https://api.example.com:8080/v1:2 게이트웨이 장애 분석", oneLiner: "게이트웨이 장애가 분석됐습니다.", deepDive: "" },
    {}
  );
  assert.equal(rawUrl.slides.slide01.powerHook.includes("https://"), false);
  assert.ok(rawUrl.slides.slide01.powerHook.includes("게이트웨이"));
});
