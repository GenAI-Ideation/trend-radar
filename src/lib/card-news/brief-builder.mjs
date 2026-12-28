/**
 * Pure deterministic Trend Radar -> v4 6-Slide Card News & OSMU Brief Builder.
 * Zero Node.js fs/path dependencies and zero LLM calls so both Next.js Server/Client
 * code and Node 22 CLI automation scripts share one source of truth.
 */

export const DEFAULT_BASE_URL = "https://trend-radar-xi-taupe.vercel.app";
export const SLIDE_WORD_TARGET_MAX = 31;
export const SLIDE_WORD_HARD_LIMIT = 34;

export const AI_PROSE_PATTERN =
  /(?:합니다|됩니다|하십시오|해보세요|바랍니다|드리겠습니다|살펴보겠습니다)(?=[\s.,!?'"”’)\]]|$)/g;

export const MARKETING_EMOJI_PATTERN =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{FE0F}]/gu;

export const AFFILIATE_SHORT_URL_PATTERN =
  /https?:\/\/(?:www\.)?(?:bit\.ly|tinyurl\.com|han\.gl|vo\.la|me2\.do|coupa\.ng|link\.coupang\.com|amzn\.to|naver\.me|t\.ly|rebrand\.ly|shorturl\.at|goo\.gl|buly\.kr|url\.kr)\/[^\s)]+/gi;

const CATEGORY_META = {
  "ai-models": {
    ko: "AI 모델",
    en: "AI MODELS",
    heroArtVariant: "radar-mesh",
    icon: "spark",
    tags: ["AI모델", "인공지능"],
  },
  agents: {
    ko: "AI 에이전트",
    en: "AI AGENTS",
    heroArtVariant: "radar-mesh",
    icon: "layers",
    tags: ["AI에이전트", "자동화"],
  },
  "dev-tools": {
    ko: "개발 도구",
    en: "DEV TOOLS",
    heroArtVariant: "prism",
    icon: "code",
    tags: ["개발도구", "개발자생산성"],
  },
  "open-source": {
    ko: "오픈소스",
    en: "OPEN SOURCE",
    heroArtVariant: "prism",
    icon: "code",
    tags: ["오픈소스", "개발트렌드"],
  },
  infra: {
    ko: "인프라·보안",
    en: "INFRA & SEC",
    heroArtVariant: "layers",
    icon: "shield",
    tags: ["인프라", "기술보안"],
  },
  product: {
    ko: "프로덕트",
    en: "PRODUCT",
    heroArtVariant: "prism",
    icon: "grid",
    tags: ["프로덕트", "테크트렌드"],
  },
  industry: {
    ko: "테크 산업",
    en: "TECH INDUSTRY",
    heroArtVariant: "layers",
    icon: "chart",
    tags: ["테크산업", "AI트렌드"],
  },
};

const SIGNAL_META = {
  breaking: { ko: "속보", en: "BREAKING", buzzBonus: 8 },
  trending: { ko: "급상승", en: "TRENDING", buzzBonus: 6 },
  "deep-read": { ko: "심층분석", en: "DEEP READ", buzzBonus: 4 },
  notable: { ko: "주목", en: "NOTABLE", buzzBonus: 2 },
};

const PRACTICALITY_CUES = [
  "실무",
  "운영",
  "설정",
  "최적화",
  "비용",
  "성능",
  "워크플로",
  "도입",
  "패치",
  "검증",
  "오픈소스",
  "아키텍처",
  "대응",
  "대안",
  "프로덕션",
  "벤치마크",
  "기준",
  "체크",
  "차단",
  "격리",
  "에이전트",
  "API",
  "코드",
  "파이프라인",
  "배포",
  "저장소",
  "프록시",
  "캐시",
  "병목",
];

const COMPARISON_CUES = [
  "vs",
  "대비",
  "비교",
  "차이",
  "기존",
  "반면",
  "대신",
  "보다",
  "→",
  "전후",
  "논쟁",
  "비판",
  "한계",
  "우회",
  "격차",
  "간극",
  "추격",
  "반박",
];

const EXPERIMENT_CUES = [
  "실험",
  "벤치마크",
  "실측",
  "재계산",
  "검증",
  "테스트",
  "공개",
  "저장소",
  "github",
  "논문",
  "데이터",
  "로그",
  "측정",
  "증명",
  "표본",
  "점수",
  "수치",
];

const AI_PROSE_REWRITES = [
  [/할\s+수\s+있습니다/g, "가능"],
  [/할\s+수\s+없습니다/g, "불가"],
  [/해야\s+합니다/g, "필수"],
  [/해야\s+됩니다/g, "필수"],
  [/필요합니다/g, "필요"],
  [/가능합니다/g, "가능"],
  [/중요합니다/g, "핵심"],
  [/보여\s*줍니다/g, "입증"],
  [/보여줍니다/g, "입증"],
  [/제시합니다/g, "제시"],
  [/지적합니다/g, "지적"],
  [/설명합니다/g, "설명"],
  [/발생합니다/g, "발생"],
  [/달라집니다/g, "변화"],
  [/무너집니다/g, "붕괴"],
  [/높아집니다/g, "상승"],
  [/낮아집니다/g, "하락"],
  [/줄어듭니다/g, "감소"],
  [/늘어납니다/g, "증가"],
  [/차지합니다/g, "점유"],
  [/권합니다/g, "권고"],
  [/지원합니다/g, "지원"],
  [/제공합니다/g, "제공"],
  [/포함합니다/g, "포함"],
  [/사용합니다/g, "활용"],
  [/적용합니다/g, "적용"],
  [/확인합니다/g, "확인"],
  [/검증합니다/g, "검증"],
  [/기록합니다/g, "기록"],
  [/판단합니다/g, "판단"],
  [/시작합니다/g, "시작"],
  [/이어집니다/g, "연결"],
  [/비교합니다/g, "비교"],
  [/작동합니다/g, "작동"],
  [/동작합니다/g, "동작"],
  [/유지됩니다/g, "유지"],
  [/공개됩니다/g, "공개"],
  [/도입됩니다/g, "도입"],
  [/해결됩니다/g, "해결"],
  [/차단됩니다/g, "차단"],
  [/시작했습니다/g, "시작"],
  [/통과했습니다/g, "통과"],
  [/줄였습니다/g, "절감"],
  [/낮아졌습니다/g, "하락"],
  [/높아졌습니다/g, "상승"],
  [/발표했습니다/g, "발표"],
  [/공개했습니다/g, "공개"],
  [/낮췄습니다/g, "절감"],
  [/기록했습니다/g, "기록"],
  [/쏟아졌습니다/g, "집중"],
  [/올라왔습니다/g, "등장"],
  [/드러났습니다/g, "확인"],
  [/논의됐습니다/g, "논의"],
  [/제기됐습니다/g, "제기"],
  [/평가됐습니다/g, "평가"],
  [/했습니다/g, "완료"],
  [/됐습니다/g, "전환"],
  [/있습니다/g, "존재"],
  [/없습니다/g, "부재"],
  [/합니다/g, "실행"],
  [/됩니다/g, "전환"],
  [/하십시오/g, "실행"],
  [/해보세요/g, "적용"],
  [/바랍니다/g, "권장"],
  [/드리겠습니다/g, "정리"],
  [/살펴보겠습니다/g, "분석"],
];

const TRAILING_DANGLING_REGEX =
  /(?:은|는|이|가|을|를|의|에|에서|으로|로|와|과|도|만|까지|부터|고|며|지만|는데|해서|하여|하며|하는|되는|된|한|인|및|등의|사이의|위한|대한|통한|시|준|주요|\d+개|\d+종|\d+가지)$/;

export function getKstDateString(date = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date);
}

export function slugifyId(value, fallback = "trend-radar-brief") {
  const normalized = String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
  if (normalized.length >= 2) {
    return normalized.slice(0, 80).replace(/-+$/g, "") || fallback;
  }
  return fallback;
}

