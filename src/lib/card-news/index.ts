import rawConfig from "../../../monetize.config.json";
import type { SignalStrength, SourcePlatform, TrendCategory } from "@/db/schema";
import type { PublishedTrendItem } from "@/lib/queries";
import { getSiteUrl } from "@/lib/constants";
import {
  buildContentBriefFromTrend,
  scoreTrendItem,
  selectTopTrendItem,
  stripInlineBackticks,
} from "./brief-builder.mjs";
import {
  CARD_NEWS_THEMES,
  CARD_NEWS_THEME_LIST,
  DEFAULT_CARD_NEWS_THEME,
  isCardNewsThemeId,
  type CardNewsThemeId,
  type CardNewsThemeSpec,
} from "./themes";
import {
  CARD_COVER_TEMPLATES,
  GRID_MODE_OPTIONS,
  MIX_THEME_CYCLE,
  assignGridCardLayout,
  hasQuantitativeStat,
  type CardCoverTemplateId,
  type CardNewsGridMode,
  type GridCardAssignment,
  type GridCardLayoutSlot,
  type GridDeckLike,
  type GridModeOption,
} from "./grid-layout";
import {
  getCardVisualPattern,
  hashSlugToUint32,
  type CardVisualPattern,
} from "./visual-pattern";

export function assignGridCardStyles(
  decks: readonly GridDeckLike[],
  mode: CardNewsGridMode = "mix"
): GridCardAssignment[] {
  const slots = assignGridCardLayout(decks, mode);
  return slots.map((slot, idx) => ({
    ...slot,
    pattern: getCardVisualPattern(decks[idx].slug, slot.themeId, decks[idx].category),
  }));
}

export {
  CARD_COVER_TEMPLATES,
  CARD_NEWS_THEMES,
  CARD_NEWS_THEME_LIST,
  DEFAULT_CARD_NEWS_THEME,
  GRID_MODE_OPTIONS,
  MIX_THEME_CYCLE,
  assignGridCardLayout,
  getCardVisualPattern,
  hasQuantitativeStat,
  hashSlugToUint32,
  isCardNewsThemeId,
  stripInlineBackticks,
  type CardCoverTemplateId,
  type CardNewsGridMode,
  type CardNewsThemeId,
  type CardNewsThemeSpec,
  type CardVisualPattern,
  type GridCardAssignment,
  type GridCardLayoutSlot,
  type GridDeckLike,
  type GridModeOption,
};

export interface CardNewsScore {
  totalScore: number;
  practicality: number;
  buzz: number;
  evidenceDensity: number;
  metricsCount: number;
  totalPoints: number;
  totalComments: number;
}

export interface CardNewsSlide01 {
  kicker: string;
  leadIn: string;
  powerHook: string;
  accentHighlight: string;
  subTag: string;
  heroArtVariant: string;
  swipeCue: string;
}

export interface CardNewsSlide02Side {
  label: string;
  uiTitle: string;
  uiLines: string[];
  points: string[];
}

export interface CardNewsSlide02 {
  kicker: string;
  leadIn: string;
  title: string;
  before: CardNewsSlide02Side;
  after: CardNewsSlide02Side;
  footer: string;
}

export interface CardNewsSlide03Item {
  icon: string;
  name: string;
  verdict: string;
  detail: string;
}

export interface CardNewsSlide03 {
  kicker: string;
  leadIn: string;
  title: string;
  items: CardNewsSlide03Item[];
  cliffhangerFooter: string;
}

export interface CardNewsSlide04Band {
  step: string;
  label: string;
  formula: string;
  diagram: string;
}

export interface CardNewsSlide04 {
  kicker: string;
  leadIn: string;
  title: string;
  bands: CardNewsSlide04Band[];
  lockRule: string;
}

export interface CardNewsSlide05 {
  kicker: string;
  leadIn: string;
  title: string;
  steps: Array<{ num: string; title: string; metric: string }>;
  hud: {
    label: string;
    primaryStat: string;
    primaryUnit: string;
    bars: Array<{ label: string; value: number; highlight: boolean }>;
  };
  footer: string;
}

export interface CardNewsSlide06 {
  kicker: string;
  leadIn: string;
  title: string;
  accentHighlight: string;
  checklist: string[];
  ctaText: string;
  ctaSub: string;
}

export interface CardNewsSlides {
  slide01: CardNewsSlide01;
  slide02: CardNewsSlide02;
  slide03: CardNewsSlide03;
  slide04: CardNewsSlide04;
  slide05: CardNewsSlide05;
  slide06: CardNewsSlide06;
}

export interface CardNewsSnsPack {
  hookLines: string[];
  twistLine: string;
  coreSolution: string;
  bullets: string[];
  saveCta: string;
  hashtags: string[];
  xPost: string;
  reelsScript: Array<{
    timeRange: string;
    visual: string;
    voiceover: string;
  }>;
  actionableAsset: {
    title: string;
    format: string;
    items: string[];
  };
}

export interface CardNewsComparisonRow {
  criteria: string;
  legacy: string;
  modern: string;
}

export interface CardNewsFaqItem {
  question: string;
  answer: string;
}

export interface CardNewsEvidenceItem {
  title: string;
  metric: string;
  observation: string;
}

