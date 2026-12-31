import { CATEGORY_META, SIGNAL_META } from "@/lib/constants";
import { getPublishedTrendBySlug } from "@/lib/queries";
import {
  OG_IMAGE_SIZE,
  renderFlutedGlassOgImage,
} from "@/lib/card-news/og-renderer";

export const runtime = "nodejs";
export const revalidate = 3600;
export const alt = "TREND RADAR 카드뉴스 브리핑";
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

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let data = null;
  try {
    data = await getPublishedTrendBySlug(slug);
  } catch {
    data = null;
  }

  if (!data) {
    return renderFlutedGlassOgImage({
      kicker: "트렌드 레이더 · 브리핑",
      badgeText: "AI · 기술 브리핑",
      scoreLabel: "6장 카드",
      leadIn: "교차 검증 AI · 기술 브리핑",
      headlineLines: ["TREND RADAR", "6장 카드뉴스 브리핑"],
      summary: "글로벌 기술 커뮤니티의 핵심 이슈를 카드뉴스와 심층 분석으로 정리합니다.",
      footerLeft: "AI · 기술 카드뉴스 허브",
      footerRight: "@trendradar.kr",
    });
  }

  const { item, deck } = data;
  const catLabel = CATEGORY_META[item.category]?.label ?? item.category;
  const signalLabel = SIGNAL_META[item.signalStrength]?.label ?? "주목";
  const hookLines = deck.slides.slide01.powerHook
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return renderFlutedGlassOgImage({
    kicker: deck.slides.slide01.kicker,
    badgeText: `${catLabel} · ${signalLabel}`,
    scoreLabel: `중요도 ${item.importanceScore}점`,
    leadIn: deck.slides.slide01.leadIn,
    headlineLines:
      hookLines.length > 0 ? hookLines : [truncateText(item.title, 28)],
    summary: truncateText(item.oneLiner || item.title, 66),
    footerLeft: "6장 카드뉴스 · 심층 분석 전문 보기",
    footerRight: deck.brand.handle,
    coverImageUrl: item.coverImageUrl,
    accentColor: item.coverAccentColor,
  });
}