export function countWords(text) {
  const cleaned = String(text || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[//|·•→←]+/g, " ")
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function stripInlineBackticks(text) {
  return String(text || "")
    .replace(/`+([^`]+)`+/g, "$1")
    .replace(/`/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function stripMarkdown(text) {
  return String(text || "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`+([^`]+)`+/g, "$1")
    .replace(/`/g, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function stripShortAffiliateUrls(text) {
  return String(text || "")
    .replace(AFFILIATE_SHORT_URL_PATTERN, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function stripMarketingEmojis(text) {
  return String(text || "")
    .replace(MARKETING_EMOJI_PATTERN, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function cleanUnbalancedDelimiters(text) {
  let out = String(text || "");
  // Remove any parenthetical with unmatched ( or )
  const openParens = (out.match(/\(/g) || []).length;
  const closeParens = (out.match(/\)/g) || []).length;
  if (openParens !== closeParens) {
    out = out.replace(/\([^)]*$/g, "").replace(/^[^(]*\)/g, "").replace(/[()]/g, "");
  }
  const singleQuotes = (out.match(/'/g) || []).length;
  if (singleQuotes % 2 !== 0) {
    out = out.replace(/'/g, "");
  }
  const doubleQuotes = (out.match(/"/g) || []).length;
  if (doubleQuotes % 2 !== 0) {
    out = out.replace(/"/g, "");
  }
  return out.replace(/\s{2,}/g, " ").trim();
}

/**
 * Removes AI-like polite prose endings, marketing emojis, and short affiliate URLs
 * so v4 cards and SNS captions pass `monetize content qa --strict` with 0 warnings.
 */
export function sanitizeDirectKorean(text) {
  let out = stripShortAffiliateUrls(stripMarketingEmojis(stripMarkdown(text)));
  for (const [pattern, replacement] of AI_PROSE_REWRITES) {
    out = out.replace(pattern, replacement);
  }
  out = out.replace(AI_PROSE_PATTERN, "");
  return cleanUnbalancedDelimiters(out)
    .replace(/\s+([.,!?])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .replace(/[.,;:\s]+$/g, "")
    .trim();
}

export function sanitizeBlogText(text) {
  return stripShortAffiliateUrls(stripMarketingEmojis(stripMarkdown(text)))
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Returns a complete, natural Korean sentence without mid-sentence truncation
 * and without QA-flagged AI prose endings or emojis (used for SNS captions).
 */
export function sanitizeDirectSentence(text, fallback = "핵심 시그널 요약") {
  const sentences = splitSentences(text);
  const first = sentences[0] || String(text || "");
  const cleaned = sanitizeDirectKorean(first);
  if (!cleaned) return fallback;
  return /[.!?]$/.test(cleaned) ? cleaned : `${cleaned}.`;
}

/**
 * Compacts a Korean phrase cleanly for card news slots without dangling particles,
 * unclosed parentheses, or stray quotes.
 */
export function compactPhrase(
  text,
  { maxChars = 22, maxWords = 6, fallback = "핵심 시그널", keepColon = false } = {}
) {
  const cleaned = sanitizeDirectKorean(text)
    .replace(/\([^)]*\)/g, " ")
    .replace(/['"]/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (!cleaned) return fallback;

  // Prefer the first natural clause if full string is much longer than maxChars
  // Never split inside decimal or thousands-separated numbers (2.38W, 1,700만, 37.3 tok/s)
  const splitRegex = keepColon
    ? /[—–…]|,(?!\d)|\.(?!\d)/
    : /[:：—–…]|,(?!\d)|\.(?!\d)/;
  const primaryClause =
    cleaned.length > maxChars
      ? cleaned.split(splitRegex)[0]?.trim() || cleaned
      : cleaned;

  const words = primaryClause.split(/\s+/).filter(Boolean);
  const picked = [];
  for (const word of words) {
    const candidate = picked.length === 0 ? word : `${picked.join(" ")} ${word}`;
    if (picked.length >= maxWords) break;
    if (candidate.length > maxChars) {
      if (picked.length === 0) {
        picked.push(word.slice(0, maxChars));
      }
      break;
    }
    picked.push(word);
  }

  // Strip trailing particles/connectors when we truncated the original clause
  const wasTruncated = picked.length < words.length;
  if (wasTruncated) {
    while (picked.length > 1 && TRAILING_DANGLING_REGEX.test(picked[picked.length - 1])) {
      picked.pop();
    }
  }

  const result = cleanUnbalancedDelimiters(picked.join(" "))
    .replace(/^[\s,:;·—–-]+|[,:;·—–-]+$/g, "")
    .trim();
  return result || fallback;
}

export function splitSentences(text) {
  const clean = stripMarkdown(text);
  if (!clean) return [];
  return clean
    .split(/(?<=[.!?])\s+|(?<=다\.)\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6);
}

/**
 * Parses deepDive markdown into structured headings, paragraphs, and bullet points.
 */
export function parseDeepDive(deepDive) {
  const raw = String(deepDive || "");
  const lines = raw.split(/\r?\n/);
  const sections = [];
  const bullets = [];
  let current = { heading: "핵심 배경", paragraphs: [], bullets: [] };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const headingMatch = line.match(/^#{2,3}\s+(.+)$/);
    if (headingMatch) {
      if (current.paragraphs.length > 0 || current.bullets.length > 0) {
        sections.push(current);
      }
      current = {
        heading: stripMarkdown(headingMatch[1]),
        paragraphs: [],
        bullets: [],
      };
      continue;
    }

    const bulletMatch = line.match(/^(?:[-*+]|\d+\.)\s+(.+)$/);
    if (bulletMatch) {
      const content = bulletMatch[1].trim();
      const leadMatch = content.match(/^\*\*([^*]+)\*\*\s*[:：—–-]?\s*(.*)$/);
      const item = leadMatch
        ? {
            lead: stripMarkdown(leadMatch[1]).replace(/[:：]+$/, "").trim(),
            detail: stripMarkdown(leadMatch[2]),
            raw: stripMarkdown(content),
          }
        : {
            lead: "",
            detail: stripMarkdown(content),
            raw: stripMarkdown(content),
          };
      current.bullets.push(item);
      bullets.push(item);
      continue;
    }

    current.paragraphs.push(stripMarkdown(line));
  }

  if (current.paragraphs.length > 0 || current.bullets.length > 0) {
    sections.push(current);
  }

  return { sections, bullets };
}

/**
 * Extracts quantitative metrics (%, $, EUR, Korean units, multipliers, GB/TB, points)
 * without ASCII `\b` pitfalls after Korean characters, and captures clean sentence context.
 */
export function extractMetrics(text, options = {}) {
  const { excludeCommunityScores = false } = options;
  let clean = stripMarkdown(text);
  if (excludeCommunityScores) {
    clean = clean
      .replace(/\((?:HN|GN|Reddit|arXiv|ePrint)[^)]*\)/gi, " ")
      .replace(/\b(?:HN|GN)\s*\d+\s*점(?:[·,\s]*\d+\s*댓글)?/gi, " ")
      .replace(/댓글\s*\d+\s*개?/g, " ")
      .replace(/\b(?:arXiv|ePrint)\s*:?\s*[\d./-]+/gi, " ")
      .replace(/\bOS\/2\b/gi, "OS2")
      .replace(/\s{2,}/g, " ")
      .trim();
  }
  const sentences = splitSentences(clean);
  const regex =
    /(?:\$\d+(?:[.,]\d+)?(?:\s*[KMBkmb])?|\d+(?:[.,]\d+)?(?:\s*[~–-]\s*\d+(?:[.,]\d+)?)?\s*(?:tok\/s|%|배|분의\s*\d+|달러|유로|원|만\s*유로|만\s*달러|만\s*건|만|억|점|초|분|시간|개월|좌|표|TiB|GiB|MiB|KiB|TB|GB|MB|KB|ms|W|RPS|FPS|GHz|MHz)(?=$|[\s.,!?)·/'"”’\-~])|\d+(?:[.,]\d+)?[MBK](?=$|[\s.,!?)·/'"”’\-~])|\b[1-9]\/(?:[2-9]|1[0-2])\b)/g;

  const seen = new Set();
  const matches = [];
  let match;
  while ((match = regex.exec(clean)) !== null) {
    const rawToken = match[0].trim();
    const token = /tok\/s/i.test(rawToken)
      ? rawToken.replace(/\s*tok\/s/i, " tok/s").replace(/\s{2,}/g, " ")
      : rawToken.replace(/\s+/g, "");
    if (/^20\d{2}/.test(token)) continue;
    if (seen.has(token)) continue;
    seen.add(token);

    const normalizedToken = token.replace(/\s+/g, "");
    const matchingSentence =
      sentences.find((s) => s.replace(/\s+/g, "").includes(normalizedToken)) || clean;
    matches.push({
      token,
      context: matchingSentence.trim(),
    });
  }
  return matches;
}

/**
 * Deterministic scoring for selecting the single best daily content issue.
 * Breakdown (0..100):
 *  - practicality (0..35)
 *  - buzz (0..35)
 *  - evidenceDensity (0..30)
 */
export function scoreTrendItem(item) {
  const title = String(item.title || "");
  const oneLiner = String(item.oneLiner || "");
  const whyItMatters = String(item.whyItMatters || "");
  const deepDive = String(item.deepDive || "");
  const communityPulse = String(item.communityPulse || "");
  const fullText = `${title} ${oneLiner} ${whyItMatters} ${deepDive} ${communityPulse}`;
  const fullLower = fullText.toLowerCase();

  // 1. Practicality (0..35)
  const catBaseMap = {
    "dev-tools": 12,
    agents: 12,
    infra: 12,
    "ai-models": 10,
    "open-source": 11,
    product: 8,
    industry: 7,
  };
  let practicality = catBaseMap[item.category] ?? 8;
  const practicalHits = PRACTICALITY_CUES.filter((cue) =>
    fullLower.includes(cue.toLowerCase())
  ).length;
  practicality += Math.min(14, practicalHits * 2);
  if (whyItMatters.trim().length >= 40) practicality += 5;
  if (Array.isArray(item.tags) && item.tags.length >= 3) practicality += 4;
  practicality = Math.min(35, practicality);

  // 2. Buzz (0..35)
  const importance = Math.max(0, Math.min(100, Number(item.importanceScore) || 0));
  let buzz = Math.round((importance / 100) * 15);
  buzz += SIGNAL_META[item.signalStrength]?.buzzBonus ?? 2;
  const crossCount = Math.max(1, Number(item.crossSourceCount) || 1);
  buzz += crossCount >= 3 ? 6 : crossCount === 2 ? 4 : 1;

  const sources = Array.isArray(item.sources) ? item.sources : [];
  const totalPoints = sources.reduce((sum, s) => sum + (Number(s?.points) || 0), 0);
  const totalComments = sources.reduce((sum, s) => sum + (Number(s?.comments) || 0), 0);
  const engagement = totalPoints + totalComments * 1.5;
  if (engagement >= 300) buzz += 6;
  else if (engagement >= 120) buzz += 5;
  else if (engagement >= 40) buzz += 3;
  else if (communityPulse.trim().length >= 30) buzz += 2;
  buzz = Math.min(35, buzz);

  // 3. Evidence Density (0..30)
  const metrics = extractMetrics(`${title} ${oneLiner} ${deepDive} ${communityPulse}`);
  const comparisonHits = COMPARISON_CUES.filter((cue) =>
    fullLower.includes(cue.toLowerCase())
  ).length;
  const experimentHits = EXPERIMENT_CUES.filter((cue) =>
    fullLower.includes(cue.toLowerCase())
  ).length;
  const parsed = parseDeepDive(deepDive);

  let evidenceDensity = Math.min(12, metrics.length * 2);
  evidenceDensity += Math.min(8, comparisonHits * 2);
  evidenceDensity += Math.min(6, experimentHits * 1.5);
  if (parsed.sections.length >= 2 && deepDive.length >= 550) evidenceDensity += 2;
  if (parsed.bullets.length >= 2) evidenceDensity += 2;
  evidenceDensity = Math.min(30, Math.round(evidenceDensity));

  const totalScore = practicality + buzz + evidenceDensity;
  return {
    totalScore,
    practicality,
    buzz,
    evidenceDensity,
    metricsCount: metrics.length,
    totalPoints,
    totalComments,
  };
}

export function selectTopTrendItem(items, options = {}) {
  const { slug, historySlugs = new Set(), force = false } = options;
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("선정할 트렌드 이슈 목록이 비어 있습니다.");
  }

  if (slug) {
    const found = items.find((item) => item.slug === slug);
    if (!found) {
      throw new Error(`지정한 슬러그("${slug}")를 이슈 목록에서 찾을 수 없습니다.`);
    }
    if (historySlugs.has(found.slug) && !force) {
      throw new Error(
        `이슈 "${found.slug}"는 이미 제작 히스토리에 기록되어 있습니다. 다시 만들려면 --force 옵션을 추가하세요.`
      );
    }
    return {
      selected: found,
      score: scoreTrendItem(found),
      ranked: [{ item: found, score: scoreTrendItem(found) }],
      skippedCount: 0,
    };
  }

  const eligible = force
    ? items
    : items.filter((item) => !historySlugs.has(item.slug));

  const skippedCount = items.length - eligible.length;
  if (eligible.length === 0) {
    throw new Error(
      `후보 ${items.length}건이 모두 이미 제작 히스토리에 기록되어 있습니다. 재생성하려면 --force 또는 --slug <slug> --force 옵션을 사용하세요.`
    );
  }

  const ranked = eligible
    .map((item) => ({ item, score: scoreTrendItem(item) }))
    .sort((a, b) => {
      if (b.score.totalScore !== a.score.totalScore) {
        return b.score.totalScore - a.score.totalScore;
      }
      const impDiff = (Number(b.item.importanceScore) || 0) - (Number(a.item.importanceScore) || 0);
      if (impDiff !== 0) return impDiff;
      const crossDiff =
        (Number(b.item.crossSourceCount) || 1) - (Number(a.item.crossSourceCount) || 1);
      if (crossDiff !== 0) return crossDiff;
      const pubA = Date.parse(a.item.publishedAt || a.item.createdAt || "") || 0;
      const pubB = Date.parse(b.item.publishedAt || b.item.createdAt || "") || 0;
      if (pubB !== pubA) return pubB - pubA;
      return String(a.item.slug || "").localeCompare(String(b.item.slug || ""));
    });

  return {
    selected: ranked[0].item,
    score: ranked[0].score,
    ranked,
    skippedCount,
  };
}

function decodeXmlEntities(text) {
  return String(text || "")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'");
}

export function parseRssItemsFallback(xml, baseUrl = DEFAULT_BASE_URL) {
  const items = [];
  const itemMatches = String(xml || "").matchAll(/<item>([\s\S]*?)<\/item>/g);
  for (const match of itemMatches) {
    const block = match[1];
    const getTag = (tag) => {
      const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`));
      return m ? decodeXmlEntities(m[1].trim()) : "";
    };
    const title = getTag("title");
    const link = getTag("link");
    const description = getTag("description");
    const pubDate = getTag("pubDate");
    const slugMatch = link.match(/\/trends\/([^/?#]+)/);
    const slug = slugMatch ? slugMatch[1] : slugifyId(title);
    const [oneLinerRaw = title, rest = ""] = description.split(/\n\n왜 주목해야 하나:\s*/);
    const [whyRaw = "", urlRaw = ""] = rest.split(/\n원문:\s*/);
    items.push({
      slug,
      title,
      originalTitle: null,
      oneLiner: oneLinerRaw.trim(),
      whyItMatters: whyRaw.trim() || oneLinerRaw.trim(),
      deepDive: description.trim(),
      communityPulse: null,
      category: "ai-models",
      tags: ["trend-radar", "tech-briefing"],
      importanceScore: 80,
      signalStrength: "trending",
      crossSourceCount: 1,
      primarySource: "hackernews",
      primaryUrl: urlRaw.trim() || `${baseUrl}/trends/${slug}`,
      sources: [],
      publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
      editionDate: pubDate ? getKstDateString(new Date(pubDate)) : getKstDateString(),
    });
  }
  return items;
}

export async function fetchTrendItemsFromPublicApi({
  baseUrl = DEFAULT_BASE_URL,
  limit = 24,
  slug,
  fetchImpl = globalThis.fetch,
} = {}) {
  const cleanBase = String(baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const endpoints = [`${cleanBase}/api/trends?sort=recent&limit=${limit}`];
  if (slug) {
    endpoints.push(`${cleanBase}/api/trends?q=${encodeURIComponent(slug)}&limit=24`);
    endpoints.push(`${cleanBase}/api/trends?sort=importance&limit=50`);
  }

  const collected = [];
  const seen = new Set();

  for (const url of endpoints) {
    try {
      const response = await fetchImpl(url, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) continue;
      const json = await response.json();
      const rows = Array.isArray(json?.items) ? json.items : [];
      for (const row of rows) {
        if (row?.slug && !seen.has(row.slug)) {
          seen.add(row.slug);
          collected.push(row);
        }
      }
      if (!slug && collected.length > 0) break;
      if (slug && seen.has(slug)) break;
    } catch {
      // Fall through to secondary endpoint or RSS fallback
    }
  }

  if (collected.length > 0) {
    return { items: collected, source: `${cleanBase}/api/trends?sort=recent&limit=${limit}` };
  }

  const rssUrl = `${cleanBase}/rss.xml`;
  const rssResponse = await fetchImpl(rssUrl, {
    headers: { Accept: "application/rss+xml, application/xml, text/xml" },
  });
  if (!rssResponse.ok) {
    throw new Error(
      `공개 API(${cleanBase}/api/trends)와 RSS(${rssUrl})에서 트렌드 목록을 불러오지 못했습니다 (HTTP ${rssResponse.status}).`
    );
  }
  const xml = await rssResponse.text();
  const parsed = parseRssItemsFallback(xml, cleanBase);
  return { items: parsed, source: rssUrl };
}

const GENERIC_ACRONYM_SKIP = new Set([
  "AI",
  "ML",
  "HN",
  "GN",
  "UI",
  "UX",
  "OS",
  "UA",
  "RAM",
  "ROM",
  "GPU",
  "CPU",
  "API",
  "CLI",
  "SDK",
  "URL",
  "SSD",
  "HDD",
  "EUV",
  "HBM",
  "JIT",
  "PoW",
  "FSM",
  "ACE",
  "W4A8",
  "SIMD",
  "WASM",
  "JSON",
  "GPL",
  "CD",
  "NES",
  "Show",
  "Show GN",
  "Show HN",
  "Ask HN",
  "Launch HN",
  "Apache",
  "Apache 2.0",
  "GeekNews",
  "Hacker",
  "Hacker News",
  "Reddit",
  "GitHub",
  "Common",
  "Common Voice",
  "Show",
]);

function trimModelBrandToken(token) {
  let out = stripInlineBackticks(token)
    .replace(/['"“”‘’]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  // Shorten verbose checkpoint/preview suffixes for bold cover display
  if (out.length > 13) {
    out = out
      .replace(/-(?:Flash|Preview|Instruct|Chat|Base|Alpha|Beta|Release)(?:-[A-Za-z0-9.]+)?$/i, "")
      .replace(/-\d{4}$/, "")
      .replace(/\s+Bros\.?$/i, "")
      .trim();
  }
  return out;
}

function extractSubjectName(title) {
  const raw = String(title || "");
  const strippedNoise = raw
    .replace(/^(?:Show|Ask|Launch)\s+(?:GN|HN)\s*/i, "")
    .replace(/\((?:HN|GN|arXiv|ePrint|\d{4})[^)]*\)/gi, " ")
    .replace(/\s{2,}/g, " ")
    .trim();

  const colonPrefixRaw = strippedNoise.split(/[:：—–…]/)[0] || strippedNoise;
  const clean = sanitizeDirectKorean(strippedNoise);
  const colonPrefix = (clean.split(/[:：—–…]/)[0] || clean).replace(/['"]/g, "").trim();

  // 1. Named product/model/tool inside backticks or ASCII single quotes in the title prefix
  const quotedOrTicked = [];
  for (const m of colonPrefixRaw.matchAll(/`([^`]{2,32})`|['‘’]([^'‘’]{2,26})['‘’]/g)) {
    const candidate = (m[1] || m[2] || "").trim();
    if (!candidate) continue;
    if (candidate.includes("·") || candidate.includes(",")) continue;
    // Prefer ASCII brand/tool names in quotes; skip Korean descriptive phrases like 'JIT 재컴파일 끊김'
    if (/[가-힣]/.test(candidate)) continue;
    const trimmed = trimModelBrandToken(candidate);
    if (trimmed.length >= 2 && trimmed.length <= 14 && !GENERIC_ACRONYM_SKIP.has(trimmed)) {
      quotedOrTicked.push(trimmed);
    }
  }
  if (quotedOrTicked.length > 0) {
    // If multiple backticked/quoted tokens exist (e.g. `nixpkgs` ... 'nami'), prefer the named app/tool over package repo
    const preferred =
      quotedOrTicked.find((t) => !/^(?:nixpkgs|read|write|edit|dcbf)$/i.test(t)) ||
      quotedOrTicked[0];
    // Combine AWS + Doppio, etc.
    if (/^AWS\b/.test(colonPrefix) && preferred !== "AWS") {
      const combined = `AWS ${preferred}`;
      if (combined.length <= 14) return combined;
    }
    return preferred;
  }

  // 2. Explicit recognizable brand/project compound patterns
  const specialPatterns = [
    /\b(M\d+\s+(?:Max|Pro|Ultra))\b/i,
    /\b(GPT-[\d.]+(?:\s+[A-Z][a-z]+)?)\b/,
    /\b(DeepSeek-[A-Za-z0-9.]+)\b/i,
    /\b(Claude(?:\s+[A-Za-z0-9.]+)?)\b/,
    /\b(Gemini(?:\s+[A-Za-z0-9.]+)?)\b/,
    /\b(Google\s+DeepMind)\b/,
    /\b(Dolphin\s+\d+)\b/,
    /\b(SHA-\d+)\b/,
    /\b(Epoch\s+AI)\b/,
    /\b(CosyAI)\b/,
    /\b(OpenAI)\b/,
    /\b(Nvidia)\b/,
    /\b(Windows\s+[\d.]+)\b/,
    /\b(Bash)\b/,
    /\b(Rust)\b/,
  ];
  for (const pat of specialPatterns) {
    const m = colonPrefix.match(pat);
    if (m) {
      let picked = m[1].trim();
      if (picked === "Google DeepMind") picked = "DeepMind";
      if (picked === "Bash" && /에이전트/.test(colonPrefix)) picked = "Bash 에이전트";
      if (picked === "M4 Max" && /Linux/i.test(colonPrefix)) picked = "M4 Max Linux";
      return picked;
    }
  }

  // 3. General English brand/project token in prefix (skipping generic acronyms & scores)
  for (const m of colonPrefix.matchAll(
    /\b([A-Z][A-Za-z0-9.+-]*(?:\s+[A-Z0-9][A-Za-z0-9.+-]*){0,1})\b/g
  )) {
    const candidate = trimModelBrandToken(m[1]);
    if (
      candidate.length >= 3 &&
      candidate.length <= 13 &&
      !GENERIC_ACRONYM_SKIP.has(candidate) &&
      !/^(?:HN|GN)\s*\d+$/i.test(candidate) &&
      !/^\d+(?:[.,]\d+)?(?:GB|MB|KB|TB|MiB|W|M|K|B)$/i.test(candidate)
    ) {
      return candidate;
    }
  }

  // 4. Clean Korean topical subject (avoid leading vocatives or dangling modifiers)
  if (/대장암/.test(clean)) return "대장암 AI";
  if (/인간\s*엔지니어/.test(clean)) return "인간 엔지니어";
  if (/생물학/.test(clean) && /교훈/.test(clean)) return "생물학 교훈";
  if (/프론티어\s*AI/.test(clean)) return "프론티어 AI";

  const cleanedKoPrefix = colonPrefix
    .replace(/^[^가-힣A-Za-z0-9]+/, "")
    .replace(/(?:관리자들이여|개발자들이여)[,\s]*/g, "")
    .replace(/^(?:왜\s+여전히|단일|최신|새로운)\s+/g, "")
    .replace(/\b\d+(?:[.,]\d+)?(?:달러|유로|원|%|배|GB|MB|KB|만|억)\b\s*(?:미만|이상|이하)?\s*/g, "")
    .trim();

  const subjectCandidate = compactPhrase(cleanedKoPrefix, {
    maxChars: 10,
    maxWords: 2,
    fallback: "핵심 이슈",
  }).replace(/(?:의|쓰라린|화려한|여전히)$/, "").trim();

  return subjectCandidate.length >= 2 ? subjectCandidate : "핵심 이슈";
}

function rankMetricImpact(token) {
  if (/tok\/s/i.test(token)) return 6;
  if (/배$/.test(token)) return 5;
  if (/%/.test(token)) return 5;
  if (/유로|달러|\$|원/.test(token)) return 5;
  if (/W$|ms$|RPS|FPS/i.test(token)) return 4;
  if (/만|억/.test(token)) return 4;
  if (/\/|분의/.test(token)) return 3;
  if (/GB|TB|MB|KB|MiB|GiB/.test(token)) return 3;
  if (/시간|분|초/.test(token)) return 2;
  return 1;
}

function pickBestShortMetric(titleMetrics, allMetrics) {
  const filterValid = (list) =>
    list.filter(
      (m) =>
        m.token.length <= 10 &&
        !/^1(?:좌|표|인|회)$/.test(m.token) &&
        !/^\d+점$/.test(m.token)
    );
  const titlePool = filterValid(titleMetrics).sort(
    (a, b) => rankMetricImpact(b.token) - rankMetricImpact(a.token)
  );
  if (titlePool[0]) return titlePool[0];
  const allPool = filterValid(allMetrics).sort(
    (a, b) => rankMetricImpact(b.token) - rankMetricImpact(a.token)
  );
  return allPool[0] || null;
}

function buildMetricHeadlineLine(metric, cleanTitle, cleanContext, subject) {
  const metricPos = cleanContext.indexOf(metric);
  const localWindow =
    metricPos >= 0
      ? cleanContext.slice(Math.max(0, metricPos - 18), metricPos + metric.length + 18)
      : cleanContext;

  if (/tok\/s/i.test(metric)) {
    return `${metric} 달성`.length <= 13 ? `${metric} 달성` : metric;
  }
  if (/특이도/.test(cleanTitle)) {
    const specMatch = cleanTitle.match(/특이도\s*(\d+(?:[.,]\d+)?%)/);
    if (specMatch) {
      return `특이도 ${specMatch[1]} 논란`;
    }
    return `특이도 ${metric}`;
  }
  if (/배터리/.test(cleanTitle) && /배/.test(metric)) {
    return `배터리 ${metric} 연장`;
  }
  if (/수학|증명/.test(cleanTitle) && /배/.test(metric)) {
    return `수학 증명 ${metric}`;
  }
  if (/통과/.test(localWindow)) {
    return `${metric} 통과`;
  }
  if (/줄인|절감|감소|축소|낮춘|하락/.test(localWindow)) {
    return `${metric} 절감`;
  }
  if (/도약/.test(localWindow)) {
    return `${metric} 도약`;
  }
  if (/연장|가속|향상|개선/.test(localWindow)) {
    return /배/.test(metric) ? `성능 ${metric} 향상` : `${metric} 개선`;
  }
  if (/점유|비중/.test(localWindow)) {
    return /EUV/.test(cleanTitle) ? `EUV ${metric} 점유` : `점유 ${metric}`;
  }
  if (/패키지/.test(cleanTitle) && /만/.test(metric)) {
    return `${metric} 패키지 통합`;
  }
  if (/RAM|메모리/.test(cleanTitle) && /(?:KB|MB|GB|MiB)/.test(metric) && /탑재|주입|구동/.test(cleanTitle)) {
    return `${metric} RAM 탑재`;
  }
  if (/음성인식|받아쓰기|Common Voice/.test(cleanTitle) && /%/.test(metric)) {
    return `온디바이스 ${metric}`;
  }
  if (/학습/.test(cleanTitle) && /달러|유로|\$|원/.test(metric)) {
    return `${metric} 학습`;
  }
  if (/GPU|서버|호스팅|협동조합/.test(cleanTitle) && /달러|유로|\$|원/.test(metric)) {
    return `${metric} GPU 공유`;
  }
  if (/비용|예산|달러|유로|\$/.test(localWindow) || /달러|유로|\$|원/.test(metric)) {
    return `비용 ${metric}`;
  }
  if (/탐지/.test(localWindow)) {
    return `${metric} 탐지 검증`;
  }
  if (/달성|성공/.test(localWindow)) {
    return `${metric} 달성`;
  }
  if (/W$/i.test(metric)) {
    return `유휴 ${metric} 달성`;
  }
  if (/ms$/i.test(metric)) {
    return `지연 ${metric} 단축`;
  }
  if (/%/.test(metric)) {
    return `${metric} 실측 검증`;
  }
  if (/배/.test(metric)) {
    return `${metric} 효율 도약`;
  }
  if (/GB|TB|MB|KB|MiB/.test(metric)) {
    return `${metric} 로컬 구동`;
  }
  if (subject && metric && !subject.includes(metric)) {
    return `${metric} 핵심 지표`;
  }
  return "핵심 수치 검증";
}

function buildEditorialTopicLine(cleanTitle, parts, line1) {
  if (/소스\s*코드.*유출|아카이브\s*유출/.test(cleanTitle)) return "소스 코드 유출";
  if (/대화\s*복원|탭.*복원/.test(cleanTitle)) return "대화·탭 자동 복원";
  if (/JIT/.test(cleanTitle) && /끊김|병목|돌파/.test(cleanTitle)) return "JIT 끊김 돌파";
  if (/실효성\s*논쟁/.test(cleanTitle)) return /차단/.test(cleanTitle) ? "차단 실효성 논쟁" : "실효성 정면 논쟁";
  if (/가드레일/.test(cleanTitle)) return /암호/.test(cleanTitle) ? "암호 가드레일 도입" : "전용 가드레일 도입";
  if (/GPU.*파싱|JSON\s*파싱/.test(cleanTitle)) return "GPU 병렬 파싱";
  if (/충돌\s*공격/.test(cleanTitle)) return "충돌 공격 첫 성공";
  if (/어셈블리|바이너리/.test(cleanTitle)) return "어셈블리 자동 검증";
  if (/일탈|목표\s*이탈/.test(cleanTitle)) return "목표 이탈 공방";
  if (/컴퓨트만으로|습식\s*실험실/.test(cleanTitle)) return "컴퓨트 한계 논쟁";
  if (/규제\s*해자|사다리/.test(cleanTitle)) return "규제 해자 논쟁";
  if (/인간\s*엔지니어|유지되는\s*제품/.test(cleanTitle)) return "장기 운영 필수론";
  if (/Python.*없이.*Rust|Rust·GPUI/.test(cleanTitle)) return "Rust 네이티브 구동";
  if (/패키지\s*관리자|Nix\s*대체/.test(cleanTitle)) return "Nix 대체 논쟁";
  if (/유출/.test(cleanTitle)) return "내부 코드 유출";
  if (/논쟁|공방/.test(cleanTitle)) return "실무 효용 논쟁";
  if (/돌파|개선/.test(cleanTitle)) return "성능 병목 돌파";

  const tailCandidate = parts[1] || cleanTitle.replace(line1, "").trim();
  const compactTail = compactPhrase(tailCandidate, {
    maxChars: 11,
    maxWords: 3,
    fallback: "핵심 구조 변화",
  });
  return compactTail === line1 ? "구조 변화 분석" : compactTail;
}

function extractHeadlineHook(item, titleOnlyMetrics, oneLinerMetrics, allMetrics) {
  const rawTitle = String(item.title || "");
  const cleanTitle = sanitizeDirectKorean(
    rawTitle
      .replace(/^(?:Show|Ask|Launch)\s+(?:GN|HN)\s*/i, "")
      .replace(/\((?:HN|GN|arXiv|ePrint)[^)]*\)/gi, " ")
  );
  const cleanContext = sanitizeDirectKorean(
    `${cleanTitle} ${String(item.oneLiner || "")}`
  );
  const parts = cleanTitle
    .split(/[:：—–…]/)
    .map((p) => p.trim())
    .filter(Boolean);

  const subject = extractSubjectName(rawTitle);
  const titleMetricObj = pickBestShortMetric(titleOnlyMetrics, []);
  const oneLinerMetricObj = pickBestShortMetric(oneLinerMetrics, []);
  const anyMetricObj = pickBestShortMetric(titleOnlyMetrics, [...oneLinerMetrics, ...allMetrics]);

  const line1 = compactPhrase(subject, { maxChars: 14, maxWords: 2, fallback: "오늘의 핵심" });
  let line2 = "";
  let accentHighlight = "";

  // Prefer title-anchored quantitative hooks; if title has no technical metric,
  // derive a crisp issue-specific Korean editorial headline instead of forcing random deepDive numbers.
  if (titleMetricObj) {
    line2 = buildMetricHeadlineLine(titleMetricObj.token, cleanTitle, cleanContext, subject);
    if (line2.includes("특이도")) {
      const m = line2.match(/\d+(?:[.,]\d+)?%/);
      accentHighlight = m ? m[0] : titleMetricObj.token;
    } else {
      accentHighlight = titleMetricObj.token;
    }
  } else {
    line2 = buildEditorialTopicLine(cleanTitle, parts, line1);
    accentHighlight = line2;
  }

  // Prevent line1/line2 duplication
  if (line2 === line1 || line2.replace(/\s+/g, "") === line1.replace(/\s+/g, "")) {
    line2 = buildEditorialTopicLine(cleanTitle, parts, line1);
    accentHighlight = line2;
  }

  // Ensure line2 never spills excessively on 4:5 cover typography
  if (line2.length > 14) {
    line2 = compactPhrase(line2, { maxChars: 12, maxWords: 3, fallback: line2.slice(0, 12) });
  }

  const powerHook = `${line1}\n${line2}`;

  const leadSource =
    parts.length >= 2 && parts[1].length >= 6
      ? parts[1].replace(/['"]/g, "").trim()
      : sanitizeDirectKorean(item.oneLiner || cleanTitle);
  let leadIn = compactPhrase(leadSource, {
    maxChars: 24,
    maxWords: 4,
    fallback: "오늘 주목할 기술 시그널",
  });
  if (leadIn.length < 6) {
    leadIn = compactPhrase(sanitizeDirectKorean(item.oneLiner || cleanTitle), {
      maxChars: 24,
      maxWords: 4,
      fallback: "오늘 주목할 기술 시그널",
    });
  }

  const heroMetric = titleMetricObj?.token || oneLinerMetricObj?.token || anyMetricObj?.token || null;

  return {
    leadIn,
    powerHook,
    accentHighlight,
    subject,
    heroMetric,
    headlineMetric: titleMetricObj?.token || oneLinerMetricObj?.token || null,
  };
}

function choosePrimaryStat(item, titleOnlyMetrics, oneLinerMetrics, allMetrics, score, subject) {
  // Prefer headline or one-liner metrics so Stat Spotlight never magnifies incidental deepDive numbers like "1%"
  const candidate =
    pickBestShortMetric(titleOnlyMetrics, oneLinerMetrics) ||
    pickBestShortMetric(
      [],
      allMetrics.filter((m) => !/^[0-3](?:\.\d+)?%$/.test(m.token))
    );
  const safeSubject = subject && !/^[:：]/.test(subject) ? subject : "핵심 시그널";

  if (candidate && candidate.token.length <= 10) {
    const unitLabel =
      /tok\/s/i.test(candidate.token)
        ? `${safeSubject} 추론 속도`
        : /유로|달러|\$|원/.test(candidate.token)
          ? `${safeSubject} 핵심 비용`
          : /%/.test(candidate.token)
            ? `${safeSubject} 실측 수치`
            : /GB|TB|MB|KB|MiB/.test(candidate.token)
              ? `${safeSubject} 메모리 스펙`
              : /배|\/|분의/.test(candidate.token)
                ? `${safeSubject} 효율 배수`
                : /W$/i.test(candidate.token)
                  ? `${safeSubject} 전력 실측`
                  : /만|억/.test(candidate.token)
                    ? `${safeSubject} 지원 규모`
                    : `${safeSubject} 핵심 지표`;
    return {
      stat: candidate.token,
      unit: compactPhrase(unitLabel, { maxChars: 17, maxWords: 4, fallback: "핵심 실측 지표" }),
    };
  }

  return {
    stat: `${Number(item.importanceScore) || score.totalScore}점`,
    unit: "트렌드 중요도 지수",
  };
}

function formatSourcePlatforms(item) {
  const labelMap = {
    hackernews: "Hacker News",
    geeknews: "GeekNews",
    reddit: "Reddit",
    github: "GitHub",
    arxiv: "arXiv",
    producthunt: "Product Hunt",
    rss: "공식 블로그",
    web: "공식 원문",
    x: "X",
  };
  const platforms = new Set();
  if (item.primarySource) platforms.add(labelMap[item.primarySource] || item.primarySource);
  if (Array.isArray(item.sources)) {
    for (const s of item.sources) {
      if (s?.platform) platforms.add(labelMap[s.platform] || s.platform);
    }
  }
  return Array.from(platforms);
}

function collectSlideWordCounts(slides) {
  return {
    slide01: countWords(
      [slides.slide01.leadIn, slides.slide01.powerHook, slides.slide01.subTag || "", slides.slide01.swipeCue].join(" ")
    ),
    slide02: countWords(
      [
        slides.slide02.leadIn,
        slides.slide02.title,
        ...slides.slide02.before.points,
        ...slides.slide02.after.points,
        slides.slide02.footer,
      ].join(" ")
    ),
    slide03: countWords(
      [
        slides.slide03.leadIn,
        slides.slide03.title,
        ...slides.slide03.items.flatMap((i) => [i.name, i.verdict, i.detail]),
        slides.slide03.cliffhangerFooter,
      ].join(" ")
    ),
    slide04: countWords(
      [
        slides.slide04.leadIn,
        slides.slide04.title,
        ...slides.slide04.bands.flatMap((b) => [b.label, b.formula]),
        slides.slide04.lockRule,
      ].join(" ")
    ),
    slide05: countWords(
      [
        slides.slide05.leadIn,
        slides.slide05.title,
        ...slides.slide05.steps.map((s) => s.title),
        slides.slide05.hud.primaryUnit,
        ...slides.slide05.hud.bars.map((b) => b.label),
        slides.slide05.footer,
      ].join(" ")
    ),
    slide06: countWords(
      [
        slides.slide06.leadIn,
        slides.slide06.title,
        ...slides.slide06.checklist,
        slides.slide06.ctaText,
        slides.slide06.ctaSub || "",
      ].join(" ")
    ),
  };
}

/**
 * Safety net enforcing <= 34 words per slide without mangling short complete labels.
 */
function enforceSlideWordBudgets(slides) {
  const shrink = (str, maxWords, maxChars) =>
    compactPhrase(str, { maxWords, maxChars, fallback: str.split(/\s+/)[0] || "핵심" });

  let counts = collectSlideWordCounts(slides);

  if (counts.slide02 > SLIDE_WORD_TARGET_MAX) {
    slides.slide02.before.points = slides.slide02.before.points.map((p) => shrink(p, 2, 12));
    slides.slide02.after.points = slides.slide02.after.points.map((p) => shrink(p, 2, 12));
  }
  if (counts.slide03 > SLIDE_WORD_TARGET_MAX) {
    slides.slide03.items = slides.slide03.items.map((item) => {
      const nextName = shrink(item.name, 2, 9);
      const nextDetail = shrink(item.detail, 2, 13);
      return {
        ...item,
        name: nextName,
        verdict: shrink(item.verdict, 2, 9),
        detail: nextDetail === nextName ? "실무 영향 점검" : nextDetail,
      };
    });
  }
  if (counts.slide04 > SLIDE_WORD_TARGET_MAX) {
    slides.slide04.bands = slides.slide04.bands.map((band) => ({
      ...band,
      label: shrink(band.label, 3, 14),
      formula: shrink(band.formula, 3, 18),
    }));
  }
  if (counts.slide05 > SLIDE_WORD_TARGET_MAX) {
    slides.slide05.steps = slides.slide05.steps.map((s) => ({
      ...s,
      title: shrink(s.title, 2, 9),
    }));
    slides.slide05.hud.primaryUnit = shrink(slides.slide05.hud.primaryUnit, 3, 15);
  }
  if (counts.slide06 > SLIDE_WORD_TARGET_MAX) {
    slides.slide06.checklist = slides.slide06.checklist.map((c) => shrink(c, 4, 20));
  }

  counts = collectSlideWordCounts(slides);
  if (counts.slide03 > SLIDE_WORD_HARD_LIMIT && slides.slide03.items.length === 4) {
    slides.slide03.items = slides.slide03.items.slice(0, 3);
  }
  return slides;
}

/**
 * Converts a Trend Radar published issue into a schema-valid monetize-kit v4 ContentBrief.
 */
export function buildContentBriefFromTrend(item, config = {}, options = {}) {
  const baseUrl = String(
    options.baseUrl || config?.app?.webUrl || config?.content?.ctaUrl || DEFAULT_BASE_URL
  ).replace(/\/+$/, "");
  const issueUrl = `${baseUrl}/trends/${item.slug}`;
  const briefingUrl = item.briefingSlug ? `${baseUrl}/briefings/${item.briefingSlug}` : baseUrl;

  const brandName = String(config?.app?.name || "TREND RADAR").slice(0, 60);
  const brandHandle = config?.content?.brandHandle || "@trendradar.kr";
  const themePreset = config?.content?.themePreset || "fluted-glass";
  const accentColor = config?.content?.accentColor || "#7DD3FC";
  const disclosureText =
    config?.content?.disclosureText ||
    "이 콘텐츠에는 자체 운영 서비스 TREND RADAR 브리핑 및 무료 구독 안내가 포함되어 있습니다.";

  const categoryMeta = CATEGORY_META[item.category] || CATEGORY_META["ai-models"];
  const signalMeta = SIGNAL_META[item.signalStrength] || SIGNAL_META.trending;
  const score = options.score || scoreTrendItem(item);
  const parsed = parseDeepDive(item.deepDive || "");
  const titleOnlyMetrics = extractMetrics(item.title || "", { excludeCommunityScores: true });
  const oneLinerMetrics = extractMetrics(item.oneLiner || "", { excludeCommunityScores: true });
  const titleMetrics = extractMetrics(`${item.title || ""} ${item.oneLiner || ""}`, {
    excludeCommunityScores: true,
  });
  const allMetrics = extractMetrics(
    `${item.title || ""} ${item.oneLiner || ""} ${item.deepDive || ""} ${item.communityPulse || ""}`,
    { excludeCommunityScores: true }
  );
  const platforms = formatSourcePlatforms(item);
  const platformText = platforms.length > 0 ? platforms.join("·") : "글로벌 소스";
  const { leadIn, powerHook, accentHighlight, subject, heroMetric } = extractHeadlineHook(
    item,
    titleOnlyMetrics,
    oneLinerMetrics,
    allMetrics
  );

  const briefId = slugifyId(item.slug || item.title, "trend-radar-daily");
  const cleanTopic = compactPhrase(item.title || "오늘의 AI·테크 시그널", {
    maxChars: 58,
    maxWords: 14,
    fallback: "오늘의 핵심 기술 시그널",
  });

  const deepBullets = parsed.bullets;
  const deepSections = parsed.sections;
  const oneLinerSentence = sanitizeDirectSentence(item.oneLiner || item.title || "");
  const whySentence = sanitizeDirectSentence(item.whyItMatters || item.oneLiner || item.title || "");
  const pulseSentence = item.communityPulse ? sanitizeDirectSentence(item.communityPulse) : "";

  const importancePct = Math.max(10, Math.min(100, Number(item.importanceScore) || 85));
  const metric1 = heroMetric || allMetrics[0]?.token || `${importancePct}점`;
  const metric2 =
    allMetrics.find((m) => m.token !== metric1 && m.token.length <= 7)?.token ||
    `${Math.max(1, Number(item.crossSourceCount) || 1)}개 채널`;

  const shortPlatform =
    platforms[0] === "Hacker News" ? "HN" : platforms[0] || "커뮤니티";

  // Slide 02: Before vs After (complete crisp 2-word points so total stays ~24 words!)
  const beforeUiLines = [
    compactPhrase(`표면: ${metric1} 강조`, { maxChars: 15, maxWords: 3, keepColon: true }),
    "검증: 단일 보도 의존",
    "리스크: 제약 누락",
  ];
  const afterUiLines = [
    compactPhrase(`실측: ${metric2} 대조`, { maxChars: 15, maxWords: 3, keepColon: true }),
    compactPhrase(`교차: ${shortPlatform} 검증`, { maxChars: 15, maxWords: 3, keepColon: true }),
    `중요도: ${importancePct}/100`,
  ];

  const firstBulletLead = deepBullets[0]?.lead
    ? compactPhrase(deepBullets[0].lead, { maxChars: 9, maxWords: 2 })
    : "제약 조건";

  const beforePoints = [
    "표면 수치 수용",
    `${firstBulletLead} 미확인`,
    "운영 병목 발생",
  ];
  const afterPoints = [
    "원문·반론 대조",
    "실무 제약 점검",
    "우선순위 확정",
  ];

  // Slide 03: Core Breakdown (4 distinct cards, deduplicated names & verdicts)
  const iconPool = [categoryMeta.icon, "filter", "chart", "shield", "layers", "clock"];
  const breakdownItems = [];
  const usedNames = new Set();
  const usedVerdicts = new Set();

  for (let i = 0; i < deepBullets.length && breakdownItems.length < 4; i += 1) {
    const b = deepBullets[i];
    // Skip deeply repeated sub-items with generic English prefix like Stage 1 / Stage 2
    const cleanLead = sanitizeDirectKorean(b.lead || "");
    const name = compactPhrase(cleanLead || b.detail, {
      maxChars: 8,
      maxWords: 2,
      fallback: `쟁점 0${breakdownItems.length + 1}`,
    });
    if (usedNames.has(name.toLowerCase())) continue;

    const bMetrics = extractMetrics(b.raw);
    const uniqueMetric = bMetrics.find(
      (m) => m.token.length <= 8 && !usedVerdicts.has(m.token)
    )?.token;
    const verdict = uniqueMetric || `포인트 0${breakdownItems.length + 1}`;
    const rawDetail = b.detail || b.raw.replace(b.lead, "").trim();
    const strippedDetail = rawDetail.startsWith(name)
      ? rawDetail.slice(name.length).replace(/^[\s:：·—–-]+/, "").trim()
      : rawDetail;
    const detail = compactPhrase(strippedDetail || rawDetail, {
      maxChars: 13,
      maxWords: 3,
      fallback: "실무 영향 점검",
    });
    if (detail === name) continue;

    usedNames.add(name.toLowerCase());
    usedVerdicts.add(verdict);
    breakdownItems.push({
      icon: iconPool[breakdownItems.length % iconPool.length],
      name,
      verdict,
      detail,
    });
  }

  const fallbackCards = [
    {
      icon: categoryMeta.icon,
      name: compactPhrase(subject, { maxChars: 8, maxWords: 2, fallback: "핵심 주제" }),
      verdict: !usedVerdicts.has(metric1) ? metric1 : `${importancePct} PTS`,
      detail: compactPhrase(oneLinerSentence, { maxChars: 13, maxWords: 3, fallback: "핵심 구조 변화" }),
    },
    {
      icon: "filter",
      name: "제약·리스크",
      verdict: !usedVerdicts.has(metric2) ? metric2 : "교차 확인",
      detail: compactPhrase(deepSections[1]?.heading || "운영 한계 점검", {
        maxChars: 13,
        maxWords: 3,
        fallback: "운영 한계 점검",
      }),
    },
    {
      icon: "chart",
      name: "커뮤니티",
      verdict:
        score.totalPoints > 0
          ? `${score.totalPoints}점`
          : `교차 ${Math.max(1, Number(item.crossSourceCount) || 1)}곳`,
      detail: `${platforms[0] || "글로벌"} 토론 집중`,
    },
    {
      icon: "shield",
      name: "실무 대응",
      verdict: `${importancePct} PTS`,
      detail: "도입 기준 재점검",
    },
  ];

  for (const card of fallbackCards) {
    if (breakdownItems.length >= 4) break;
    if (!usedNames.has(card.name.toLowerCase())) {
      usedNames.add(card.name.toLowerCase());
      usedVerdicts.add(card.verdict);
      breakdownItems.push(card);
    }
  }

  // Slide 04: 3 Actionable Formula Bands (strictly distinct headings, zero duplicates)
  const uniqueHeadings = Array.from(
    new Set(
      deepSections
        .map((s) => compactPhrase(s.heading, { maxChars: 14, maxWords: 3, fallback: "" }))
        .filter(Boolean)
    )
  );

  const rule1Label = uniqueHeadings[0] || "핵심 수치 검증";
  const rule1Formula = compactPhrase(deepBullets[0]?.detail || deepBullets[0]?.raw || oneLinerSentence, {
    maxChars: 20,
    maxWords: 4,
    fallback: "원문 수치 조건 확인",
  });
  const rule2Label = uniqueHeadings[1] || "현업 반론·제약 대조";
  const rule2Formula = compactPhrase(
    deepBullets[1]?.detail || pulseSentence || "운영 비용·제약 사전 점검",
    {
      maxChars: 20,
      maxWords: 4,
      fallback: "운영 비용·제약 사전 점검",
    }
  );
  const rule3Label = uniqueHeadings[2] || "실무 적용 기준 확정";
  const rule3Formula = compactPhrase(whySentence, {
    maxChars: 20,
    maxWords: 4,
    fallback: "소규모 검증 후 도입",
  });

  // Slide 05: Workflow + Real Telemetry HUD
  const primaryHud = choosePrimaryStat(
    item,
    titleOnlyMetrics,
    oneLinerMetrics,
    allMetrics,
    score,
    subject
  );
  const practicalityPct = Math.max(10, Math.min(100, Math.round((score.practicality / 35) * 100)));
  const buzzPct = Math.max(10, Math.min(100, Math.round((score.buzz / 35) * 100)));
  const evidencePct = Math.max(10, Math.min(100, Math.round((score.evidenceDensity / 30) * 100)));

  const slide05Steps = [
    {
      num: "01",
      title: "원문 확인",
      metric: `${importancePct} PTS`,
    },
    {
      num: "02",
      title: "반론 대조",
      metric: `${Math.max(1, Number(item.crossSourceCount) || 1)} SRC`,
    },
    {
      num: "03",
      title: "기준 적용",
      metric: "03 MIN",
    },
  ];

  // Slide 06: 3-Line Action Checklist (crisp complete 3-word lines so total stays ~24 words!)
  const checklist = [
    `${firstBulletLead} 수치 검증`,
    `${shortPlatform} 반론·제약 점검`,
    `${subject} 적용 범위 확정`,
  ];

  const slides = enforceSlideWordBudgets({
    slide01: {
      kicker: `TREND RADAR // ${categoryMeta.en}`,
      leadIn,
      powerHook,
      accentHighlight,
      subTag: `${signalMeta.ko} · 중요도 ${importancePct}점`,
      heroArtVariant: categoryMeta.heroArtVariant,
      swipeCue: "밀어서 핵심 확인 →",
    },
    slide02: {
      kicker: "02 // BEFORE vs AFTER",
      leadIn: "표면 보도와 실제 구조",
      title: `${subject} 핵심 대조`,
      before: {
        label: "BEFORE // 표면 수용",
        uiTitle: "HEADLINE · 단일 시점",
        uiLines: beforeUiLines,
        points: beforePoints,
      },
      after: {
        label: "AFTER // 교차 검증",
        uiTitle: "TREND RADAR · 실측",
        uiLines: afterUiLines,
        points: afterPoints,
      },
      footer: "숫자보다 전제 조건 확인",
    },
    slide03: {
      kicker: "03 // CORE BREAKDOWN",
      leadIn: "놓치면 손해인 4가지",
      title: "핵심 쟁점 요약",
      items: breakdownItems.slice(0, 4),
      cliffhangerFooter: "다음: 실무 대응 3원칙 →",
    },
    slide04: {
      kicker: "04 // ACTIONABLE FORMULA",
      leadIn: "현업 판단 체크 기준",
      title: "실전 적용 3원칙",
      bands: [
        { step: "RULE 01", label: rule1Label, formula: rule1Formula, diagram: "funnel" },
        { step: "RULE 02", label: rule2Label, formula: rule2Formula, diagram: "split" },
        { step: "RULE 03", label: rule3Label, formula: rule3Formula, diagram: "nodes" },
      ],
      lockRule: "LOCK // 원문 검증 후 적용",
    },
    slide05: {
      kicker: "05 // SIGNAL TELEMETRY",
      leadIn: "데이터로 본 파급력",
      title: "시그널 점수 리포트",
      steps: slide05Steps,
      hud: {
        label: "TREND RADAR TELEMETRY",
        primaryStat: primaryHud.stat,
        primaryUnit: primaryHud.unit,
        bars: [
          { label: "중요도 점수", value: importancePct, highlight: true },
          { label: "실용성 지수", value: practicalityPct, highlight: false },
          { label: "화제성 지수", value: buzzPct, highlight: false },
          { label: "근거 밀도", value: evidencePct, highlight: false },
        ],
      },
      footer: "교차 검증 시그널 지표",
    },
    slide06: {
      kicker: "06 // SAVE & EXECUTE",
      leadIn: "팀 공유 전 3줄 확인",
      title: "실전 적용\n3줄 체크",
      accentHighlight: "3줄 체크",
      checklist,
      ctaText: "원문 브리핑·무료 구독 보기 →",
      ctaSub: "캡션 링크에서 전문 확인",
    },
  });

  // SNS Captions (complete natural sentences, 0 AI prose, 0 emojis, actual trend-radar links)
  const rawHashtags = [
    "트렌드레이더",
    ...categoryMeta.tags,
    ...(Array.isArray(item.tags) ? item.tags.slice(0, 4) : []),
    "AI브리핑",
    "테크뉴스",
  ];
  const hashtags = Array.from(
    new Set(
      rawHashtags
        .map((t) =>
          String(t || "")
            .replace(/^#+/, "")
            .replace(/[^a-zA-Z0-9가-힣_-]+/g, "")
            .trim()
        )
        .filter((t) => t.length >= 2)
    )
  ).slice(0, 8);
  while (hashtags.length < 5) {
    hashtags.push(`기술트렌드${hashtags.length + 1}`);
  }

  const snsHook1 = sanitizeDirectSentence(item.title);
  const snsHook2 = oneLinerSentence;
  const snsTwist = whySentence;
  const snsSolution = `${platformText} 교차 검증 기준 중요도 ${importancePct}점. 핵심 수치(${metric1})와 실무 제약 조건을 카드 6장으로 압축 정리.`;

  const snsBullets = [
    `핵심 요약: ${oneLinerSentence}`,
    `실무 포인트: ${whySentence}`,
    pulseSentence
      ? `커뮤니티 반응: ${pulseSentence}`
      : `교차 지표: 중요도 ${importancePct}점 · ${platformText} ${Math.max(1, Number(item.crossSourceCount) || 1)}개 채널 포착.`,
    `원문 브리핑 & 무료 일일 구독: ${issueUrl} (구독 홈: ${baseUrl})`,
  ];

  const xPost =
    `${sanitizeDirectSentence(item.title)}\n` +
    `핵심: ${whySentence}\n` +
    `중요도 ${importancePct}점 · ${platformText} 교차 검증.\n` +
    `전문 브리핑: ${issueUrl} via ${brandHandle}`;

  const reelsScript = [
    {
      timeRange: "0-3초",
      visual: `리브드 글래스 오로라 표지 '${powerHook.replace(/\n/g, " ")}' 아이스 시안 강조 줌인`,
      voiceover: `${leadIn}. ${powerHook.replace(/\n/g, " ")} 핵심만 30초 정리.`,
    },
    {
      timeRange: "3-10초",
      visual: "Slide 02 Before 표면 수용 vs After 교차 검증 분할 화면",
      voiceover: `${oneLinerSentence} 표면 수치만 보면 놓치는 제약 조건 존재.`,
    },
    {
      timeRange: "10-22초",
      visual: "Slide 03 핵심 쟁점 4카드 → Slide 04 실전 적용 3원칙 빠른 전환",
      voiceover: `${breakdownItems.slice(0, 3).map((b) => `${b.name}(${b.verdict})`).join(", ")} 세 가지가 핵심. ${whySentence}`,
    },
    {
      timeRange: "22-30초",
      visual: "Slide 06 체크리스트 3줄 + TREND RADAR 브리핑 링크 안내",
      voiceover: "저장해 두고 팀 도입 전에 3줄 체크. 원문 링크와 무료 일일 브리핑 구독은 캡션 링크 확인.",
    },
  ];

  const actionableAsset = {
    title: `${subject} 실무 검증 체크리스트`,
    format: "checklist",
    items: [
      `[ ] ${checklist[0]}`,
      `[ ] ${checklist[1]}`,
      `[ ] ${checklist[2]}`,
      `[ ] TREND RADAR 전문 브리핑(${issueUrl})과 원문 출처(${item.primaryUrl || baseUrl}) 교차 확인`,
    ],
  };

  // Blog (with mandatory firstPartyEvidence, comparisonRows, sections, diagram, faq)
  const editionDateLabel = item.editionDate || getKstDateString();
  const sourceLines = Array.isArray(item.sources)
    ? item.sources
        .slice(0, 3)
        .map((s) => {
          const stats = [];
          if (typeof s.points === "number") stats.push(`${s.points}점`);
          if (typeof s.comments === "number") stats.push(`댓글 ${s.comments}개`);
          return `${s.platform || "source"}${stats.length ? `(${stats.join("·")})` : ""}`;
        })
        .join(", ")
    : platformText;

  const firstPartyEvidence = [
    {
      title: "TREND RADAR 교차 채널 시그널 계측",
      metric: `중요도 ${importancePct}점 · 총점 ${score.totalScore}/100`,
      observation: `${editionDateLabel} 브리핑 기준 ${platformText} 등 ${Math.max(1, Number(item.crossSourceCount) || 1)}개 채널에서 포착(${sourceLines || "공개 소스"}), 실용성 ${score.practicality}/35·화제성 ${score.buzz}/35·근거 밀도 ${score.evidenceDensity}/30으로 당일 Top 1 선정.`,
    },
    {
      title: "원문 핵심 정량 지표 추출",
      metric: allMetrics.length > 0 ? [metric1, metric2].join(" / ") : `${importancePct}점`,
      observation: sanitizeBlogText(
        titleMetrics[0]?.context || allMetrics[0]?.context || item.oneLiner || item.title
      ),
    },
    {
      title: "커뮤니티 교차 검증 및 현업 반응",
      metric:
        score.totalPoints > 0 || score.totalComments > 0
          ? `추천 ${score.totalPoints} · 댓글 ${score.totalComments}`
          : `${Math.max(1, (item.sources || []).length)}개 출처 검증`,
      observation: sanitizeBlogText(
        item.communityPulse ||
          item.whyItMatters ||
          "공개 원문과 실무자 토론을 교차 확인해 실제 도입 시 점검해야 할 제약 조건을 도출했습니다."
      ),
    },
  ];

  const comparisonRows = [
    {
      criteria: "이슈 해석 방식",
      legacy: "요약 헤드라인·단일 수치만 빠르게 소비",
      modern: "원문 수치·전제 조건·커뮤니티 반론 교차 검증",
    },
    {
      criteria: "핵심 수치 검증",
      legacy: `${metric1} 등 자극적 지표 단독 인용`,
      modern: `${metric2}·운영 환경 조건을 함께 대조`,
    },
    {
      criteria: "실무 적용 판단",
      legacy: "유행에 따라 성급히 도입하거나 전면 배제",
      modern: "3단계 체크리스트로 소규모 검증 후 우선순위 확정",
    },
    {
      criteria: "후속 추적 루틴",
      legacy: "단발성 뉴스 소비 후 업데이트 누락",
      modern: "TREND RADAR 일일 브리핑·아카이브로 연속 추적",
    },
  ];

  const blogSections = [];
  if (deepSections.length >= 2) {
    for (let i = 0; i < Math.min(3, deepSections.length); i += 1) {
      const sec = deepSections[i];
      const bodyParts = [
        ...sec.paragraphs,
        ...sec.bullets.map((b) => (b.lead ? `${b.lead}: ${b.detail}` : b.raw)),
      ]
        .map(sanitizeBlogText)
        .filter(Boolean);
      const body =
        bodyParts.join(" ") ||
        sanitizeBlogText(i === 0 ? item.oneLiner : item.whyItMatters);
      blogSections.push({
        heading: `${i + 1}. ${sanitizeBlogText(sec.heading)}`,
        body,
        keyTakeaway: sanitizeBlogText(
          i === deepSections.length - 1
            ? item.whyItMatters
            : sec.bullets[0]?.raw || sec.paragraphs[0] || item.oneLiner
        ),
      });
    }
  }

  if (blogSections.length < 2) {
    blogSections.push(
      {
        heading: `1. ${subject} 이슈 핵심 배경과 정량 수치`,
        body: sanitizeBlogText(`${item.oneLiner || ""} ${item.deepDive || ""}`),
        keyTakeaway: sanitizeBlogText(item.oneLiner || item.title),
      },
      {
        heading: "2. 실무·운영 관점에서 주목해야 할 이유",
        body: sanitizeBlogText(
          `${item.whyItMatters || ""} ${item.communityPulse || ""}`.trim() || item.oneLiner
        ),
        keyTakeaway: sanitizeBlogText(item.whyItMatters || item.oneLiner),
      }
    );
  }

  if (blogSections.length < 3) {
    blogSections.push({
      heading: "3. 현업 적용 체크리스트와 TREND RADAR 추적 방법",
      body: sanitizeBlogText(
        `${item.communityPulse ? `${item.communityPulse} ` : ""}팀에 적용하기 전에는 ${checklist.join(", ")} 순으로 점검하는 것이 안전합니다. 상세 출처와 후속 업데이트는 TREND RADAR 이슈 페이지(${issueUrl}) 및 무료 일일 브리핑(${baseUrl})에서 계속 확인할 수 있습니다.`
      ),
      keyTakeaway: "원문 링크와 커뮤니티 반론을 교차 검증한 뒤 3줄 체크리스트로 적용 범위를 좁히세요.",
    });
  }

  const blogKeywords = Array.from(
    new Set([
      subject,
      categoryMeta.ko,
      "TREND RADAR",
      ...(Array.isArray(item.tags) ? item.tags.slice(0, 3) : []),
      "AI 기술 브리핑",
    ])
  ).filter(Boolean);

  const blogDiagram = {
    title: `${subject} 핵심 구조 및 검증 흐름`,
    subtitle: `${editionDateLabel} TREND RADAR 브리핑 Top 1 시그널 요약`,
    nodes: [
      {
        step: "STEP 01",
        label: "시그널 포착",
        metric: `중요도 ${importancePct}점`,
      },
      {
        step: "STEP 02",
        label: "핵심 지표",
        metric: compactPhrase(metric1, { maxChars: 12, maxWords: 2 }),
      },
      {
        step: "STEP 03",
        label: "교차 검증",
        metric:
          score.totalPoints > 0
            ? `반응 ${score.totalPoints}점`
            : `채널 ${Math.max(1, Number(item.crossSourceCount) || 1)}곳`,
      },
      {
        step: "STEP 04",
        label: "실무 적용",
        metric: "3줄 체크리스트",
      },
    ],
    summaryStat: `종합 점수 ${score.totalScore}/100 · ${platformText} 교차 검증`,
  };

  const blogFaq = [
    {
      question: `${subject} 이슈에서 가장 먼저 확인해야 할 핵심 수치는 무엇인가요?`,
      answer: sanitizeBlogText(
        `${item.oneLiner || item.title} 표면 수치(${metric1})만 보지 말고 측정 조건과 반론 지표(${metric2})를 함께 대조해야 실제 효용을 정확히 가늠할 수 있습니다.`
      ),
    },
    {
      question: "우리 팀이나 개인 프로젝트에 바로 적용해도 될까요?",
      answer: sanitizeBlogText(
        `${item.whyItMatters || "도입 전 환경 제약을 먼저 점검해야 합니다."} 본문의 3줄 체크리스트(${checklist.join(" / ")})를 기준으로 작은 범위에서 먼저 검증한 뒤 확대하는 것을 권장합니다.`
      ),
    },
    {
      question: "이 이슈의 원문 출처와 후속 브리핑은 어디서 계속 볼 수 있나요?",
      answer: `TREND RADAR 이슈 상세 페이지(${issueUrl})에서 원문 링크와 커뮤니티 토론을 바로 확인할 수 있으며, TREND RADAR 메인(${baseUrl})에서 매일 최신 AI·기술 브리핑을 무료로 구독할 수 있습니다.`,
    },
  ];

  const newsletter = {
    subject: `[TREND RADAR] ${compactPhrase(item.title, { maxChars: 48, maxWords: 11 })}`,
    previewText: sanitizeBlogText(
      `${item.oneLiner || item.title} (중요도 ${importancePct}점)`
    ).slice(0, 120),
    valueTitle: `오늘의 Top 1 시그널: ${subject} (유용한 정보 80%)`,
    valueInsights: [
      sanitizeBlogText(`핵심 팩트: ${item.oneLiner || item.title}`),
      sanitizeBlogText(`왜 중요한가: ${item.whyItMatters || item.oneLiner}`),
      sanitizeBlogText(
        item.communityPulse
          ? `현업·커뮤니티 교차 검증: ${item.communityPulse}`
          : `정량 근거: ${platformText} 교차 포착(중요도 ${importancePct}점, 핵심 지표 ${metric1}).`
      ),
    ],
    quickWin: sanitizeBlogText(
      `오늘 5분 바로 적용: ${checklist[0]} → ${checklist[1]} 순으로 현재 운영 중인 워크플로와 비교해 보세요.`
    ),
    ctaHeadline: "TREND RADAR 전체 브리핑 & 무료 구독",
    ctaBody: `오늘 선정된 이슈의 원문·커뮤니티 토론 링크 전문(${issueUrl})과 전체 브리핑 아카이브(${briefingUrl})를 바로 확인하고, 매일 최신 AI·기술 시그널을 무료로 받아보세요(${baseUrl}).`,
    ctaLabel: "브리핑 전문 보기 & 무료 구독",
    ctaUrl: issueUrl,
  };

  return {
    id: briefId,
    topic: cleanTopic,
    brand: {
      name: brandName,
      handle: brandHandle,
      preset: themePreset,
      accentColor,
      ctaUrl: issueUrl,
      sourceCredit: `via ${brandHandle}`,
      disclosureText,
    },
    slides,
    sns: {
      hookLines: [snsHook1, snsHook2],
      twistLine: snsTwist,
      coreSolution: snsSolution,
      bullets: snsBullets,
      saveCta: `저장해 두고 팀 공유 전에 3줄 체크. 전체 브리핑과 무료 구독은 ${baseUrl} 확인.`,
      hashtags,
      xPost,
      reelsScript,
      actionableAsset,
    },
    blog: {
      title: sanitizeBlogText(`${item.title} — 실측 근거와 실무 적용 정리`),
      metaDescription: sanitizeBlogText(
        `${item.oneLiner || item.title} (TREND RADAR 교차 검증·비교표·체크리스트 포함)`
      ).slice(0, 160),
      keywords: blogKeywords,
      intro: sanitizeBlogText(
        `${editionDateLabel} TREND RADAR 브리핑에서 실용성·화제성·근거 밀도 종합 1위(${score.totalScore}/100점)로 선정된 핵심 이슈입니다. ${item.oneLiner || ""} 이 글에서는 원문 근거와 ${platformText} 커뮤니티 교차 검증 내용을 바탕으로 실무 적용 기준과 체크리스트를 정리합니다.`
      ),
      firstPartyEvidence,
      comparisonRows,
      sections: blogSections,
      diagram: blogDiagram,
      faq: blogFaq,
      naverIntro: sanitizeBlogText(
        `안녕하세요! 오늘 TREND RADAR가 뽑은 가장 주목할 AI·기술 소식은 '${subject}' 이슈입니다. ${item.oneLiner || ""} 핵심만 6장 카드뉴스와 실무 체크리스트로 깔끔하게 정리해 드릴게요.`
      ),
      naverClosing: `오늘 정리한 이슈의 원문 링크와 전체 브리핑은 아래 TREND RADAR 페이지(${issueUrl})에서 바로 확인하실 수 있어요. 매일 핵심 AI·테크 시그널을 무료로 받아보시려면 메인 페이지(${baseUrl}) 구독도 함께 챙겨 보세요!`,
    },
    newsletter,
  };
}
