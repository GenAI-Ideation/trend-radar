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
    .replace(/^[\s,:;·—–]+|^-(?!\d)|[,:;·—–-]+$/g, "")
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
  let clean = stripMarkdown(text).replace(/\u2212/g, "-");
  if (excludeCommunityScores) {
    clean = clean
      .replace(/\((?:HN|GN|Hacker\s+News|GeekNews|Reddit|레딧|arXiv|ePrint)[^)]*\)/gi, " ")
      .replace(
        /(?:^|[\s([,])(?:HN|GN|Hacker\s+News|GeekNews|Reddit|레딧)\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\s*(?:[KMBkmb]|점|표|업보트|추천)?(?:[·,\s]*(?:\d{1,3}(?:,\d{3})+|\d+)\s*(?:댓글|개|표|점|업보트|추천))?/gi,
        " "
      )
      .replace(/(?:추천|업보트|좋아요|점수|득표)\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\s*(?:[KMBkmb]|점|표)?/gi, " ")
      .replace(/(?<![\d,.])(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\s*(?:[KMBkmb]\s*)?(?:업보트|추천|표)(?=$|[\s.,!?)·/'"”’\-~])/gi, " ")
      .replace(/\b\d{1,3}(?:,\d{3})+\s*점(?=$|[\s.,!?)·/'"”’\-~])/g, " ")
      .replace(/댓글\s*(?:\d{1,3}(?:,\d{3})+|\d+)\s*개?/g, " ")
      .replace(/\b(?:arXiv|ePrint)\s*:?\s*[\d./-]+/gi, " ")
      .replace(/\bOS\/2\b/gi, "OS2")
      .replace(/\s{2,}/g, " ")
      .trim();
  }
  const sentences = splitSentences(clean);
  const NUM = "(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?";
  const regex = new RegExp(
    `(?:(?<![\\d,.])${NUM}\\s*조\\s*(?:\\d{1,3}(?:,\\d{3})+|\\d+)\\s*억(?:\\s*원)?|(?<![\\d,.])${NUM}\\s*조\\s*(?:원|달러|파라미터)|\\$${NUM}(?:\\s*[KMBkmb])?(?=$|[\\s.,!?)·/'"”’\\-~])|(?<![\\d,.])[+-]?${NUM}(?:\\s*[~–-]\\s*${NUM})?\\s*(?:tok\\/s|%|배|분의\\s*\\d+|억\\s*달러|억\\s*유로|억\\s*원|달러|유로|원|만\\s*유로|만\\s*달러|만\\s*건|만\\s*토큰|만\\s*개|만\\s*명|만|억|점|초|분|시간|개월|좌|표|TiB|GiB|MiB|KiB|TB|GB|MB|KB|ms|W|RPS|FPS|GHz|MHz)(?=$|[\\s.,!?)·/'"”’\\-~])|(?<![\\d,.])${NUM}[MBK](?=$|[\\s.,!?)·/'"”’\\-~])|\\b[1-9]\\/(?:[2-9]|1[0-2])\\b)`,
    "g"
  );

  // Detect "A → B" / "A -> B" / "A에서 B로" transitions so result B is preferred over stale before-value A
  const beforeTransitionTokens = new Set();
  const transitionRegex = new RegExp(
    `([+-]?${NUM}\\s*(?:%|배|tok\\/s|ms|W|GB|MB|TB|초|분|달러|원))\\s*(?:→|->|에서)\\s*([+-]?${NUM}\\s*(?:%|배|tok\\/s|ms|W|GB|MB|TB|초|분|달러|원))`,
    "gi"
  );
  let tMatch;
  while ((tMatch = transitionRegex.exec(clean)) !== null) {
    const beforeNorm = /tok\/s/i.test(tMatch[1])
      ? tMatch[1].replace(/\s*tok\/s/i, " tok/s").replace(/\s{2,}/g, " ").trim()
      : tMatch[1].replace(/\s+/g, "");
    const afterNorm = /tok\/s/i.test(tMatch[2])
      ? tMatch[2].replace(/\s*tok\/s/i, " tok/s").replace(/\s{2,}/g, " ").trim()
      : tMatch[2].replace(/\s+/g, "");
    if (beforeNorm !== afterNorm) {
      beforeTransitionTokens.add(beforeNorm);
    }
  }

  const seen = new Set();
  const matches = [];
  let match;
  while ((match = regex.exec(clean)) !== null) {
    const rawToken = match[0].trim();
    let token = /tok\/s/i.test(rawToken)
      ? rawToken.replace(/\s*tok\/s/i, " tok/s").replace(/\s{2,}/g, " ")
      : /\d+\s*조/.test(rawToken)
        ? rawToken.replace(/\s+/g, " ").trim()
        : rawToken.replace(/\s+/g, "");
    // Compact Korean large currency like "4조 6,450억 원" -> "4.6조원" for clean stat display
    const joEokMatch = token.match(/^(\d+)\s*조\s*([\d,]+)\s*억(?:\s*원)?$/);
    if (joEokMatch) {
      const jo = Number(joEokMatch[1]);
      const eok = Number(joEokMatch[2].replace(/,/g, ""));
      const decimal = Math.round((jo + eok / 10000) * 10) / 10;
      token = `${decimal}조원`;
    } else if (/^\d+(?:\.\d+)?\s*조\s*파라미터$/.test(token)) {
      token = token.replace(/\s*파라미터$/, "").replace(/\s+/g, "") + "P";
    }
    if (/^20\d{2}/.test(token)) continue;
    if (excludeCommunityScores && /^[\d,]+(?:점|표)$/.test(token)) continue;
    if (seen.has(token)) continue;
    seen.add(token);

    const normalizedToken = token.replace(/\s+/g, "");
    const matchingSentence =
      sentences.find((s) => s.replace(/\s+/g, "").includes(normalizedToken)) || clean;
    matches.push({
      token,
      context: matchingSentence.trim(),
      isBeforeTransition: beforeTransitionTokens.has(token),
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
  "IP",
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
  "HTML",
  "CSS",
  "HTTP",
  "SSH",
  "TLS",
  "SSL",
  "DNS",
  "GPL",
  "MIT",
  "BSD",
  "CD",
  "NES",
  "MCP",
  "OCR",
  "CLIP",
  "PBR",
  "FFI",
  "AST",
  "MSRV",
  "TTP",
  "RCE",
  "ICMP",
  "IPv4",
  "IPv6",
  "UTF-7",
  "CRITICAL",
  "CNAME",
  "KYC",
  "OSS",
  "IGV",
  "ETF",
  "PQC",
  "DSA",
  "ECDSA",
  "P-256",
  "P-384",
  "Ed25519",
  "ODNI",
  "ONCD",
  "NSA",
  "CISA",
  "NIST",
  "SI",
  "SaaS",
  "STEM",
  "ECI",
  "LAME",
  "Pkg",
  "Hex",
  "SemVer",
  "LoRA",
  "GC",
  "Show",
  "Show GN",
  "Show HN",
  "Ask HN",
  "Ask GN",
  "Launch HN",
  "Launch GN",
  "Apache",
  "Apache 2.0",
  "GeekNews",
  "Hacker",
  "Hacker News",
  "Reddit",
  "GitHub",
  "Common",
  "Common Voice",
  "Press",
  "Release",
  "Press/Release",
  "Lean",
  "Linux",
  "Mac",
  "macOS",
  "iOS",
  "Android",
  "Rust",
  "Python",
  "Swift",
  "Bash",
]);

const BANNED_HEADLINE_FILLERS = [
  "핵심 지표",
  "임팩트",
  "실무 효용",
  "핵심 수치",
  "주요 변화",
  "효율 도약",
  "실측 검증",
  "핵심 구조 변화",
  "구조 변화 분석",
];

// Complete Korean nouns that end in characters identical to particles/adnominals (가/과/도/로/의/이/인/한/서/만/은/는/을/를/운)
const COMPLETE_KOREAN_WORD_WHITELIST = new Set([
  // -가
  "단가", "평가", "추가", "불가", "증가", "허가", "국가", "물가", "주가", "전문가",
  "비평가", "특가", "정가", "원가", "전가", "인상가", "참가", "부가", "인가", "최저가", "최고가", "정상인가", "가능한가", "무엇인가", "될까", "줄어들까",
  // -과
  "결과", "성과", "효과", "통과", "초과", "부과", "경과", "분과", "학과",
  // -도
  "특이도", "정확도", "속도", "강도", "밀도", "중요도", "신뢰도", "완성도", "제도",
  "시도", "지도", "온도", "구도", "의도", "주도", "선도", "태도", "한도", "척도",
  "빈도", "각도", "해상도", "민감도", "유사도", "난이도", "위험도", "성숙도", "복잡도",
  "의존도", "정밀도", "호환도", "기여도", "인지도", "만족도", "보도", "각도", "연도", "용도",
  // -로
  "경로", "회로", "통로", "진로", "제로", "프로", "매크로", "마이크로", "나노", "모노",
  "스테레오", "아스트로", "뉴로", "에어로", "히어로", "워크플로", "데이터플로", "플로",
  // -의
  "논의", "주의", "합의", "동의", "정의", "재정의", "회의", "결의", "심의", "질의", "항의",
  "건의", "의의", "편의", "이의", "문의", "주의보",
  // -인
  "확인", "원인", "승인", "개인", "체인", "툴체인", "라인", "파이프라인", "오프라인",
  "온라인", "가이드라인", "타임라인", "베이스라인", "헤드라인", "디자인", "도메인",
  "로그인", "사인", "플러그인", "머신", "엔진", "메인", "레인", "트레인", "브레인",
  "캠페인", "코인", "조인", "본인", "타인", "요인", "색인", "할인", "법인", "무인",
  // -한
  "제한", "상한", "하한", "기한", "시한", "권한", "무한", "유한", "극한", "북한",
  // -서
  "문서", "인증서", "보고서", "분석서", "제안서", "명세서", "설명서", "계획서", "계약서", "백서",
  "지침서", "안내서", "커서", "프로세서", "센서", "파서", "컴포저", "브라우저",
  "인덱서", "트레이서", "스캐너", "컴파일러", "어셈블러", "디코더", "인코더", "컴포지터",
  // -만
  "미만", "기만", "불만", "충만",
  // -이
  "차이", "풀이", "깊이", "높이", "길이", "넓이", "쓰기", "읽기", "찾기", "부팅하기", "길잡이",
  "놀이", "사이", "추이", "전이", "변이", "나이", "파이", "하이", "바이", "아이", "릴레이", "디스플레이", "게이트웨이",
  // -은 / -는 / -을 / -를 / -운 / -고 / -며
  "지문", "질문", "논문", "원문", "전문", "입문", "성문", "부문", "관문", "창문", "합의문",
  "다운", "타운", "카운", "라운", "브라운", "크라운", "이유", "이슈", "공유", "경유",
  "권고", "경고", "광고", "보고", "예고", "선고", "참고", "재고", "창고", "원고",
  "로고", "알고", "사고",
]);

const STANDALONE_DANGLING_WORDS = new Set([
  "위한", "대한", "통한", "따른", "관한", "인한", "의한", "향한", "걸친", "앞둔",
  "맞은", "없는", "있는", "하는", "되는", "중인", "모든", "다른", "새로운", "주요",
  "고정", "바꾼", "내세운", "풀린", "잠복한", "묵은", "열리는", "실행되는", "조합하는",
  "주장하는", "재구성하는", "조작하는", "찾는", "뽑는", "읽는", "쓰는", "잇는",
  "따라가면", "읽고도", "못", "안", "잘", "더", "덜", "가장", "매우", "바로", "직접",
  "연속", "뒤", "중", "전", "후", "및", "등", "수", "것", "때", "순간", "단락", "순수",
  "새", "약", "총", "각", "매", "단", "두", "세", "네", "한", "첫", "초", "저", "이", "그",
  "왜", "어떻게", "얼마나",
]);

const DANGLING_SUFFIX_REGEX =
  /(?:하는|되는|있는|없는|주는|받는|만드는|보여주는|이끄는|바꾸는|여는|막는|찾는|뽑는|잇는|따르는|걸친|잠복한|묵은|바꾼|내세운|풀린|된|적인|스러운|로운|하고|되고|이고|하며|되며|이며|지만|는데|해서|하여|고도|면서|으면|려면|도록|자마자|니까|에서|에게|으로|까지|부터|보다|처럼|마저|조차)$/;

const DANGLING_SINGLE_PARTICLE_REGEX = /[은는이가을를의에로와과및·,]$/;

export function hasDanglingKoreanEnding(text) {
  const clean = String(text || "").replace(/['"“”‘’)\]}>]+$/g, "").trim();
  if (!clean) return true;
  if (/[·,(\[<{—–-]$/.test(clean)) return true;

  const words = clean.split(/\s+/).filter(Boolean);
  const lastWord = words[words.length - 1] || "";
  if (!lastWord) return true;

  // Allow complete Korean question / finite verb endings (된다, 찾는다, 나온다, 독주다, 없다, 줄어들까?, 정상인가)
  if (/(?:다|까|냐|요|죠)[?!]?$/.test(lastWord)) return false;
  if (/[?]$/.test(lastWord)) return false;

  const stripped = lastWord.replace(/[?!.]+$/g, "");
  if (STANDALONE_DANGLING_WORDS.has(stripped)) return true;

  // Pure ASCII / numbers / model names are complete
  if (!/[가-힣]/.test(stripped)) return false;

  // Check explicit complete Korean noun whitelist (exact match or trailing 2-4 char compound match)
  if (COMPLETE_KOREAN_WORD_WHITELIST.has(stripped)) return false;
  for (const ok of COMPLETE_KOREAN_WORD_WHITELIST) {
    if (ok.length >= 2 && stripped.endsWith(ok)) return false;
  }

  if (DANGLING_SUFFIX_REGEX.test(stripped)) return true;

  // Trailing single-char adnominal/particle on a multi-syllable Korean word (e.g., 에이전트가, 리팩터링의, 고정된, 내세운)
  if (stripped.length >= 2 && DANGLING_SINGLE_PARTICLE_REGEX.test(stripped)) {
    return true;
  }
  if (stripped.length >= 2 && /[한인운]$/.test(stripped)) {
    return true;
  }
  // Single-syllable Korean trailing word that isn't a known complete noun (e.g., 못, 안, 뒤, 중, 새; 웜/앱/웹 are valid!)
  const VALID_SINGLE_SYLLABLE_NOUNS = new Set(["웜", "앱", "웹", "칩", "키", "탭", "팩", "맵", "툴", "봇", "망", "법", "값", "폭", "선", "차", "판", "팀", "원", "배", "건", "곳", "명", "개", "종", "점", "초", "분"]);
  if (stripped.length === 1 && /[가-힣]/.test(stripped) && !VALID_SINGLE_SYLLABLE_NOUNS.has(stripped)) {
    return true;
  }

  return false;
}

function parseTitleStructure(rawTitle) {
  let working = stripInlineBackticks(stripMarketingEmojis(String(rawTitle || "")))
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim();

  const tags = [];
  // Extract leading editorial bracket tags & channel prefixes ([후속], [후속·정정], Show HN:, Show GN:, Ask HN:)
  for (let i = 0; i < 3; i += 1) {
    const bracketMatch = working.match(/^\[([^\]]{1,18})\]\s*/);
    if (bracketMatch) {
      tags.push(bracketMatch[1].trim());
      working = working.slice(bracketMatch[0].length).trim();
      continue;
    }
    const channelMatch = working.match(/^(Show\s+(?:HN|GN)|Ask\s+(?:HN|GN)|Launch\s+(?:HN|GN))\s*[:：]?\s*/i);
    if (channelMatch) {
      const normalized = channelMatch[1].replace(/\s+/g, " ").trim();
      tags.push(normalized);
      working = working.slice(channelMatch[0].length).trim();
      continue;
    }
    break;
  }

  // Remove raw http(s) URLs so port colons never corrupt headline splitting or leak raw URLs
  // Remove noisy parenthetical codes & non-signed short spec parentheticals (CVE-..., arXiv:..., N.D. Cal., dualcoll, 40B 미만, 128GB, 1985)
  // Preserve signed percentage parentheticals like (-40~57%) or (+94%)
  const cleanedFull = working
    .replace(/\u2212/g, "-")
    .replace(/https?:\/\/[^\s]+/gi, " ")
    .replace(/\((?:CVE-[\w-]+|arXiv:[\w./-]+|ePrint[\s:]*[\w./-]+|GHSA-[\w-]+|CWE-\d+|RFC\s*\d+|N\.D\.\s*Cal\.|S\.D\.\s*N\.Y\.|dualcoll|HN[^)]*|GN[^)]*|Reddit[^)]*|19\d{2}|20\d{2})\)/gi, "")
    .replace(/\((?![+-]\d)[^)]{1,26}\)/g, "")
    .replace(/\s+([,.:：])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();

  // Split strong editorial separators: em-dash / en-dash / spaced hyphen first, then colon
  let left = cleanedFull;
  let right = "";
  let tailNote = "";

  const dashMatch = cleanedFull.match(/^(.*?)\s*(?:[—–]|\s-\s)\s*(.+)$/);
  if (dashMatch && dashMatch[1].trim().length >= 4 && dashMatch[2].trim().length >= 4) {
    left = dashMatch[1].trim();
    right = dashMatch[2].trim();

    // Handle "A: B — C" (e.g. "sori-mp3: C·FFI·unsafe 없는 순수 Rust MP3 코덱 — 모노 객관 지표...")
    const innerColon = left.match(/^([^:：]{2,36})[:：]\s*(.+)$/);
    if (innerColon && !/https?$/i.test(innerColon[1])) {
      tailNote = right;
      left = innerColon[1].trim();
      right = innerColon[2].trim();
    }
  } else {
    const colonMatch = cleanedFull.match(/^([^:：]{2,64})(?:：\s*|:\s+)(.+)$/);
    if (colonMatch && !/https?$/i.test(colonMatch[1]) && !/\b(?:arXiv|ePrint)$/i.test(colonMatch[1])) {
      left = colonMatch[1].trim();
      right = colonMatch[2].trim();
    }
  }

  return {
    tags,
    editorialTag: tags[0] || "",
    cleanedFull,
    left,
    right,
    tailNote,
  };
}

function cleanDisplayQuotes(text) {
  let out = String(text || "")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .trim();
  // Strip outer enclosing quotes around the whole string
  if (
    (out.startsWith('"') && out.endsWith('"')) ||
    (out.startsWith("'") && out.endsWith("'"))
  ) {
    out = out.slice(1, -1).trim();
  }
  // Remove decorative single/double quotes around multi-char phrases, keeping short literal tokens like 'md5'
  out = out.replace(/"([^"]{2,})"/g, "$1");
  out = out.replace(/'([^']{5,})'/g, "$1");
  return cleanUnbalancedDelimiters(out).replace(/\s{2,}/g, " ").trim();
}

function trimModelBrandToken(token) {
  let out = stripInlineBackticks(token)
    .replace(/['"“”‘’]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (out.length > 22) {
    out = out
      .replace(/-(?:Preview|Instruct|Chat|Base|Alpha|Beta|Release)(?:-[A-Za-z0-9.]+)?$/i, "")
      .replace(/-\d{4}$/, "")
      .trim();
  }
  return out;
}

function findNamedEntity(text) {
  const clean = String(text || "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  if (!clean) return "";

  // 1. Explicit rich multi-word / versioned brand, model, and project patterns
  const patterns = [
    /\b(Anthropic\s+Claude\s+Desktop)\b/i,
    /\b(Claude\s+Opus\s+[\d.]+)\b/i,
    /\b(Claude\s+Sonnet\s+[\d.]+)\b/i,
    /\b(Claude\s+Desktop)\b/i,
    /\b(Claude\s+Code)\b/i,
    /\b(Claude\s+Fable\s+[\d.]+)\b/i,
    /\b(Opus\s+[\d.]+·Sonnet\s+[\d.]+)\b/i,
    /\b(OpenAI\s+GPT-[\d.]+(?:\s+[A-Z][a-zA-Z]+)?)\b/,
    /\b(OpenAI\s+Skydive)\b/i,
    /\b(GPT-[\d.]+(?:\s+(?:Astra|Cyber|Pro|Mini|Turbo|Flash))?)\b/i,
    /\b(Gemini\s+[\d.]+(?:·[\d.]+)?\s*(?:Flash|Pro|Ultra|Hydrogen|Carbon)?)\b/i,
    /\b(Gemini\s+Titanium)\b/i,
    /\b(Mistral\s+[\d.]+(?:\s+[A-Za-z·]+)?)\b/i,
    /\b(DeepSeek-[A-Za-z0-9.]+)\b/i,
    /\b(Sony\s+PlayStation)\b/i,
    /\b(PlayStation\s*\d+)\b/i,
    /\b(Google\s+Cloud)\b/i,
    /\b(Google\s+DeepMind)\b/i,
    /\b(Apple\s+M\d+(?:\s+(?:Pro|Max|Ultra))?)\b/i,
    /\b(M\d+(?:\s+(?:Pro|Max|Ultra))?\s+(?:Mac(?:\s+\d+GB)?|Linux))\b/i,
    /\b(M\d+\s+(?:Pro|Max|Ultra))\b/i,
    /\b(Ansible\s+Galaxy)\b/i,
    /\b(OpenSSH\s+[\d.]+)\b/i,
    /\b(WhatsApp\s+Mac)\b/i,
    /\b(Epoch\s+AI)\b/i,
    /\b(TRACE\s+Act)\b/i,
    /\b(AI\s+Hulud)\b/i,
    /\b(Blood\s+Ouroboros)\b/i,
    /\b(Comfy\s+Tatami)\b/i,
    /\b(Computer,\s*Please)\b/i,
    /\b(Dirty\s+Wrap)\b/i,
    /\b(ConfusedTCP)\b/i,
    /\b(HackerRank)\b/i,
    /\b(PgBouncer)\b/i,
    /\b(SpannerCG)\b/i,
    /\b(Niri\s+[\d.]+)\b/i,
    /\b(Gleam\s+v?[\d.]+)\b/i,
    /\b(Dolphin\s+\d+)\b/i,
    /\b(Windows\s+(?:NT\s+)?[\d.]+)\b/i,
    /\b(Super\s+Mario\s+Bros\.?)\b/i,
    /\b(Alloy-\d+M)\b/i,
    /\b(Riemann-\d+K)\b/i,
    /\b(MD5·SHA-1)\b/i,
    /\b(SHA-\d+)\b/i,
    /\b(AB\s*\d+·SB\s*\d+)\b/i,
    /\b(GNU\s*프로젝트)/i,
    /\b(ARTEX)\b/,
    /\b(Troomi)\b/i,
    /\b(Unute)\b/i,
    /\b(Anubis)\b/i,
    /\b(TinyASR)\b/i,
    /\b(Chromium)\b/i,
    /\b(glibc)\b/,
    /\b(hotd0g)\b/i,
    /\b(Julia)\b/,
    /\b(PHP)\b/,
    /\b(OpenAI)\b/,
    /\b(Anthropic)\b/,
    /\b(Google)\b/,
    /\b(Nvidia|NVIDIA)\b/,
  ];

  // Find the earliest-occurring named entity in text so "GPT-6.3 Astra, Claude Fable 5.2에..." picks GPT-6.3 Astra
  let bestMatch = null;
  for (const pat of patterns) {
    const m = clean.match(pat);
    if (m && typeof m.index === "number") {
      if (
        !bestMatch ||
        m.index < bestMatch.index ||
        (m.index === bestMatch.index && m[1].length > bestMatch.text.length)
      ) {
        bestMatch = { index: m.index, text: m[1] };
      }
    }
  }
  if (bestMatch) {
    let picked = trimModelBrandToken(bestMatch.text);
    if (picked === "Google DeepMind") picked = "DeepMind";
    if (picked === "Anthropic Claude Desktop") picked = "Claude Desktop";
    if (picked === "Opus 5.6·Sonnet 5.6") picked = "Opus 5.6 · Sonnet 5.6";
    return picked;
  }

  // 2. Quoted lowercase/hyphenated project names (e.g. 'sori-mp3', 'cargo-msrv-floor', 'picgrep', 'pipden')
  for (const m of clean.matchAll(/'([a-zA-Z0-9][a-zA-Z0-9._-]{2,24})'/g)) {
    const candidate = trimModelBrandToken(m[1]);
    if (
      candidate.length >= 3 &&
      !GENERIC_ACRONYM_SKIP.has(candidate) &&
      !/^(?:md5|dcbf|read|write|edit|mozilla|nixpkgs)$/i.test(candidate)
    ) {
      return candidate;
    }
  }

  // 3. General capitalized English brand/product token (skipping generic acronyms, community scores & metric units)
  for (const m of clean.matchAll(
    /\b([A-Z][A-Za-z0-9.+-]*(?:\s+[A-Z0-9][A-Za-z0-9.+-]*){0,1})\b/g
  )) {
    const candidate = trimModelBrandToken(m[1]);
    if (
      candidate.length >= 3 &&
      candidate.length <= 20 &&
      !GENERIC_ACRONYM_SKIP.has(candidate) &&
      !/^(?:HN|GN|Reddit|AI|ML|API|GPU|CPU|RAM|LLM)\s+\d/i.test(candidate) &&
      !/^\d+(?:[.,]\d+)?(?:GB|MB|KB|TB|MiB|GiB|W|M|K|B)$/i.test(candidate)
    ) {
      return candidate;
    }
  }

  return "";
}

function extractSubjectAndLeadIn(parsed, item) {
  const { editorialTag, left, right, cleanedFull } = parsed;
  const oneLiner = stripInlineBackticks(stripMarketingEmojis(String(item.oneLiner || "")));

  let entity = findNamedEntity(left);
  let entitySource = entity ? "left" : "";

  if (!entity && right) {
    entity = findNamedEntity(right);
    if (entity) entitySource = "right";
  }
  if (!entity && oneLiner) {
    const sanitizedOneLiner = oneLiner.replace(
      /(?:^|[\s([,])(?:HN|GN|Hacker\s+News|GeekNews|Reddit|레딧)\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\s*(?:[KMBkmb]|점|표|업보트|추천)?/gi,
      " "
    );
    const oneEntity = findNamedEntity(sanitizedOneLiner);
    if (oneEntity) {
      entity = oneEntity;
      entitySource = "oneLiner";
      if (oneEntity === "Google Cloud" && /\bSpannerCG\b/.test(oneLiner)) {
        entity = "Google Cloud · SpannerCG";
      }
    }
  }

  // Enrich short/generic entities with crisp domain context
  let subject = entity;
  if (subject === "glibc") {
    subject = "glibc 취약점";
  } else if (subject === "PHP") {
    subject = "PHP 보안 패치";
  } else if (subject === "Google" && /Gemini\s*4/i.test(right)) {
    subject = "Google · Gemini 4";
  } else if (subject === "Google" && /Gemini\s+Titanium/i.test(cleanedFull)) {
    subject = "Google Gemini Titanium";
  } else if (subject === "OpenAI" && /빌\s*추측/.test(cleanedFull)) {
    subject = "OpenAI · 빌 추측";
  } else if (subject === "ConfusedTCP") {
    subject = "Linux 커널 · ConfusedTCP";
  } else if (subject === "Dirty Wrap") {
    subject = "Linux 커널 · Dirty Wrap";
  } else if (subject === "hotd0g") {
    subject = "iOS 제로데이 · hotd0g";
  } else if (subject === "MD5·SHA-1") {
    subject = "MD5·SHA-1 충돌";
  } else if (subject === "AB 853·SB 1000") {
    subject = "캘리포니아 AB 853·SB 1000";
  } else if (subject === "Chromium" && /F-Droid/i.test(cleanedFull)) {
    subject = "Chromium · F-Droid";
  } else if (subject === "Niri 26.12") {
    subject = "Wayland · Niri 26.12";
  } else if (subject === "PlayStation 2" && /Windows\s+NT/i.test(cleanedFull)) {
    subject = "PS2 · Windows NT 4.0";
  } else if (subject === "Epoch AI" && /분석/.test(left)) {
    subject = "Epoch AI 분석";
  } else if (subject === "WhatsApp Mac" && /역공학/.test(left)) {
    subject = "WhatsApp Mac 역공학";
  } else if (subject === "TRACE Act" && /OpenFace/i.test(cleanedFull)) {
    subject = "TRACE Act · OpenFace";
  } else if (subject === "M4 Max" && /Linux/i.test(cleanedFull)) {
    subject = "M4 Max Linux";
  } else if (subject === "Google Cloud" && /\bSpannerCG\b/.test(oneLiner)) {
    subject = "Google Cloud · SpannerCG";
  }

  // Korean topical subject fallback when no English brand exists
  if (!subject) {
    if (/오픈AI/.test(cleanedFull)) {
      subject = "오픈AI";
    } else if (/애플\s*M\d+/.test(cleanedFull)) {
      const m = cleanedFull.match(/(애플\s*M\d+)/);
      subject = m ? m[1] : "애플";
    } else if (/PQC/.test(cleanedFull) && /미\s*5개\s*기관/.test(cleanedFull)) {
      subject = "미 5개 기관 · PQC";
    } else if (/과기정통부/.test(cleanedFull) && /프론티어\s*AI/.test(cleanedFull)) {
      subject = "과기정통부 · 프론티어 AI";
    } else if (/브렌던\s*그레그/.test(cleanedFull)) {
      subject = "브렌던 그레그";
    } else if (/소프트웨어/.test(cleanedFull) && /보안/.test(cleanedFull) && /양극화/.test(cleanedFull)) {
      subject = "2026 SaaS vs 보안";
    } else if (/대중\s*반발/.test(cleanedFull) && /AI/.test(cleanedFull)) {
      subject = "2027 AI 대중 반발";
    } else if (/추상화\s*계층/.test(cleanedFull) && /에이전트/.test(cleanedFull)) {
      subject = "AI 에이전트 아키텍처";
    } else if (/대장암/.test(cleanedFull)) {
      subject = "대장암 AI 검증";
    } else if (/Bash/.test(cleanedFull) && /에이전트/.test(cleanedFull)) {
      subject = "Bash 코딩 에이전트";
    } else if (/인간\s*엔지니어/.test(cleanedFull)) {
      subject = "인간 엔지니어";
    } else if (/생물학/.test(cleanedFull) && /교훈/.test(cleanedFull)) {
      subject = "생물학 · AI 연구";
    } else if (/프론티어\s*AI/.test(cleanedFull)) {
      subject = "프론티어 AI";
    } else {
      const catMeta = CATEGORY_META[item.category] || CATEGORY_META["ai-models"];
      subject = catMeta.ko;
    }
  }

  // Surface meaningful stripped prefix tags (후속, Show GN, Show HN, 단독, 속보) subtly in leadIn eyebrow
  let leadIn = subject;
  if (editorialTag && !leadIn.includes(editorialTag)) {
    const shortTag = editorialTag === "후속·정정" ? "후속·정정" : editorialTag;
    const combined = `${shortTag} · ${subject}`;
    leadIn = combined.length <= 26 ? combined : subject;
  }

  // Short subject for slide02/05/06 labels (<= 14 chars at word boundary, no editorial tag prefix)
  const rawShort = (entity || subject.split("·")[0] || subject)
    .replace(/^(?:후속|후속·정정|속보|단독|공식|정정|Show\s+(?:HN|GN)|Ask\s+HN)\s*·?\s*/i, "")
    .trim();
  const shortSubject =
    rawShort.length <= 14
      ? rawShort
      : compactPhrase(rawShort, { maxChars: 14, maxWords: 2, fallback: rawShort.split(/\s+/)[0] || "핵심 이슈" });

  return {
    entity,
    entitySource,
    subject,
    shortSubject: shortSubject || "핵심 이슈",
    leadIn,
  };
}

function isBareLeadLabel(left, entity) {
  const clean = cleanDisplayQuotes(left).replace(/['"]/g, "").trim();
  if (!clean) return true;

  // Strip the detected entity and common punctuation/connectors to see if real news content remains
  let residual = clean;
  if (entity) {
    const escaped = entity.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    residual = residual.replace(new RegExp(escaped, "gi"), " ");
  }
  residual = residual
    .replace(/\b[A-Za-z][A-Za-z0-9._+-]*(?:\s+v?[\d.]+)?\b/g, " ")
    .replace(/\b\d+(?:GB|MB|TB|KB)/gi, " ")
    .replace(/[\d.,·~/-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const koreanOnly = residual.replace(/[^가-힣]/g, "");
  if (koreanOnly.length <= 3) return true;

  const META_LABEL_PATTERN =
    /^(?:의|가|이|은|는|에서|로|과|와|정식|공식|새|새로운|오픈소스|오픈웨이트|보안|전용|로컬|코딩|추론|일반|쓸|만한|내일|긴급|후속|컴포지터|커널|모델|프로젝트|프레임워크|클라이언트|브라우저|터미널|도구|라이브러리|언어|공개|출시|발표|분석|역공학|실측|프리뷰|소개|업데이트|발효|성명|등재|보고서|해부|논란|캐시|원본|캘리포니아|미|개|기관|\s)+$/;

  if (META_LABEL_PATTERN.test(residual)) {
    return true;
  }

  return false;
}

function stripLeadingSubjectFromHeadline(text, entity, subject) {
  const baseCandidates = [entity, subject]
    .filter((s) => s && s.length >= 2)
    .sort((a, b) => b.length - a.length);

  // Also expand with common company prefixes like "Anthropic Claude Desktop", "OpenAI GPT-6.3 Astra", "Google Gemini Titanium"
  const candidates = [];
  for (const name of baseCandidates) {
    candidates.push(`Anthropic ${name}`);
    candidates.push(`OpenAI ${name}`);
    candidates.push(`Google ${name}`);
    candidates.push(`Meta ${name}`);
    candidates.push(name);
    // Also match middle-dot variant ("Opus 5.6 · Sonnet 5.6" -> "Opus 5.6·Sonnet 5.6")
    if (name.includes(" · ")) {
      candidates.push(name.replace(/ · /g, "·"));
    }
  }

  for (const name of candidates) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`^${escaped}(?:\\s*,\\s*|의\\s+|\\s+)`, "i");
    const m = text.match(re);
    if (m) {
      const rest = text.slice(m[0].length).trim();
      if (
        rest.length >= 11 &&
        !/^(?:은|는|이|가|을|를|에|에서|으로|로|와|과|의)\b/.test(rest) &&
        !hasDanglingKoreanEnding(rest)
      ) {
        return rest;
      }
    }
  }
  return text;
}

function stripEmbeddedSubjectIfLong(text, entity, subject, maxChars) {
  if (text.length <= maxChars) return text;
  const targets = [entity, subject?.split("·")[1]?.trim()]
    .filter((s) => s && s.length >= 5)
    .sort((a, b) => b.length - a.length);

  for (const target of targets) {
    const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\s+${escaped}(?:의)?\\s+`, "i");
    if (re.test(text)) {
      const reduced = text.replace(re, " ").replace(/\s{2,}/g, " ").trim();
      if (reduced.length >= 14 && !hasDanglingKoreanEnding(reduced)) {
        return reduced;
      }
    }
  }
  return text;
}

const NEWS_EVENT_PREDICATE_REGEX =
  /(?:공개|출시|발표|발견|논란|위기|침해|유출|전환|금지|선언|수정|추격|등장|감염|돌파|달성|차단|추가|경고|권고|확산|의결|도입|연장|도약|폭발|제기|등재|부팅|수집|주의|경쟁|위협|노출|패치|취약점|개선|실증|불가|가능|원인|한계|이유|코덱|분석기|서버|웜|세트|다|까|냐|인가|독주다|미스터리|tok\/s)[?!]?$/i;

function condenseKoreanHeadline(rawText, { entity, subject, maxChars = 35 } = {}) {
  let text = cleanDisplayQuotes(sanitizeDirectKorean(rawText));
  if (!text) return "";

  // 1. Deduplicate leading subject already surfaced in leadIn eyebrow
  text = stripLeadingSubjectFromHeadline(text, entity, subject);

  // 2. If there is an ellipsis (…) separating a main clause from secondary breakdown, evaluate both
  if (text.includes("…")) {
    const [firstPart, secondPart] = text.split("…").map((s) => s.trim());
    if (
      firstPart &&
      firstPart.length >= 12 &&
      firstPart.length <= maxChars &&
      NEWS_EVENT_PREDICATE_REGEX.test(firstPart) &&
      !hasDanglingKoreanEnding(firstPart) &&
      text.length > maxChars + 2
    ) {
      text = firstPart;
    } else if (secondPart) {
      text = `${firstPart}, ${secondPart}`.replace(/,\s*$/, "").trim();
    }
  }

  // 3. Lossless Korean filler compression BEFORE embedded-subject stripping (keeps brand names intact when tightening suffices!)
  const applyGentleTightening = (s) =>
    s
      .replace(/\b(?:Apache\s+2\.0|GPL-3\.0|MIT|BSD)\s+/gi, "")
      .replace(/오픈웨이트\s+(?=LoRA|모델)/g, "")
      .replace(/무료·오픈소스\s+(?:이미지·영상·오디오\s+)?/g, "오픈소스 ")
      .replace(/증명을\s+주장하는\s+/g, "증명 ")
      .replace(/^상금\s+(?=\d)/, "")
      .replace(/^바닐라\s+/, "")
      .replace(/^표면\s+(?=사진)/, "")
      .replace(/코드를\s+공개$/g, "코드 공개")
      .replace(/접근\s+권한/g, "권한")
      .replace(/조항\s+추가$/g, "추가")
      .replace(/공식\s+저장소/g, "저장소")
      .replace(/프론티어\s+평균\s+/g, "프론티어 ")
      .replace(/(\d+(?:\.\d+)?개월)\s+뒤\s+추격/g, "$1 차 추격")
      .replace(/Splash\s*\+\s*/i, "")
      .replace(/Qwen3\.6-35B-A3B/i, "Qwen3.6")
      .replace(/,\s*단\s+/g, ", ")
      .replace(/호출\s+관계를\s+따라가면/g, "호출 관계 따라가면")
      .replace(/Mac을\s+실시간/g, "Mac 실시간")
      .replace(/재질\s+맵을\s+뽑는/g, "재질 맵 뽑는")
      .replace(/\s+LoRA\s+세트$/g, " LoRA")
      .replace(/토렌트로\s+먼저\s+풀린/g, "토렌트 선공개")
      .replace(/오픈\s+웨이트/g, "오픈웨이트")
      .replace(/한\s+작업을\s+붙잡는/g, "작업 붙잡는")
      .replace(/과제당\s+비용은\s+/g, "비용은 ")
      .replace(/같은\s+토큰\s+단가에도\s+/g, "같은 단가에도 ")
      .replace(/작업\s+비용은\s+달라진다/g, "작업 비용 달라진다")
      .replace(/\s{2,}/g, " ")
      .trim();

  if (text.length > maxChars - 2) {
    const tightened = applyGentleTightening(text);
    if (tightened.length <= maxChars && !hasDanglingKoreanEnding(tightened)) {
      return tightened;
    }
    if (tightened.length < text.length) {
      text = tightened;
    }
  }

  // 4. Remove embedded duplicate subject when headline is still too long
  text = stripEmbeddedSubjectIfLong(text, entity, subject, maxChars);

  if (text.length <= maxChars && !hasDanglingKoreanEnding(text)) {
    return text;
  }

  // 5. Multi-clause comma split: ONLY pick first part if it actually contains a news event/predicate (NOT a mere subject setup!)
  if (text.length > maxChars && text.includes(",")) {
    const commaParts = text.split(",").map((s) => s.trim()).filter(Boolean);
    const first = commaParts[0] || "";
    const last = commaParts[commaParts.length - 1] || "";

    const firstHasEvent = NEWS_EVENT_PREDICATE_REGEX.test(first);
    const lastHasEvent = NEWS_EVENT_PREDICATE_REGEX.test(last);

    if (
      firstHasEvent &&
      first.length >= 13 &&
      first.length <= maxChars &&
      !hasDanglingKoreanEnding(first)
    ) {
      return first;
    }
    if (
      lastHasEvent &&
      last.length >= 13 &&
      last.length <= maxChars &&
      !hasDanglingKoreanEnding(last)
    ) {
      return last;
    }
    if (!firstHasEvent && lastHasEvent && last.length > maxChars) {
      return condenseKoreanHeadline(last, { entity, subject, maxChars });
    }
  }

  // 6. Middle-dot (·) list compression:
  //    - For 3+ item lists (dotCount >= 2), build from the END where the Korean predicate lives.
  //    - For 2-part middle-dot headlines (dotCount === 1), if the second half is a rich self-contained clause (>= 16 chars), use it;
  //      otherwise if the text has "A와 <ForeignName>·B" (e.g. "집단소송 제기와 Glistening Summit·데이터 보전 요청 확산"), omit the parenthetical codename!
  const dotCount = (text.match(/·/g) || []).length;
  if (text.length > maxChars && dotCount >= 2) {
    const segs = text.split("·").map((s) => s.trim()).filter(Boolean);
    const kept = [segs[segs.length - 1]];
    for (let i = segs.length - 2; i >= 0; i -= 1) {
      const candidate = `${segs[i]}·${kept.join("·")}`;
      if (candidate.length <= maxChars) {
        kept.unshift(segs[i]);
      } else {
        break;
      }
    }
    const joined = kept.join("·").trim();
    if (joined.length >= 12 && joined.length <= maxChars && !hasDanglingKoreanEnding(joined)) {
      return joined;
    }
  } else if (text.length > maxChars && dotCount === 1) {
    const [, segB] = text.split("·").map((s) => s.trim());
    // Pattern: "<Korean event>와 <English codename>·<Korean event>" -> drop the middle English codename!
    const strippedCodename = text.replace(/\s+[A-Z][A-Za-z0-9]+(?:\s+[A-Z][A-Za-z0-9]+)?·/, " ").trim();
    if (
      strippedCodename !== text &&
      strippedCodename.length >= 12 &&
      strippedCodename.length <= maxChars &&
      !hasDanglingKoreanEnding(strippedCodename)
    ) {
      return strippedCodename;
    }
    if (segB && segB.length >= 16 && segB.length <= maxChars && !hasDanglingKoreanEnding(segB)) {
      return segB;
    }
  }

  // 7. Korean adnominal head-noun extraction: for long "<complex modifier> ~하는/조합하는/재구성하는/찾는/뽑는 <Head Noun>",
  //    prefer starting right after a clean clause boundary or right after the adnominal verb (NEVER mid-phrase!)
  if (text.length > maxChars) {
    const boundaryRegex = /(?:없이|으로|에서|까지|부터|뒤에|숨은|비콘으로|읽고도|툴체인\s+없이)\s+/g;
    let m;
    const starts = [];
    while ((m = boundaryRegex.exec(text)) !== null) {
      starts.push(m.index + m[0].length);
    }
    for (const pos of starts) {
      const candidate = text.slice(pos).trim();
      if (
        candidate.length >= 14 &&
        candidate.length <= maxChars &&
        !hasDanglingKoreanEnding(candidate)
      ) {
        return candidate;
      }
    }

    const adnomRegex = /(?:조합하는|재구성하는|실행되는|주장하는|조작하는|찾는|뽑는)\s+/g;
    while ((m = adnomRegex.exec(text)) !== null) {
      const headPhrase = text.slice(m.index + m[0].length).trim();
      if (
        headPhrase.length >= 12 &&
        headPhrase.length <= maxChars &&
        !hasDanglingKoreanEnding(headPhrase)
      ) {
        return headPhrase;
      }
    }
  }

  // 8. Safe boundary suffix slice (never split after a bare number, middle-dot, or compound prefix)
  if (text.length > maxChars) {
    const words = text.split(/\s+/).filter(Boolean);
    for (let start = 1; start < words.length; start += 1) {
      const prevWord = words[start - 1] || "";
      const firstWord = words[start] || "";
      if (/\d/.test(prevWord) && /^(?:달러|유로|원|억|만|배|%|개|건|곳|명|시간|개월|년|일|언어를|파라미터|파라미터급|넘게)/.test(firstWord)) {
        continue;
      }
      if (/^(?:하루|단락|공개|프론티어|사적|표면|듀얼스택|무료|집단소송)$/.test(prevWord)) {
        continue;
      }
      if (/(?:로|으로)$/.test(prevWord) && /^(?:먼저|바로|직접)/.test(firstWord)) {
        continue;
      }
      if (/^(?:및|와|과|등|단|또|더|못|안|의|을|를|이|가|은|는|넘게|평가로|모드와|요청|확산|AI|API|3\.6|읽고도|제기와|기반|먼저)/.test(firstWord)) {
        continue;
      }
      const candidate = words.slice(start).join(" ").trim();
      if (candidate.length > maxChars) continue;
      if (candidate.length < 12) break;
      if (!hasDanglingKoreanEnding(candidate)) {
        return candidate;
      }
    }
  }

  // 9. Prefix fallback with strict anti-dangling rollback
  if (text.length > maxChars) {
    const words = text.split(/\s+/).filter(Boolean);
    const picked = [];
    for (const w of words) {
      const next = picked.length === 0 ? w : `${picked.join(" ")} ${w}`;
      if (next.length > maxChars) break;
      picked.push(w);
    }
    while (picked.length > 1 && hasDanglingKoreanEnding(picked.join(" "))) {
      picked.pop();
    }
    const candidate = picked.join(" ").replace(/[,:·—–-]+$/, "").trim();
    if (candidate.length >= 8 && !hasDanglingKoreanEnding(candidate)) {
      return candidate;
    }
  }

  return text;
}

function splitBalancedTwoLines(headline) {
  const clean = String(headline || "").replace(/\s+/g, " ").trim();
  const words = clean.split(" ").filter(Boolean);

  if (words.length <= 1) {
    if (clean.includes("·")) {
      const parts = clean.split("·");
      const mid = Math.ceil(parts.length / 2);
      return [parts.slice(0, mid).join("·"), parts.slice(mid).join("·")];
    }
    return [clean, ""];
  }

  if (words.length === 2) {
    return [words[0], words[1]];
  }

  const totalLen = clean.length;
  let bestIdx = 1;
  let bestScore = Infinity;

  for (let i = 1; i < words.length; i += 1) {
    const line1 = words.slice(0, i).join(" ");
    const line2 = words.slice(i).join(" ");
    const l1 = line1.length;
    const l2 = line2.length;

    let score = Math.abs(l1 - l2);

    if (l1 > 17) score += (l1 - 17) * 5;
    if (l2 > 17) score += (l2 - 17) * 5;
    if (l1 < 5) score += 10;
    if (l2 < 5) score += 10;

    const firstWord2 = words[i];
    const lastWord1 = words[i - 1];

    // Never break numeric/compound units across lines ("4조 | 6,450억", "100건 | 이상", "Claude Fable | 5.2에", "퍼시스턴트 | 모드와")
    if (/\d조$/.test(lastWord1) && /^\d/.test(firstWord2)) score += 25;
    if (/\d+건$/.test(lastWord1) && /^(?:이상|미만)/.test(firstWord2)) score += 18;
    if (/^[A-Za-z]+$/.test(lastWord1) && /^\d+(?:\.\d+)?[에의은는이가을를]?$/.test(firstWord2)) score += 18;
    if (/^(?:퍼시스턴트|오픈|상위|로컬|전체)$/.test(lastWord1)) score += 10;

    if (/^(?:등|중|수|및|후|전|뒤|이상|미만|가능|불가|논란|발견|공개|출시)$/.test(firstWord2) && words.length - i === 1) {
      score += 8;
    }

    if (/[,…]$/.test(lastWord1)) {
      score -= 8;
    } else if (/(?:와|과|에|에서|으로|로|은|는|이|가|없는|있는|하는|되는|묵은|위한|따른|통한|만에|전까지|제보와)$/.test(lastWord1)) {
      score -= 3;
    }

    const ratio = l1 / Math.max(1, totalLen);
    if (ratio < 0.28 || ratio > 0.72) score += 6;

    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  return [words.slice(0, bestIdx).join(" "), words.slice(bestIdx).join(" ")];
}

function isMeaningfulStatMetric(metricObj, fullContext) {
  const token = metricObj?.token || "";
  if (!token || token.length > 14) return false;
  // Ban community scores, trivial counts, and durations (3개월, 36시간, 30분, 21시간, 25~31초)
  if (/^[\d,]+(?:점|표)$/.test(token)) return false;
  if (/^1(?:좌|표|인|회)$/.test(token)) return false;
  if (/(?:개월|시간|분|초|년|일)$/.test(token)) return false;
  if (/^\d+\/\d+$/.test(token) && !/비용|토큰|절감|축소/.test(fullContext)) return false;
  if (/^[+-]?[0-3](?:\.\d+)?%$/.test(token) && !/^[+-]\d{2,}%$/.test(token)) return false;
  if (/^[0-9]FPS$/i.test(token)) return false;
  if (/^\d+(?:[.,]\d+)?만$/.test(token) && !/토큰|패키지|사용자|달러|유로|원|건|줄|명|RPS|호출/.test(metricObj.context || fullContext)) {
    return false;
  }
  return true;
}

function rankMetricImpact(token, isBeforeTransition = false) {
  const transitionPenalty = isBeforeTransition ? -2 : 0;
  if (/tok\/s/i.test(token)) return 8 + transitionPenalty;
  if (/조원/.test(token)) return 7 + transitionPenalty;
  if (/[+-]\d{2,}%/.test(token)) return 6 + transitionPenalty;
  if (/배$/.test(token)) return 5 + transitionPenalty;
  if (/%/.test(token)) return 5 + transitionPenalty;
  if (/유로|달러|\$|원/.test(token)) return 5 + transitionPenalty;
  if (/W$|ms$|RPS|FPS/i.test(token)) return 4 + transitionPenalty;
  if (/분의/.test(token)) return 4 + transitionPenalty;
  if (/조P$/.test(token)) return 3 + transitionPenalty;
  if (/만|억/.test(token)) return 3 + transitionPenalty;
  if (/GB|TB|MB|KB|MiB|GiB|KiB|[MBK]$/.test(token)) return 3 + transitionPenalty;
  return 1 + transitionPenalty;
}

function pickBestShortMetric(titleMetrics, oneLinerMetrics, fullContext = "") {
  const filterValid = (list) =>
    list.filter((m) => isMeaningfulStatMetric(m, fullContext));

  const titlePool = filterValid(titleMetrics).sort(
    (a, b) =>
      rankMetricImpact(b.token, b.isBeforeTransition) -
      rankMetricImpact(a.token, a.isBeforeTransition)
  );
  if (titlePool[0]) return titlePool[0];

  const oneLinerPool = filterValid(oneLinerMetrics).sort(
    (a, b) =>
      rankMetricImpact(b.token, b.isBeforeTransition) -
      rankMetricImpact(a.token, a.isBeforeTransition)
  );
  return oneLinerPool[0] || null;
}

function normalizeVerbatimCoverKicker(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/\r\n?/g, " ")
    .replace(/\n+/g, " ")
    .replace(/`/g, "")
    .trim();
}

function normalizeVerbatimCoverHeadline(raw) {
  if (typeof raw !== "string") return null;
  const lines = raw
    .replace(/\r\n?/g, "\n")
    .replace(/`/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 2);
  return lines.length > 0 ? lines : null;
}

export function extractHeadlineHook(item, titleOnlyMetrics = [], oneLinerMetrics = [], allMetrics = []) {
  const rawTitle = String(item.title || "");
  const oneLiner = String(item.oneLiner || "");
  const parsed = parseTitleStructure(rawTitle);
  const { entity, subject, shortSubject, leadIn: derivedLeadIn } = extractSubjectAndLeadIn(parsed, item);

  const fullContext = `${rawTitle} ${oneLiner}`;
  const bestMetric = pickBestShortMetric(titleOnlyMetrics, oneLinerMetrics, fullContext);
  const fallbackMetric =
    bestMetric ||
    pickBestShortMetric(
      [],
      allMetrics.filter((m) => !/^[0-3](?:\.\d+)?%$/.test(m.token)),
      fullContext
    );

  // Tier 1: Explicit editorial coverKicker / coverHeadline render VERBATIM (zero rewriting, zero splitting, zero fabricated 2nd line)
  const explicitKicker = normalizeVerbatimCoverKicker(item.coverKicker);
  const explicitLines = normalizeVerbatimCoverHeadline(item.coverHeadline);
  const leadIn = explicitKicker || derivedLeadIn;

  if (explicitLines) {
    const powerHook = explicitLines.join("\n");
    const accentHighlight = explicitLines.length > 1 ? explicitLines[1] : "";
    return {
      leadIn,
      powerHook,
      accentHighlight,
      subject: shortSubject,
      fullSubject: subject,
      editorialTag: parsed.editorialTag,
      heroMetric: bestMetric?.token || fallbackMetric?.token || null,
      headlineMetric: bestMetric?.token || null,
    };
  }

  const { left, right, cleanedFull } = parsed;
  const bareLeft = Boolean(right) && isBareLeadLabel(left, entity);

  let coreCandidate = "";
  if (bareLeft) {
    coreCandidate = right;
  } else if (left) {
    coreCandidate = left;

    const strippedLeft = stripLeadingSubjectFromHeadline(cleanDisplayQuotes(left), entity, subject);
    if (
      right &&
      ((strippedLeft.length <= 16 && /(?:성명\s*발표|원본\s*공개|긴급\s*공개|충돌\s*실증)$/.test(strippedLeft)) ||
        strippedLeft.length <= 11)
    ) {
      coreCandidate = right;
    }
  } else {
    coreCandidate = cleanedFull;
  }

  const minAcceptableLen = bareLeft || cleanedFull.length <= 12 ? 6 : 10;
  let headline = condenseKoreanHeadline(coreCandidate, {
    entity,
    subject,
    maxChars: 37,
  });

  if (headline.length < minAcceptableLen || hasDanglingKoreanEnding(headline)) {
    const fallbackPool = [
      bareLeft ? `${left} ${right}` : right,
      cleanedFull.replace(/[:：]\s+/g, " "),
      sanitizeDirectKorean(oneLiner),
    ].filter(Boolean);
    for (const fb of fallbackPool) {
      const next = condenseKoreanHeadline(fb, { entity, subject, maxChars: 37 });
      if (next.length >= minAcceptableLen && !hasDanglingKoreanEnding(next)) {
        headline = next;
        break;
      }
    }
  }

  for (const banned of BANNED_HEADLINE_FILLERS) {
    if (headline.includes(banned)) {
      headline = headline.replaceAll(banned, "").replace(/\s{2,}/g, " ").trim();
    }
  }

  let [line1, line2] = splitBalancedTwoLines(headline);
  if (!line2) {
    line2 = line1;
    line1 = shortSubject;
  }

  if (line1.replace(/\s+/g, "") === line2.replace(/\s+/g, "")) {
    const alt = condenseKoreanHeadline(sanitizeDirectKorean(oneLiner || cleanedFull), {
      entity,
      subject,
      maxChars: 24,
    });
    if (alt && alt !== line1) {
      line2 = alt;
    }
  }

  const powerHook = `${line1}\n${line2}`;
  const accentHighlight = line2;

  return {
    leadIn,
    powerHook,
    accentHighlight,
    subject: shortSubject,
    fullSubject: subject,
    editorialTag: parsed.editorialTag,
    heroMetric: bestMetric?.token || fallbackMetric?.token || null,
    headlineMetric: bestMetric?.token || null,
  };
}

function describeMetricUnit(token, contextText, safeSubject) {
  const ctx = `${contextText || ""}`;
  const labelOnly = (noun) => {
    const withSubj = `${safeSubject} ${noun}`;
    return withSubj.length <= 17 ? withSubj : noun;
  };

  if (/tok\/s/i.test(token)) return labelOnly("추론 속도");
  if (/조원/.test(token)) {
    return /출자|투자|펀드|예산/.test(ctx) ? "정부·민간 출자 규모" : labelOnly("투자 규모");
  }
  if (/조P$/.test(token)) return "모델 파라미터 규모";
  if (/상금/.test(ctx) && /달러|유로|\$|원/.test(token)) return "난제 증명 상금";
  if (/유로|달러|\$|원/.test(token)) {
    return /예산|학습/.test(ctx) ? labelOnly("학습 예산") : labelOnly("과제당 비용");
  }
  if (/배/.test(token)) {
    if (/느려|지연|하락|악화/.test(ctx)) return labelOnly("연산 지연");
    if (/단가|가격|요금|비용/.test(ctx)) return "유료 API 단가 변동";
    if (/배터리/.test(ctx)) return labelOnly("배터리 연장");
    if (/수학|증명/.test(ctx)) return labelOnly("증명 성능");
    if (/언어|기록|콰인/.test(ctx)) return "콰인 릴레이 기록";
    return labelOnly("성능 배수");
  }
  if (/분의/.test(token) || /^\d+\/\d+$/.test(token)) {
    return /비용|단가/.test(ctx) ? "과제당 비용 비중" : labelOnly("압축 비율");
  }
  if (/%/.test(token)) {
    if (/특이도/.test(ctx)) return "실측 특이도";
    if (/통과|성공/.test(ctx)) return labelOnly("통과율");
    if (/절감|감소|축소/.test(ctx)) return labelOnly("절감률");
    if (/보안|SaaS|IGV|상승|하락/.test(ctx)) return "연간 수익률 격차";
    return labelOnly("실측 비율");
  }
  if (/W$/i.test(token)) return labelOnly("유휴 전력");
  if (/ms$/i.test(token)) return labelOnly("응답 지연");
  if (/RPS|FPS/i.test(token)) return labelOnly("처리 성능");
  if (/GB|TB|MB|KB|MiB|GiB|KiB/i.test(token)) {
    if (/SSD|쓰기/.test(ctx)) return "일일 SSD 쓰기량";
    if (/RAM|메모리/.test(ctx)) return labelOnly("메모리 용량");
    if (/악성|웜|바이너리/.test(ctx)) return "악성 페이로드 크기";
    return labelOnly("용량 스펙");
  }
  if (/[MBK]$/.test(token)) {
    return /파라미터|모델|미만|오픈/.test(ctx) ? labelOnly("모델 규모") : labelOnly("용량 스펙");
  }
  if (/만|억/.test(token)) {
    if (/토큰|컨텍스트/.test(ctx)) return "최대 컨텍스트";
    if (/패키지/.test(ctx)) return "지원 패키지 규모";
    if (/규제|발효|법안|금지|호스팅/.test(ctx) && /사용자|명/.test(ctx)) return "규제 적용 기준";
    if (/사용자|명/.test(ctx)) return "지원 사용자 규모";
    return labelOnly("처리 규모");
  }
  return labelOnly("실측 데이터");
}

function choosePrimaryStat(item, titleOnlyMetrics, oneLinerMetrics, score, subject) {
  const fullContext = `${item.title || ""} ${item.oneLiner || ""}`;
  const candidate = pickBestShortMetric(titleOnlyMetrics, oneLinerMetrics, fullContext);
  const safeSubject = subject && !/^[:：]/.test(subject) ? subject : "시그널";

  if (candidate && candidate.token.length <= 12) {
    const rawUnit = describeMetricUnit(
      candidate.token,
      `${candidate.context || ""} ${fullContext}`,
      safeSubject
    );
    return {
      stat: candidate.token,
      unit: compactPhrase(rawUnit, { maxChars: 18, maxWords: 4, fallback: "실측 데이터" }),
    };
  }

  return {
    stat: `${Number(item.importanceScore) || score.totalScore}점`,
    unit: "TREND RADAR 중요도",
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
  const { leadIn, powerHook, accentHighlight, subject, editorialTag, heroMetric } = extractHeadlineHook(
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
      metric: `${importancePct}점`,
    },
    {
      num: "02",
      title: "반론 대조",
      metric: `${Math.max(1, Number(item.crossSourceCount) || 1)}채널`,
    },
    {
      num: "03",
      title: "기준 적용",
      metric: "3분 요약",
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
      kicker: editorialTag ? `${categoryMeta.ko} · ${editorialTag}` : `${categoryMeta.ko}`,
      leadIn,
      powerHook,
      accentHighlight,
      subTag: `${signalMeta.ko} · 중요도 ${importancePct}점`,
      heroArtVariant: categoryMeta.heroArtVariant,
      swipeCue: "밀어서 핵심 확인 →",
    },
    slide02: {
      kicker: "02 · 기존 인식 vs 실제 검증",
      leadIn: "표면 보도와 실제 구조",
      title: `${subject} 핵심 대조`,
      before: {
        label: "기존 인식",
        uiTitle: "표면 보도 · 단일 시점",
        uiLines: beforeUiLines,
        points: beforePoints,
      },
      after: {
        label: "실제 검증",
        uiTitle: "교차 실측 · 원문 대조",
        uiLines: afterUiLines,
        points: afterPoints,
      },
      footer: "숫자보다 전제 조건 확인",
    },
    slide03: {
      kicker: "03 · 핵심 쟁점",
      leadIn: "놓치면 손해인 4가지",
      title: "핵심 쟁점 요약",
      items: breakdownItems.slice(0, 4),
      cliffhangerFooter: "다음: 실무 대응 3원칙 →",
    },
    slide04: {
      kicker: "04 · 적용 원칙",
      leadIn: "현업 판단 체크 기준",
      title: "실전 적용 3원칙",
      bands: [
        { step: "원칙 01", label: rule1Label, formula: rule1Formula, diagram: "funnel" },
        { step: "원칙 02", label: rule2Label, formula: rule2Formula, diagram: "split" },
        { step: "원칙 03", label: rule3Label, formula: rule3Formula, diagram: "nodes" },
      ],
      lockRule: "핵심 기준 · 원문 검증 후 적용",
    },
    slide05: {
      kicker: "05 · 시그널 지표",
      leadIn: "데이터로 본 파급력",
      title: "시그널 점수 리포트",
      steps: slide05Steps,
      hud: {
        label: "시그널 지표",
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
      kicker: "06 · 실행 체크",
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
