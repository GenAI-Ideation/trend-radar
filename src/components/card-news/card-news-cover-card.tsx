"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import {
  CARD_NEWS_THEMES,
  DEFAULT_CARD_NEWS_THEME,
  getCardVisualPattern,
  stripInlineBackticks,
  type CardCoverTemplateId,
  type CardNewsDeck,
  type CardNewsThemeId,
  type CardVisualPattern,
} from "@/lib/card-news";
import { CATEGORY_META, SIGNAL_META, SOURCE_META } from "@/lib/constants";
import { CardPatternBackdrop } from "./card-pattern-backdrop";

function resolveCoverScrim(isDark: boolean, templateId: CardCoverTemplateId): string {
  if (isDark) {
    switch (templateId) {
      case "editorial-poster":
        return "linear-gradient(180deg, rgba(6, 11, 28, 0.48) 0%, rgba(6, 11, 28, 0.14) 38%, rgba(6, 11, 28, 0.78) 68%, rgba(5, 10, 24, 0.93) 100%)";
      case "stat-spotlight":
        return "linear-gradient(180deg, rgba(6, 11, 28, 0.68) 0%, rgba(6, 11, 28, 0.34) 48%, rgba(5, 10, 24, 0.86) 100%)";
      case "split-editorial":
        return "linear-gradient(180deg, rgba(6, 11, 28, 0.76) 0%, rgba(6, 11, 28, 0.44) 48%, rgba(5, 10, 24, 0.88) 100%)";
      case "hero-hook":
      default:
        return "linear-gradient(180deg, rgba(6, 11, 28, 0.74) 0%, rgba(6, 11, 28, 0.46) 44%, rgba(6, 11, 28, 0.24) 66%, rgba(5, 10, 24, 0.82) 100%)";
    }
  }

  switch (templateId) {
    case "editorial-poster":
      return "linear-gradient(180deg, rgba(246, 250, 255, 0.56) 0%, rgba(246, 250, 255, 0.14) 36%, rgba(246, 250, 255, 0.84) 66%, rgba(242, 247, 254, 0.95) 100%)";
    case "stat-spotlight":
      return "linear-gradient(180deg, rgba(246, 250, 255, 0.72) 0%, rgba(246, 250, 255, 0.34) 48%, rgba(242, 247, 254, 0.88) 100%)";
    case "split-editorial":
      return "linear-gradient(180deg, rgba(246, 250, 255, 0.84) 0%, rgba(246, 250, 255, 0.54) 48%, rgba(242, 247, 254, 0.90) 100%)";
    case "hero-hook":
    default:
      return "linear-gradient(180deg, rgba(246, 250, 255, 0.78) 0%, rgba(246, 250, 255, 0.48) 44%, rgba(244, 248, 255, 0.20) 68%, rgba(240, 246, 254, 0.82) 100%)";
  }
}

function statDisplaySizeClass(stat: string): string {
  const len = stat.trim().length;
  if (len <= 4) return "text-[42px] sm:text-[46px]";
  if (len <= 6) return "text-[34px] sm:text-[38px]";
  return "text-[27px] sm:text-[31px]";
}

