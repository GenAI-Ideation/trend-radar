import { CATEGORY_META } from "@/lib/constants";
import { getHomePageData } from "@/lib/queries";
import {
  OG_IMAGE_SIZE,
  renderFlutedGlassOgImage,
} from "@/lib/card-news/og-renderer";

export const runtime = "nodejs";
export const revalidate = 3600;
export const alt = "TREND RADAR — AI · 기술 카드뉴스 허브";
export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

function truncateText(text: string, maxChars: number): string {
  const clean = text
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= maxChars) return clean;
  const words = clean.split(" ");
  const picked: string[] = [];
  for (const word of words) {
    const next = picked.length === 0 ? word : `${picked.join(" ")} ${word}`;
    if (next.length > maxChars - 1) break;
    picked.push(word);
  }
  const out = picked.join(" ").replace(/[,:;·—–-]+$/, "").trim();
  return out ? `${out}…` : `${clean.slice(0, maxChars - 1).trim()}…`;
}

export default async function Image() {
  let featured = null;
  try {
    const data = await getHomePageData();
    featured = data.featuredDeck;
  } catch {
    featured = null;
  }

  if (featured) {
    const hookLines = featured.slides.slide01.powerHook
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const catLabel = CATEGORY_META[featured.category]?.label ?? featured.category;

    return renderFlutedGlassOgImage({
      kicker: "트렌드 레이더 · 카드뉴스",
      badgeText: `대표 브리핑 · ${catLabel}`,
      scoreLabel: `중요도 ${featured.importanceScore}점`,
      leadIn: featured.slides.slide01.leadIn,
      headlineLines: hookLines.length > 0 ? hookLines : [truncateText(featured.title, 28)],
      summary: truncateText(featured.oneLiner || featured.title, 66),
      footerLeft: "AI · 기술 트렌드 6장 카드뉴스 + 심층 브리핑",
      footerRight: featured.brand.handle,
      coverImageUrl: featured.coverImageUrl,
      accentColor: featured.coverAccentColor,
    });
  }

  return renderFlutedGlassOgImage({
    kicker: "트렌드 레이더 · 카드뉴스",
    badgeText: "AI · 기술 브리핑",
    scoreLabel: "6장 카드",
    leadIn: "글로벌 개발자 커뮤니티 교차 검증 시그널",
    headlineLines: ["오늘의 AI · 테크 이슈", "6장 카드뉴스로 1분 정리"],
    summary:
      "GeekNews, Hacker News, Reddit, 아카라이브, X, Threads의 핵심 소식을 카드뉴스와 심층 분석으로 제공합니다.",
    footerLeft: "매시 정각 자동 큐레이션 · 무료 브리핑",
    footerRight: "@trendradar.kr",
  });
}
