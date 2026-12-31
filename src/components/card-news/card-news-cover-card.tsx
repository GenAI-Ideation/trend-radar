"use client";

import { useState, type KeyboardEvent, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import {
  CARD_NEWS_THEMES,
  COVER_HERO_SCRIM,
  COVER_SPREAD_SCRIM,
  DEFAULT_CARD_NEWS_THEME,
  getCardVisualPattern,
  hexToRgba,
  resolveSafeCoverAccent,
  resolveSafeCoverImageUrl,
  stripInlineBackticks,
  type CardCoverTemplateId,
  type CardNewsDeck,
  type CardNewsThemeId,
  type CardVisualPattern,
} from "@/lib/card-news";
import { CATEGORY_META, SIGNAL_META, SOURCE_META } from "@/lib/constants";
import { CardPatternBackdrop } from "./card-pattern-backdrop";

function resolveCoverScrim(
  isDark: boolean,
  templateId: CardCoverTemplateId,
  isSpread: boolean
): string {
  if (isSpread) {
    return isDark
      ? "linear-gradient(108deg, rgba(5, 10, 26, 0.88) 0%, rgba(6, 12, 30, 0.56) 46%, rgba(5, 10, 24, 0.78) 100%)"
      : "linear-gradient(108deg, rgba(247, 250, 255, 0.90) 0%, rgba(245, 249, 255, 0.58) 48%, rgba(241, 247, 254, 0.82) 100%)";
  }

  if (isDark) {
    switch (templateId) {
      case "editorial-poster":
        return "linear-gradient(180deg, rgba(6, 11, 28, 0.48) 0%, rgba(6, 11, 28, 0.12) 38%, rgba(6, 11, 28, 0.78) 68%, rgba(5, 10, 24, 0.93) 100%)";
      case "stat-spotlight":
        return "linear-gradient(180deg, rgba(6, 11, 28, 0.68) 0%, rgba(6, 11, 28, 0.34) 48%, rgba(5, 10, 24, 0.88) 100%)";
      case "split-editorial":
        return "linear-gradient(180deg, rgba(6, 11, 28, 0.74) 0%, rgba(6, 11, 28, 0.42) 48%, rgba(5, 10, 24, 0.88) 100%)";
      case "hero-hook":
      default:
        return "linear-gradient(180deg, rgba(6, 11, 28, 0.72) 0%, rgba(6, 11, 28, 0.44) 44%, rgba(6, 11, 28, 0.22) 66%, rgba(5, 10, 24, 0.84) 100%)";
    }
  }

  switch (templateId) {
    case "editorial-poster":
      return "linear-gradient(180deg, rgba(246, 250, 255, 0.56) 0%, rgba(246, 250, 255, 0.12) 36%, rgba(246, 250, 255, 0.84) 66%, rgba(242, 247, 254, 0.95) 100%)";
    case "stat-spotlight":
      return "linear-gradient(180deg, rgba(246, 250, 255, 0.72) 0%, rgba(246, 250, 255, 0.34) 48%, rgba(242, 247, 254, 0.90) 100%)";
    case "split-editorial":
      return "linear-gradient(180deg, rgba(246, 250, 255, 0.84) 0%, rgba(246, 250, 255, 0.52) 48%, rgba(242, 247, 254, 0.90) 100%)";
    case "hero-hook":
    default:
      return "linear-gradient(180deg, rgba(246, 250, 255, 0.78) 0%, rgba(246, 250, 255, 0.46) 44%, rgba(244, 248, 255, 0.18) 68%, rgba(240, 246, 254, 0.84) 100%)";
  }
}

function statDisplaySizeClass(stat: string): string {
  const len = stat.trim().length;
  if (len <= 4) return "text-[48px] sm:text-[56px]";
  if (len <= 6) return "text-[38px] sm:text-[44px]";
  return "text-[30px] sm:text-[34px]";
}

function hookDisplaySizeClass(
  lines: string[],
  layout: "spread" | "poster" | "standard" | "stat" | "blender"
): string {
  const maxLen = Math.max(...lines.map((line) => line.length), 0);
  if (layout === "spread") {
    if (maxLen <= 12) return "text-[28px] leading-[1.13] sm:text-[36px] lg:text-[42px]";
    if (maxLen <= 16) return "text-[24px] leading-[1.17] sm:text-[31px] lg:text-[35px]";
    return "text-[21.5px] leading-[1.21] sm:text-[26px] lg:text-[31px]";
  }
  if (layout === "poster") {
    if (maxLen <= 12) return "text-[26px] leading-[1.15] sm:text-[29px]";
    if (maxLen <= 15) return "text-[22.5px] leading-[1.19] sm:text-[24.5px]";
    return "text-[20px] leading-[1.23] sm:text-[22px]";
  }
  if (layout === "stat") {
    if (maxLen <= 12) return "text-[22px] leading-[1.18] sm:text-[24px]";
    if (maxLen <= 15) return "text-[19.5px] leading-[1.22] sm:text-[21.5px]";
    return "text-[18px] leading-[1.25] sm:text-[19.5px]";
  }
  // "standard" (hero-hook, split-editorial) and "blender"
  if (maxLen <= 12) return "text-[25px] leading-[1.16] sm:text-[28px]";
  if (maxLen <= 15) return "text-[22px] leading-[1.2] sm:text-[24px]";
  return "text-[19.5px] leading-[1.24] sm:text-[21.5px]";
}

export function CardNewsCoverCard({
  deck,
  themeId = DEFAULT_CARD_NEWS_THEME,
  templateId = "hero-hook",
  pattern: providedPattern,
  variant = "cover",
  onOpenDeck,
}: {
  deck: CardNewsDeck;
  themeId?: CardNewsThemeId;
  templateId?: CardCoverTemplateId;
  pattern?: CardVisualPattern;
  variant?: "cover" | "feature-spread";
  onOpenDeck?: (deck: CardNewsDeck, assignedTheme: CardNewsThemeId) => void;
}) {
  const router = useRouter();
  const theme = CARD_NEWS_THEMES[themeId] ?? CARD_NEWS_THEMES["fluted-glass"];
  const pattern =
    providedPattern ?? getCardVisualPattern(deck.slug, theme.id, deck.category);
  const cat = CATEGORY_META[deck.category];
  const signal = SIGNAL_META[deck.signalStrength] ?? SIGNAL_META.notable;
  const source = SOURCE_META[deck.primarySource] ?? SOURCE_META.web;
  const isSpread = variant === "feature-spread";

  const cleanTitle = stripInlineBackticks(deck.title);
  const cleanOneLiner = stripInlineBackticks(deck.oneLiner);
  const contextCopy = cleanOneLiner || cleanTitle;
  const cleanLeadIn = stripInlineBackticks(deck.slides.slide01.leadIn);
  const spreadWhyLine = stripInlineBackticks(deck.sns.twistLine || "");
  const spreadMetricCopy =
    spreadWhyLine &&
    spreadWhyLine.replace(/[.!?]+$/, "") !== contextCopy.replace(/[.!?]+$/, "")
      ? spreadWhyLine
      : deck.slides.slide02.footer;
  const detailHref = `/trends/${deck.slug}?theme=${theme.id}`;

  const hookLines = deck.slides.slide01.powerHook
    .split("\n")
    .map((line) => stripInlineBackticks(line))
    .filter(Boolean);

  const primaryStat =
    deck.slides.slide05.hud.primaryStat || `${deck.importanceScore}점`;
  const primaryUnit =
    stripInlineBackticks(deck.slides.slide05.hud.primaryUnit) ||
    "트렌드 중요도 지수";
  const isScoreFallback = /^\d+점$/.test(primaryStat.trim());

  const safeCoverUrl = resolveSafeCoverImageUrl(deck.coverImageUrl);
  const safeCoverAccent = resolveSafeCoverAccent(deck.coverAccentColor);
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
  const hasCustomCover = Boolean(safeCoverUrl && failedCoverUrl !== safeCoverUrl);
  const effectiveDark = hasCustomCover ? true : theme.isDark;
  const effectiveInnerHighlight = hasCustomCover
    ? "inset 0 1px 0 rgba(255, 255, 255, 0.14)"
    : theme.innerHighlight;

  const accent = hasCustomCover
    ? (safeCoverAccent ?? pattern.accentColor)
    : pattern.accentColor;
  const accentBorder = hasCustomCover
    ? hexToRgba(accent, 0.45)
    : pattern.accentBorder;
  const textPrimary = effectiveDark ? "#FFFFFF" : "#0B1220";
  const textSecondary = effectiveDark ? "#E8F1FF" : "#1E293B";
  const textMuted = effectiveDark ? "#CBD8EC" : "#334155";
  const dockBg = hasCustomCover
    ? "rgba(6, 9, 18, 0.76)"
    : theme.isDark
      ? theme.id === "liquid-chrome"
        ? "rgba(13, 10, 28, 0.82)"
        : "rgba(7, 15, 38, 0.82)"
      : "rgba(255, 255, 255, 0.90)";
  const dockBorder = effectiveDark
    ? "rgba(226, 232, 240, 0.18)"
    : "rgba(11, 18, 32, 0.12)";
  const hairline = effectiveDark
    ? "rgba(226, 232, 240, 0.18)"
    : "rgba(11, 18, 32, 0.13)";
  const scrim = hasCustomCover
    ? isSpread
      ? COVER_SPREAD_SCRIM
      : COVER_HERO_SCRIM
    : resolveCoverScrim(theme.isDark, templateId, isSpread);
  const sourceLabel = `${source.shortLabel}${
    deck.crossSourceCount >= 2 ? ` · ${deck.crossSourceCount}채널` : ""
  }`;

  function triggerOpen() {
    if (onOpenDeck) {
      onOpenDeck(deck, theme.id);
    } else {
      router.push(detailHref);
    }
  }

  function handleCardClick(e: MouseEvent<HTMLElement>) {
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button")) return;
    triggerOpen();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key === "Enter" || e.key === " ") {
      const target = e.target as HTMLElement | null;
      if (target?.closest("a, button")) return;
      e.preventDefault();
      triggerOpen();
    }
  }

  // Quiet bottom-edge hover reveal — zero stamped widget buttons at rest
  const renderHoverCue = () => (
    <div className="flex items-center gap-2">
      <span
        className="inline-flex translate-y-0.5 items-center gap-1 text-[13px] font-bold opacity-0 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
        style={{ color: accent }}
      >
        <span>6장 보기</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </span>
      <Link
        href={detailHref}
        aria-label={`${cleanTitle} 심층 분석 전문 보기`}
        title="심층 분석 전문 보기"
        className="inline-flex h-7 w-7 items-center justify-center rounded-full opacity-0 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-105 group-hover:opacity-90 group-focus-visible:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        style={{
          color: textPrimary,
          backgroundColor: effectiveDark
            ? "rgba(255,255,255,0.14)"
            : "rgba(11,18,32,0.09)",
        }}
      >
        <ArrowUpRight className="h-4 w-4" />
      </Link>
    </div>
  );

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`${cleanTitle} — 6장 카드뉴스 열기`}
      data-card-theme={theme.id}
      data-card-template={
        isSpread
          ? "feature-spread"
          : hasCustomCover
            ? "blender-editorial"
            : templateId
      }
      data-card-palette={pattern.paletteName}
      data-has-cover={hasCustomCover ? "true" : "false"}
      onClick={handleCardClick}
      onKeyDown={handleKeyDown}
      className="cover-elevation group relative flex h-full min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-[22px] border hover:-translate-y-1 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-void)]"
      style={{
        backgroundColor: hasCustomCover ? "#06070A" : theme.bg,
        borderColor: dockBorder,
        color: textPrimary,
      }}
    >
      {/* Full-bleed Studio Glass or Bespoke Blender 3D Stage */}
      <div
        className={`relative w-full overflow-hidden ${
          isSpread
            ? "aspect-[4/5] sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[450px]"
            : "aspect-[4/5]"
        }`}
      >
        <CardPatternBackdrop
          theme={theme}
          pattern={pattern}
          scrim={scrim}
          coverImageUrl={hasCustomCover ? safeCoverUrl : null}
          coverMode="hero"
          onCoverError={() => {
            if (safeCoverUrl) setFailedCoverUrl(safeCoverUrl);
          }}
          hoverZoom
        />

        {/* BESPOKE BLENDER 3D EDITORIAL COVER (Upper-55% hero sculpture + crisp dark bottom typography) */}
        {!isSpread && hasCustomCover && (
          <div className="relative z-10 flex h-full flex-col justify-between p-5 break-keep">
            <div className="flex items-center justify-between gap-2">
              <div
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[12.5px] font-bold backdrop-blur-md sm:text-[13px]"
                style={{
                  backgroundColor: "rgba(6, 9, 18, 0.70)",
                  borderColor: "rgba(255, 255, 255, 0.16)",
                }}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: accent,
                    boxShadow: `0 0 8px ${accent}`,
                  }}
                />
                <span style={{ color: "#F8FAFC" }}>
                  {cat?.label ?? deck.category}
                </span>
                <span style={{ color: "rgba(203, 213, 225, 0.5)" }}>·</span>
                <span style={{ color: accent }}>{signal.label}</span>
                <span style={{ color: "rgba(203, 213, 225, 0.5)" }}>·</span>
                <span
                  className="font-mono tabular-nums"
                  style={{ color: "#F1F5F9" }}
                >
                  {deck.importanceScore}
                </span>
              </div>

              <span
                className="font-mono text-[12.5px] font-bold tabular-nums"
                style={{ color: accent }}
              >
                01 / 06
              </span>
            </div>

            <div className="mt-auto space-y-2.5 pt-10">
              <p
                className="line-clamp-1 text-[13px] font-bold tracking-[-0.01em] sm:text-[13.5px]"
                style={{
                  color: accent,
                  textShadow: "0 1px 12px rgba(4, 6, 11, 0.95)",
                }}
              >
                {cleanLeadIn}
              </p>

              <h3
                className={`font-display font-extrabold tracking-[-0.03em] break-keep [overflow-wrap:anywhere] ${hookDisplaySizeClass(
                  hookLines,
                  "blender"
                )}`}
                style={{ textShadow: "0 2px 16px rgba(0, 0, 0, 0.78)" }}
              >
                {hookLines.map((line, idx) => (
                  <span
                    key={idx}
                    className="block"
                    style={{
                      color: idx === 1 ? accent : "#FFFFFF",
                    }}
                  >
                    {line}
                  </span>
                ))}
              </h3>

              <div className="flex items-center pt-0.5">
                <span
                  className="h-[2.5px] w-11 shrink-0 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <span
                  className="h-px flex-1"
                  style={{ backgroundColor: hairline }}
                />
              </div>

              <p
                className="line-clamp-2 text-[13.5px] font-medium leading-[1.5] sm:text-[14px]"
                style={{ color: "#E2E8F0" }}
              >
                {contextCopy}
              </p>

              <div
                className="flex items-center justify-between gap-2 border-t pt-2.5 text-[12.5px]"
                style={{ borderColor: "rgba(226, 232, 240, 0.14)" }}
              >
                <span
                  className="truncate font-mono font-medium"
                  style={{ color: "#CBD5E1" }}
                >
                  {sourceLabel}
                </span>
                {renderHoverCue()}
              </div>
            </div>
          </div>
        )}

        {/* FEATURE SPREAD (2-Column Editorial Lead Spread on Desktop/Tablet) */}
        {isSpread && (
          <div className="relative z-10 flex h-full flex-col justify-between p-5 break-keep sm:p-7 lg:p-8">
            {/* Refined Typographic Masthead Line (Zero stacked pills) */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold sm:text-[14px]">
                <span
                  className="font-editorial font-bold"
                  style={{ color: accent }}
                >
                  주목 커버
                </span>
                <span style={{ color: textMuted }}>·</span>
                <span style={{ color: textPrimary }}>
                  {cat?.label ?? deck.category}
                </span>
                <span style={{ color: textMuted }}>·</span>
                <span
                  className="font-mono font-bold tabular-nums"
                  style={{ color: accent }}
                >
                  중요도 {deck.importanceScore}
                </span>
              </div>

              <span
                className="font-mono text-[13px] font-semibold tabular-nums"
                style={{ color: textMuted }}
              >
                6장
              </span>
            </div>

            {/* Asymmetric Two-Column Interior Spread on Desktop */}
            <div className="my-auto grid grid-cols-1 gap-5 py-4 lg:grid-cols-12 lg:items-end lg:gap-8">
              <div className="min-w-0 space-y-3 lg:col-span-7">
                <p
                  className="text-[14px] font-bold sm:text-[15px]"
                  style={{ color: accent }}
                >
                  {cleanLeadIn}
                </p>
                <h3
                  className={`font-display font-extrabold tracking-[-0.032em] break-keep [overflow-wrap:anywhere] ${hookDisplaySizeClass(
                    hookLines,
                    "spread"
                  )}`}
                >
                  {hookLines.map((line, idx) => (
                    <span
                      key={idx}
                      className="block"
                      style={{ color: idx === 1 ? accent : textPrimary }}
                    >
                      {line}
                    </span>
                  ))}
                </h3>
                <div className="flex items-center pt-1">
                  <span
                    className="h-[2.5px] w-12 shrink-0 rounded-full"
                    style={{ backgroundColor: accent }}
                  />
                  <span
                    className="h-px flex-1"
                    style={{ backgroundColor: hairline }}
                  />
                </div>
                <p
                  className="line-clamp-2 text-[14.5px] font-medium leading-[1.52] sm:text-[15.5px]"
                  style={{ color: textSecondary }}
                >
                  {contextCopy}
                </p>
              </div>

              {/* Optical Metric & Brief Lens on Right (Desktop/Tablet) */}
              <div
                className="hidden space-y-3 rounded-2xl border p-5 sm:block lg:col-span-5"
                style={{
                  backgroundColor: dockBg,
                  borderColor: dockBorder,
                  boxShadow: effectiveInnerHighlight,
                }}
              >
                <div className="flex items-center justify-between gap-2 text-[13px] font-semibold">
                  <span style={{ color: accent }}>
                    {isScoreFallback ? "시그널 지수" : "실측 데이터"}
                  </span>
                  <span
                    className="font-mono tabular-nums"
                    style={{ color: textMuted }}
                  >
                    {signal.label}
                  </span>
                </div>
                <div
                  className={`font-display font-extrabold leading-none tracking-[-0.035em] tabular-nums ${statDisplaySizeClass(
                    primaryStat
                  )}`}
                  style={{ color: textPrimary }}
                >
                  {primaryStat}
                </div>
                <p
                  className="line-clamp-1 text-[14px] font-semibold"
                  style={{ color: textSecondary }}
                >
                  {primaryUnit}
                </p>
                <p
                  className="line-clamp-2 border-t pt-3 text-[13.5px] font-normal leading-[1.52] sm:text-[14px]"
                  style={{
                    borderColor: hairline,
                    color: textMuted,
                  }}
                >
                  {spreadMetricCopy}
                </p>
              </div>
            </div>

            {/* Clean Editorial Footer Strip */}
            <div
              className="flex items-center justify-between gap-2 border-t pt-3 text-[13px]"
              style={{ borderColor: hairline }}
            >
              <span
                className="truncate font-mono font-medium tabular-nums"
                style={{ color: textMuted }}
              >
                {sourceLabel}
              </span>
              {renderHoverCue()}
            </div>
          </div>
        )}

        {/* TEMPLATE A: HERO-HOOK (Clean Magazine Cover — Zero stacked pills, Zero widget bar) */}
        {!isSpread && !hasCustomCover && templateId === "hero-hook" && (
          <div className="relative z-10 flex h-full flex-col justify-between p-5 break-keep">
            <div className="flex items-center justify-between gap-2 text-[13px] font-semibold">
              <div className="flex items-center gap-1.5">
                <span
                  className="font-mono font-bold tabular-nums"
                  style={{ color: accent }}
                >
                  {deck.importanceScore}
                </span>
                <span style={{ color: textMuted }}>·</span>
                <span style={{ color: textPrimary }}>
                  {cat?.label ?? deck.category}
                </span>
              </div>
              <span
                className="font-mono text-[12.5px] font-semibold tabular-nums"
                style={{ color: textMuted }}
              >
                6장
              </span>
            </div>

            <div className="space-y-2 py-2">
              <p
                className="line-clamp-1 text-[13.5px] font-bold tracking-[-0.01em] sm:text-[14px]"
                style={{ color: accent }}
              >
                {cleanLeadIn}
              </p>
              <h3
                className={`font-display font-extrabold tracking-[-0.03em] break-keep [overflow-wrap:anywhere] ${hookDisplaySizeClass(
                  hookLines,
                  "standard"
                )}`}
              >
                {hookLines.map((line, idx) => (
                  <span
                    key={idx}
                    className="block"
                    style={{
                      color: idx === 1 ? accent : textPrimary,
                    }}
                  >
                    {line}
                  </span>
                ))}
              </h3>
            </div>

            <div
              className="space-y-2.5 rounded-2xl border p-4"
              style={{
                backgroundColor: dockBg,
                borderColor: dockBorder,
                boxShadow: theme.innerHighlight,
              }}
            >
              <p
                className="line-clamp-2 text-[13.5px] font-medium leading-[1.5] sm:text-[14px]"
                style={{ color: textSecondary }}
              >
                {contextCopy}
              </p>
              <div
                className="flex items-center justify-between gap-2 border-t pt-2.5 text-[12.5px]"
                style={{ borderColor: hairline }}
              >
                <span
                  className="truncate font-mono font-medium"
                  style={{ color: textMuted }}
                >
                  {sourceLabel}
                </span>
                {renderHoverCue()}
              </div>
            </div>
          </div>
        )}

        {/* TEMPLATE B: EDITORIAL-POSTER (Airy Full-Bleed Glass Poster) */}
        {!isSpread && !hasCustomCover && templateId === "editorial-poster" && (
          <div className="relative z-10 flex h-full flex-col justify-between p-5 break-keep">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-[13px] font-semibold">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <span style={{ color: textPrimary }}>
                  {cat?.label ?? deck.category}
                </span>
                <span style={{ color: textMuted }}>·</span>
                <span
                  className="font-mono tabular-nums"
                  style={{ color: textMuted }}
                >
                  {deck.importanceScore}
                </span>
              </div>

              <span
                className="font-mono text-[12.5px] font-bold tabular-nums"
                style={{ color: accent }}
              >
                01 / 06
              </span>
            </div>

            <div className="mt-auto space-y-2.5 pt-6">
              <p
                className="line-clamp-1 text-[13.5px] font-bold tracking-[-0.01em] sm:text-[14px]"
                style={{ color: accent }}
              >
                {cleanLeadIn}
              </p>

              <h3
                className={`font-display font-extrabold tracking-[-0.032em] break-keep [overflow-wrap:anywhere] ${hookDisplaySizeClass(
                  hookLines,
                  "poster"
                )}`}
              >
                {hookLines.map((line, idx) => (
                  <span
                    key={idx}
                    className="block"
                    style={{
                      color: idx === 1 ? accent : textPrimary,
                    }}
                  >
                    {line}
                  </span>
                ))}
              </h3>

              <div className="flex items-center">
                <span
                  className="h-[2.5px] w-11 shrink-0 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <span
                  className="h-px flex-1"
                  style={{ backgroundColor: hairline }}
                />
              </div>

              <p
                className="line-clamp-2 text-[13.5px] font-medium leading-[1.5] sm:text-[14px]"
                style={{ color: textSecondary }}
              >
                {contextCopy}
              </p>

              <div className="flex items-center justify-between gap-2 pt-0.5 text-[12.5px]">
                <span
                  className="truncate font-mono font-medium"
                  style={{ color: textMuted }}
                >
                  {sourceLabel}
                </span>
                {renderHoverCue()}
              </div>
            </div>
          </div>
        )}

        {/* TEMPLATE C: STAT-SPOTLIGHT (Oversized Tabular Metric Lens, Natural Korean Labels) */}
        {!isSpread && !hasCustomCover && templateId === "stat-spotlight" && (
          <div className="relative z-10 flex h-full flex-col justify-between p-5 break-keep">
            <div className="flex items-center justify-between gap-2 text-[13px] font-semibold">
              <span style={{ color: textPrimary }}>
                {cat?.label ?? deck.category}
              </span>
              <span
                className="font-mono font-bold tabular-nums"
                style={{ color: accent }}
              >
                {signal.label} · {deck.importanceScore}
              </span>
            </div>

            <div
              className="my-auto space-y-2 rounded-2xl border px-4 py-4 sm:px-5 sm:py-5"
              style={{
                backgroundColor: dockBg,
                borderColor: accentBorder,
                boxShadow: theme.innerHighlight,
              }}
            >
              <div className="flex items-center justify-between gap-2 text-[12.5px] font-semibold">
                <span style={{ color: accent }}>
                  {isScoreFallback ? "시그널 지수" : "실측 데이터"}
                </span>
                <span
                  className="font-mono tabular-nums"
                  style={{ color: textMuted }}
                >
                  6장
                </span>
              </div>

              <div
                className={`font-display font-extrabold leading-none tracking-[-0.035em] tabular-nums ${statDisplaySizeClass(
                  primaryStat
                )}`}
                style={{ color: textPrimary }}
              >
                {primaryStat}
              </div>

              <p
                className="line-clamp-1 text-[13.5px] font-semibold sm:text-[14px]"
                style={{ color: textSecondary }}
              >
                {primaryUnit}
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <p
                className="line-clamp-1 text-[13px] font-bold tracking-[-0.01em] sm:text-[13.5px]"
                style={{ color: accent }}
              >
                {cleanLeadIn}
              </p>

              <h3
                className={`font-display font-extrabold tracking-[-0.03em] break-keep [overflow-wrap:anywhere] ${hookDisplaySizeClass(
                  hookLines,
                  "stat"
                )}`}
              >
                {hookLines.map((line, idx) => (
                  <span
                    key={idx}
                    className="block"
                    style={{ color: idx === 1 ? accent : textPrimary }}
                  >
                    {line}
                  </span>
                ))}
              </h3>

              <div
                className="flex items-center justify-between gap-2 border-t pt-2.5 text-[12.5px]"
                style={{ borderColor: hairline }}
              >
                <span
                  className="truncate font-mono font-medium"
                  style={{ color: textMuted }}
                >
                  {sourceLabel}
                </span>
                {renderHoverCue()}
              </div>
            </div>
          </div>
        )}

        {/* TEMPLATE D: SPLIT-EDITORIAL (Swiss Index + Top Hairline Rule — Zero Side-Stripe Bar) */}
        {!isSpread && !hasCustomCover && templateId === "split-editorial" && (
          <div className="relative z-10 flex h-full flex-col justify-between break-keep">
            <div
              className="flex items-center justify-between gap-2 border-b px-5 py-3.5 text-[13px] font-semibold"
              style={{
                backgroundColor: dockBg,
                borderColor: dockBorder,
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <span style={{ color: textPrimary }}>
                  {cat?.label ?? deck.category}
                </span>
              </div>
              <span
                className="font-mono text-[12.5px] font-bold tabular-nums"
                style={{ color: accent }}
              >
                중요도 {deck.importanceScore}
              </span>
            </div>

            {/* Clean Top-Ruled Editorial Typography (Zero vertical side-stripe!) */}
            <div className="my-auto space-y-2.5 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-px w-8 shrink-0"
                  style={{ backgroundColor: accent }}
                />
                <p
                  className="line-clamp-1 text-[13px] font-bold sm:text-[13.5px]"
                  style={{ color: accent }}
                >
                  {cleanLeadIn}
                </p>
              </div>

              <h3
                className={`font-display font-extrabold tracking-[-0.03em] break-keep [overflow-wrap:anywhere] ${hookDisplaySizeClass(
                  hookLines,
                  "standard"
                )}`}
              >
                {hookLines.map((line, idx) => (
                  <span
                    key={idx}
                    className="block"
                    style={{ color: idx === 1 ? accent : textPrimary }}
                  >
                    {line}
                  </span>
                ))}
              </h3>
            </div>

            <div
              className="space-y-2 border-t px-5 py-3.5"
              style={{
                backgroundColor: dockBg,
                borderColor: dockBorder,
              }}
            >
              <p
                className="line-clamp-2 text-[13.5px] font-medium leading-[1.48]"
                style={{ color: textSecondary }}
              >
                {contextCopy}
              </p>
              <div className="flex items-center justify-between gap-2 text-[12.5px]">
                <span
                  className="truncate font-mono font-medium"
                  style={{ color: textMuted }}
                >
                  {sourceLabel}
                </span>
                {renderHoverCue()}
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