export function CardNewsCoverCard({
  deck,
  themeId = DEFAULT_CARD_NEWS_THEME,
  templateId = "hero-hook",
  pattern: providedPattern,
  onOpenDeck,
}: {
  deck: CardNewsDeck;
  themeId?: CardNewsThemeId;
  templateId?: CardCoverTemplateId;
  pattern?: CardVisualPattern;
  onOpenDeck?: (deck: CardNewsDeck, assignedTheme: CardNewsThemeId) => void;
}) {
  const theme = CARD_NEWS_THEMES[themeId] ?? CARD_NEWS_THEMES["fluted-glass"];
  const pattern =
    providedPattern ?? getCardVisualPattern(deck.slug, theme.id, deck.category);
  const cat = CATEGORY_META[deck.category];
  const signal = SIGNAL_META[deck.signalStrength] ?? SIGNAL_META.notable;
  const source = SOURCE_META[deck.primarySource] ?? SOURCE_META.web;

  const cleanTitle = stripInlineBackticks(deck.title);
  const cleanOneLiner = stripInlineBackticks(deck.oneLiner);
  const detailHref = `/trends/${deck.slug}?theme=${theme.id}`;

  const hookLines = deck.slides.slide01.powerHook
    .split("\n")
    .map((line) => stripInlineBackticks(line))
    .filter(Boolean);

  const primaryStat = deck.slides.slide05.hud.primaryStat || `${deck.importanceScore}점`;
  const primaryUnit =
    stripInlineBackticks(deck.slides.slide05.hud.primaryUnit) || "트렌드 중요도 지수";
  const isScoreFallback = /^\d+점$/.test(primaryStat.trim());

  const accent = pattern.accentColor;
  const accentSoft = pattern.accentSoft;
  const accentBorder = pattern.accentBorder;
  const textPrimary = theme.isDark ? "#FFFFFF" : "#0B1220";
  const textSecondary = theme.isDark ? "#E2EEFF" : "#1E293B";
  const textMuted = theme.isDark ? "#B7CBE6" : "#334155";
  const dockBg = theme.isDark
    ? theme.id === "liquid-chrome"
      ? "rgba(13, 10, 28, 0.80)"
      : "rgba(7, 15, 38, 0.80)"
    : "rgba(255, 255, 255, 0.88)";
  const dockBorder = theme.isDark
    ? "rgba(226, 232, 240, 0.24)"
    : "rgba(11, 18, 32, 0.14)";
  const pillBg = theme.isDark
    ? "rgba(9, 16, 38, 0.78)"
    : "rgba(255, 255, 255, 0.88)";
  const hairline = theme.isDark
    ? "rgba(226, 232, 240, 0.20)"
    : "rgba(11, 18, 32, 0.14)";
  const scoreBg = theme.isDark ? signal.color : "#0B1220";
  const scoreInk = theme.isDark ? "#0B1220" : "#FFFFFF";
  const scrim = resolveCoverScrim(theme.isDark, templateId);
  const sourceLabel = `${source.shortLabel}${deck.crossSourceCount >= 2 ? ` · ${deck.crossSourceCount}채널` : ""}`;

  function handleCardClick(e: MouseEvent<HTMLElement>) {
    if (!onOpenDeck) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button")) return;
    onOpenDeck(deck, theme.id);
  }

  const renderActions = (compact = false) => (
    <div className="flex items-center gap-2">
      {onOpenDeck && (
        <button
          type="button"
          onClick={() => onOpenDeck(deck, theme.id)}
          className={`inline-flex items-center gap-1 rounded-lg border font-bold transition-opacity hover:opacity-85 ${
            compact ? "px-2 py-0.5 text-[10.5px]" : "px-2 py-1 text-[11px]"
          }`}
          style={{
            backgroundColor: accentSoft,
            borderColor: accentBorder,
            color: accent,
          }}
        >
          <Layers className="h-3 w-3" />
          <span>카드 보기</span>
        </button>
      )}
      <Link
        href={detailHref}
        className="inline-flex items-center gap-0.5 text-[11px] font-bold transition-transform group-hover:translate-x-0.5"
        style={{ color: textPrimary }}
      >
        <span>전문</span>
        <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );

  return (
    <article
      data-card-theme={theme.id}
      data-card-template={templateId}
      data-card-palette={pattern.paletteName}
      onClick={handleCardClick}
      className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-[24px] border transition-transform duration-300 hover:-translate-y-1 ${
        onOpenDeck ? "cursor-pointer" : ""
      }`}
      style={{
        backgroundColor: theme.bg,
        borderColor: dockBorder,
        color: textPrimary,
      }}
    >
      {/* 4:5 Cover Stage (Zero backdrop-filter for 60fps mobile grid scroll) */}
      <div className="relative aspect-[4/5] w-full overflow-hidden">
        <CardPatternBackdrop
          theme={theme}
          pattern={pattern}
          scrim={scrim}
          hoverZoom
        />

        {/* TEMPLATE A: HERO-HOOK */}
        {templateId === "hero-hook" && (
          <div className="relative z-10 flex h-full flex-col justify-between p-4 break-keep sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor: pillBg,
                  borderColor: dockBorder,
                  color: textPrimary,
                }}
              >
                <span
                  className="inline-flex h-4 min-w-[22px] items-center justify-center rounded px-1 font-mono text-[10px] font-extrabold"
                  style={{ backgroundColor: scoreBg, color: scoreInk }}
                >
                  {deck.importanceScore}
                </span>
                <span>{cat?.label ?? deck.category}</span>
              </span>

              <span
                className="rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold"
                style={{
                  backgroundColor: pillBg,
                  borderColor: dockBorder,
                  color: accent,
                }}
              >
                6 SLIDES
              </span>
            </div>

            <div className="space-y-2 py-2">
              <p
                className="line-clamp-1 text-xs font-semibold"
                style={{ color: textSecondary }}
              >
                {stripInlineBackticks(deck.slides.slide01.leadIn)}
              </p>
              <h3 className="font-display text-[25px] font-extrabold leading-[1.15] tracking-[-0.03em] sm:text-[28px]">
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
              className="space-y-2.5 rounded-2xl border p-3.5"
              style={{
                backgroundColor: dockBg,
                borderColor: dockBorder,
                boxShadow: theme.innerHighlight,
              }}
            >
              <p
                className="line-clamp-2 text-[13px] font-bold leading-snug"
                style={{ color: textPrimary }}
              >
                {cleanTitle}
              </p>
              <div
                className="flex items-center justify-between gap-2 border-t pt-2.5 text-[11px] font-bold"
                style={{ borderColor: hairline }}
              >
                <span className="truncate font-mono" style={{ color: textMuted }}>
                  {sourceLabel}
                </span>
                {renderActions()}
              </div>
            </div>
          </div>
        )}

        {/* TEMPLATE B: EDITORIAL-POSTER (Airy full-bleed glass artwork, zero summary box clutter) */}
        {templateId === "editorial-poster" && (
          <div className="relative z-10 flex h-full flex-col justify-between p-4 break-keep sm:p-5">
            {/* Minimal Editorial Masthead */}
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 font-mono text-[10.5px] font-bold tracking-[0.12em] uppercase">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <span style={{ color: textPrimary }}>
                  {cat?.label ?? deck.category}
                </span>
                <span style={{ color: textMuted }}>·</span>
                <span style={{ color: textMuted }}>{deck.importanceScore}P</span>
              </div>

              <span
                className="font-mono text-[10px] font-bold tracking-[0.1em]"
                style={{ color: accent }}
              >
                01 / 06
              </span>
            </div>

            {/* Bottom-Anchored Poster Typography (Open Artwork Above) */}
            <div className="mt-auto space-y-3 pt-10">
              <h3 className="font-display text-[28px] font-extrabold leading-[1.12] tracking-[-0.035em] sm:text-[31px]">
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

              {/* Crisp Hairline Rule with Accent Lead */}
              <div className="flex items-center gap-0">
                <span
                  className="h-[2px] w-10 shrink-0 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <span
                  className="h-px flex-1"
                  style={{ backgroundColor: hairline }}
                />
              </div>

              <p
                className="line-clamp-1 text-[13px] font-semibold leading-snug"
                style={{ color: textSecondary }}
              >
                {cleanTitle}
              </p>

              <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-bold">
                <span className="truncate font-mono" style={{ color: textMuted }}>
                  {sourceLabel}
                </span>
                {renderActions(true)}
              </div>
            </div>
          </div>
        )}

        {/* TEMPLATE C: STAT-SPOTLIGHT (Oversized Tabular Metric Lens + Punchy Headline) */}
        {templateId === "stat-spotlight" && (
          <div className="relative z-10 flex h-full flex-col justify-between p-4 break-keep sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor: pillBg,
                  borderColor: dockBorder,
                  color: textPrimary,
                }}
              >
                <span>{cat?.label ?? deck.category}</span>
              </span>

              <span
                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold"
                style={{
                  backgroundColor: pillBg,
                  borderColor: accentBorder,
                  color: accent,
                }}
              >
                {signal.label} · {deck.importanceScore}
              </span>
            </div>

            {/* Prominent Tabular Metric Lens Block */}
            <div
              className="my-auto space-y-2 rounded-2xl border px-4 py-4 sm:px-5 sm:py-5"
              style={{
                backgroundColor: dockBg,
                borderColor: accentBorder,
                boxShadow: theme.innerHighlight,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-mono text-[10px] font-bold tracking-[0.12em] uppercase"
                  style={{ color: accent }}
                >
                  {isScoreFallback ? "SIGNAL INDEX" : "KEY METRIC"}
                </span>
                <span
                  className="font-mono text-[10px] font-bold"
                  style={{ color: textMuted }}
                >
                  6 SLIDES
                </span>
              </div>

              <div
                className={`font-display font-extrabold leading-none tracking-[-0.035em] tabular-nums ${statDisplaySizeClass(primaryStat)}`}
                style={{ color: textPrimary }}
              >
                {primaryStat}
              </div>

              <p
                className="line-clamp-1 text-xs font-semibold"
                style={{ color: textSecondary }}
              >
                {primaryUnit}
              </p>
            </div>

            {/* Crisp Headline & Minimal Footer Below Lens */}
            <div className="space-y-2.5 pt-2">
              <h3 className="font-display text-[21px] font-extrabold leading-[1.2] tracking-[-0.025em] sm:text-[23px]">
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
                className="flex items-center justify-between gap-2 border-t pt-2.5 text-[11px] font-bold"
                style={{ borderColor: hairline }}
              >
                <span className="truncate font-mono" style={{ color: textMuted }}>
                  {sourceLabel}
                </span>
                {renderActions(true)}
              </div>
            </div>
          </div>
        )}

        {/* TEMPLATE D: SPLIT-EDITORIAL (Top Metadata Band + Vertical Accent Rail + Bottom Takeaway Strip) */}
        {templateId === "split-editorial" && (
          <div className="relative z-10 flex h-full flex-col justify-between break-keep">
            {/* High-Contrast Top Metadata Band */}
            <div
              className="flex items-center justify-between gap-2 border-b px-4 py-3 sm:px-5"
              style={{
                backgroundColor: dockBg,
                borderColor: dockBorder,
              }}
            >
              <div className="flex items-center gap-2 text-[11px] font-bold">
                <span
                  className="inline-flex h-4 min-w-[22px] items-center justify-center rounded px-1 font-mono text-[10px] font-extrabold"
                  style={{ backgroundColor: scoreBg, color: scoreInk }}
                >
                  {deck.importanceScore}
                </span>
                <span style={{ color: textPrimary }}>
                  {cat?.label ?? deck.category}
                </span>
              </div>
              <span
                className="font-mono text-[10px] font-bold tracking-[0.08em]"
                style={{ color: accent }}
              >
                {source.shortLabel} · 6 SLIDES
              </span>
            </div>

            {/* Center Editorial Headline with Strong Vertical Accent Bar */}
            <div className="my-auto px-4 py-4 sm:px-5">
              <div className="flex items-stretch gap-3.5">
                <div
                  aria-hidden="true"
                  className="w-[4px] shrink-0 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <p
                    className="line-clamp-1 font-mono text-[10.5px] font-bold tracking-[0.04em]"
                    style={{ color: accent }}
                  >
                    {stripInlineBackticks(deck.slides.slide01.leadIn)}
                  </p>
                  <h3 className="font-display text-[25px] font-extrabold leading-[1.15] tracking-[-0.03em] sm:text-[27px]">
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
                  <p
                    className="line-clamp-2 pt-0.5 text-[12.5px] font-semibold leading-snug"
                    style={{ color: textSecondary }}
                  >
                    {cleanTitle}
                  </p>
                </div>
              </div>
            </div>

            {/* Structured Bottom Takeaway Strip */}
            <div
              className="space-y-2 border-t px-4 py-3 sm:px-5"
              style={{
                backgroundColor: dockBg,
                borderColor: dockBorder,
              }}
            >
              <p
                className="line-clamp-1 text-[11.5px] font-medium leading-snug"
                style={{ color: textMuted }}
              >
                {cleanOneLiner}
              </p>
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                <span className="truncate font-mono text-[10.5px]" style={{ color: textMuted }}>
                  {deck.crossSourceCount >= 2 ? `${deck.crossSourceCount}채널 교차검증` : signal.label}
                </span>
                {renderActions(true)}
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