export interface CardNewsDeck {
  id: string;
  slug: string;
  briefingSlug?: string;
  editionDate?: string;
  title: string;
  oneLiner: string;
  category: TrendCategory;
  signalStrength: SignalStrength;
  importanceScore: number;
  crossSourceCount: number;
  primarySource: SourcePlatform;
  primaryUrl: string;
  publishedAt: string | null;
  defaultTheme: CardNewsThemeId;
  brand: {
    name: string;
    handle: string;
    ctaUrl: string;
    sourceCredit: string;
    disclosureText: string;
  };
  score: CardNewsScore;
  slides: CardNewsSlides;
  sns: CardNewsSnsPack;
  seo: {
    firstPartyEvidence: CardNewsEvidenceItem[];
    comparisonRows: CardNewsComparisonRow[];
    faq: CardNewsFaqItem[];
  };
}

export type CardNewsInputItem = Pick<
  PublishedTrendItem,
  | "slug"
  | "title"
  | "originalTitle"
  | "oneLiner"
  | "whyItMatters"
  | "deepDive"
  | "communityPulse"
  | "category"
  | "tags"
  | "importanceScore"
  | "signalStrength"
  | "crossSourceCount"
  | "primarySource"
  | "primaryUrl"
  | "sources"
  | "publishedAt"
  | "editionDate"
  | "briefingSlug"
>;

interface RawContentConfig {
  app?: { name?: string; webUrl?: string };
  content?: {
    themePreset?: string;
    accentColor?: string;
    brandHandle?: string;
    ctaUrl?: string;
    disclosureText?: string;
  };
}

const contentConfig = rawConfig as RawContentConfig;

function resolveCanonicalBaseUrl(explicitBaseUrl?: string): string {
  if (explicitBaseUrl) return explicitBaseUrl.replace(/\/+$/, "");
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    contentConfig.app?.webUrl ||
    contentConfig.content?.ctaUrl;
  if (configured && /^https?:\/\//.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  return getSiteUrl();
}

export function buildCardNewsDeck(
  item: CardNewsInputItem,
  options?: { baseUrl?: string; defaultTheme?: CardNewsThemeId }
): CardNewsDeck {
  const baseUrl = resolveCanonicalBaseUrl(options?.baseUrl);
  const score = scoreTrendItem(item) as CardNewsScore;
  const brief = buildContentBriefFromTrend(item, contentConfig, {
    baseUrl,
    score,
  }) as {
    id: string;
    brand: {
      name: string;
      handle: string;
      preset: string;
      ctaUrl: string;
      sourceCredit: string;
      disclosureText: string;
    };
    slides: CardNewsSlides;
    sns: CardNewsSnsPack;
    blog: {
      firstPartyEvidence: CardNewsEvidenceItem[];
      comparisonRows: CardNewsComparisonRow[];
      faq: CardNewsFaqItem[];
    };
  };

  const presetCandidate = options?.defaultTheme ?? brief.brand.preset;
  const defaultTheme = isCardNewsThemeId(presetCandidate)
    ? presetCandidate
    : DEFAULT_CARD_NEWS_THEME;

  return {
    id: brief.id,
    slug: item.slug,
    briefingSlug: item.briefingSlug,
    editionDate: item.editionDate,
    title: stripInlineBackticks(item.title),
    oneLiner: stripInlineBackticks(item.oneLiner),
    category: item.category,
    signalStrength: item.signalStrength,
    importanceScore: item.importanceScore,
    crossSourceCount: item.crossSourceCount,
    primarySource: item.primarySource,
    primaryUrl: item.primaryUrl,
    publishedAt: item.publishedAt ?? null,
    defaultTheme,
    brand: {
      name: brief.brand.name,
      handle: brief.brand.handle,
      ctaUrl: brief.brand.ctaUrl,
      sourceCredit: brief.brand.sourceCredit,
      disclosureText: brief.brand.disclosureText,
    },
    score,
    slides: brief.slides,
    sns: brief.sns,
    seo: {
      firstPartyEvidence: brief.blog.firstPartyEvidence,
      comparisonRows: brief.blog.comparisonRows,
      faq: brief.blog.faq,
    },
  };
}

export function selectFeaturedCardDeck(
  items: CardNewsInputItem[],
  options?: { baseUrl?: string }
): CardNewsDeck | null {
  if (!Array.isArray(items) || items.length === 0) return null;
  const selection = selectTopTrendItem(items, { force: true }) as {
    selected: CardNewsInputItem;
    score: CardNewsScore;
  };
  return buildCardNewsDeck(selection.selected, options);
}

export function formatInstagramCaption(deck: CardNewsDeck): string {
  const { sns } = deck;
  const tagLine = sns.hashtags.map((tag) => `#${tag}`).join(" ");
  return [
    ...sns.hookLines,
    "",
    sns.twistLine,
    sns.coreSolution,
    "",
    ...sns.bullets.map((line) => `- ${line}`),
    "",
    sns.saveCta,
    "",
    tagLine,
  ].join("\n");
}

export function formatXPost(deck: CardNewsDeck): string {
  return deck.sns.xPost;
}

export function formatReelsScript(deck: CardNewsDeck): string {
  const lines = [
    `[30초 릴스·쇼츠 대본] ${deck.title}`,
    "",
    ...deck.sns.reelsScript.flatMap((seg) => [
      `[${seg.timeRange}]`,
      `화면: ${seg.visual}`,
      `내레이션: ${seg.voiceover}`,
      "",
    ]),
    `CTA 링크: ${deck.brand.ctaUrl}`,
  ];
  return lines.join("\n").trim();
}
