"use client";

import { useState } from "react";
import {
  CARD_NEWS_THEMES,
  COVER_HERO_SCRIM,
  COVER_INNER_SCRIM,
  getCardVisualPattern,
  hexToRgba,
  resolveSafeCoverAccent,
  resolveSafeCoverImageUrl,
  type CardNewsDeck,
  type CardNewsThemeSpec,
  type CardVisualPattern,
} from "@/lib/card-news";
import { CardPatternBackdrop } from "./card-pattern-backdrop";

export const SLIDE_TABS = [
  { index: 0, num: "01", label: "표지" },
  { index: 1, num: "02", label: "대조" },
  { index: 2, num: "03", label: "쟁점" },
  { index: 3, num: "04", label: "원칙" },
  { index: 4, num: "05", label: "지표" },
  { index: 5, num: "06", label: "체크" },
] as const;

function getSlideKicker(deck: CardNewsDeck, slideIndex: number): string {
  switch (slideIndex) {
    case 0:
      return deck.slides.slide01.kicker;
    case 1:
      return deck.slides.slide02.kicker;
    case 2:
      return deck.slides.slide03.kicker;
    case 3:
      return deck.slides.slide04.kicker;
    case 4:
      return deck.slides.slide05.kicker;
    default:
      return deck.slides.slide06.kicker;
  }
}

export function CardNewsSlide({
  deck,
  slideIndex,
  theme,
  pattern: providedPattern,
  preferStudioTexture = false,
  priority = false,
}: {
  deck: CardNewsDeck;
  slideIndex: number;
  theme: CardNewsThemeSpec;
  pattern?: CardVisualPattern;
  preferStudioTexture?: boolean;
  priority?: boolean;
}) {
  const pattern =
    providedPattern ?? getCardVisualPattern(deck.slug, theme.id, deck.category);
  const safeCoverUrl = preferStudioTexture
    ? null
    : resolveSafeCoverImageUrl(deck.coverImageUrl);
  const safeCoverAccent = resolveSafeCoverAccent(deck.coverAccentColor);
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
  const hasCustomCover = Boolean(safeCoverUrl && failedCoverUrl !== safeCoverUrl);

  const baseTheme = hasCustomCover
    ? {
        ...CARD_NEWS_THEMES["fluted-glass"],
        bg: "#06070A",
        surface: "rgba(8, 12, 24, 0.72)",
        surfaceElevated: "rgba(10, 15, 30, 0.84)",
        border: "rgba(226, 232, 240, 0.18)",
        borderSubtle: "rgba(226, 232, 240, 0.12)",
      }
    : theme;
  const resolvedAccent = hasCustomCover
    ? (safeCoverAccent ?? pattern.accentColor)
    : pattern.accentColor;

  const resolvedTheme: CardNewsThemeSpec = {
    ...baseTheme,
    accent: resolvedAccent,
    accentSoft: hasCustomCover
      ? hexToRgba(resolvedAccent, 0.16)
      : pattern.accentSoft,
    accentBorder: hasCustomCover
      ? hexToRgba(resolvedAccent, 0.48)
      : pattern.accentBorder,
  };
  const kicker = getSlideKicker(deck, slideIndex);
  const scrim = hasCustomCover
    ? slideIndex === 0
      ? COVER_HERO_SCRIM
      : COVER_INNER_SCRIM
    : slideIndex === 0
      ? resolvedTheme.coverScrim
      : slideIndex === 5
        ? resolvedTheme.closerScrim
        : resolvedTheme.innerScrim;

  const glassStyle = {
    backgroundColor: resolvedTheme.surface,
    borderColor: resolvedTheme.border,
    boxShadow: resolvedTheme.innerHighlight,
  };

  const elevatedGlassStyle = {
    backgroundColor: resolvedTheme.surfaceElevated,
    borderColor: resolvedTheme.border,
    boxShadow: resolvedTheme.innerHighlight,
  };

  return (
    <article
      aria-label={`카드뉴스 ${slideIndex + 1}번 슬라이드: ${SLIDE_TABS[slideIndex]?.label ?? ""}`}
      data-slide-index={slideIndex}
      data-slide-theme={resolvedTheme.id}
      data-slide-palette={pattern.paletteName}
      className="relative aspect-[4/5] w-full shrink-0 snap-center overflow-hidden rounded-[26px] border select-none"
      style={{
        backgroundColor: resolvedTheme.bg,
        borderColor: resolvedTheme.border,
        color: resolvedTheme.textPrimary,
      }}
    >
      {/* Per-card bespoke Blender 3D cover or generative studio glass pattern */}
      <CardPatternBackdrop
        theme={resolvedTheme}
        pattern={pattern}
        scrim={scrim}
        coverImageUrl={hasCustomCover ? safeCoverUrl : null}
        coverMode={slideIndex === 0 ? "hero" : "inner"}
        onCoverError={() => {
          if (safeCoverUrl) setFailedCoverUrl(safeCoverUrl);
        }}
        priority={priority}
      />

      {/* Content Layer */}
      <div className="relative z-10 flex h-full flex-col justify-between p-5 break-keep sm:p-6">
        {/* Slide Header */}
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex max-w-[78%] truncate rounded-full border px-3 py-1 font-mono text-[12px] font-bold tracking-[0.06em] backdrop-blur-md sm:text-[12.5px]"
            style={{
              backgroundColor: resolvedTheme.surface,
              borderColor: resolvedTheme.border,
              color: resolvedTheme.accent,
            }}
          >
            {kicker}
          </span>
          <span
            className="shrink-0 font-mono text-[12.5px] font-bold tabular-nums sm:text-[13px]"
            style={{ color: resolvedTheme.textSubtle }}
          >
            {String(slideIndex + 1).padStart(2, "0")} / 06
          </span>
        </div>

        {/* Slide Body */}
        <div className="my-auto flex flex-1 flex-col justify-center py-2.5 sm:py-3.5">
          {slideIndex === 0 && (
            <Slide01Body
              deck={deck}
              theme={resolvedTheme}
              elevatedGlassStyle={elevatedGlassStyle}
              hasCustomCover={hasCustomCover}
            />
          )}
          {slideIndex === 1 && (
            <Slide02Body
              deck={deck}
              theme={resolvedTheme}
              glassStyle={glassStyle}
              elevatedGlassStyle={elevatedGlassStyle}
            />
          )}
          {slideIndex === 2 && (
            <Slide03Body
              deck={deck}
              theme={resolvedTheme}
              glassStyle={glassStyle}
              elevatedGlassStyle={elevatedGlassStyle}
            />
          )}
          {slideIndex === 3 && (
            <Slide04Body
              deck={deck}
              theme={resolvedTheme}
              glassStyle={glassStyle}
              elevatedGlassStyle={elevatedGlassStyle}
            />
          )}
          {slideIndex === 4 && (
            <Slide05Body
              deck={deck}
              theme={resolvedTheme}
              glassStyle={glassStyle}
              elevatedGlassStyle={elevatedGlassStyle}
            />
          )}
          {slideIndex === 5 && (
            <Slide06Body
              deck={deck}
              theme={resolvedTheme}
              elevatedGlassStyle={elevatedGlassStyle}
            />
          )}
        </div>

        {/* Slide Footer */}
        <footer
          className="flex items-center justify-between border-t pt-2.5 text-[12px] sm:pt-3 sm:text-[12.5px]"
          style={{ borderColor: resolvedTheme.borderSubtle }}
        >
          <span className="font-display font-bold tracking-[0.12em]">
            {deck.brand.name}
          </span>
          <div className="flex items-center gap-1" aria-hidden="true">
            {SLIDE_TABS.map((tab) => (
              <span
                key={tab.index}
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: tab.index === slideIndex ? 16 : 5,
                  backgroundColor:
                    tab.index === slideIndex ? resolvedTheme.accent : resolvedTheme.border,
                }}
              />
            ))}
          </div>
          <span className="font-mono" style={{ color: resolvedTheme.textSubtle }}>
            {deck.brand.handle}
          </span>
        </footer>
      </div>
    </article>
  );
}

function cleanCardCopy(text: string): string {
  return String(text || "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function slide01HookSizeClass(lines: string[], hasCustomCover: boolean): string {
  const maxLen = Math.max(...lines.map((l) => l.length), 0);
  if (hasCustomCover) {
    if (maxLen <= 12) return "text-[28px] leading-[1.14] sm:text-[35px]";
    if (maxLen <= 16) return "text-[24px] leading-[1.18] sm:text-[30px]";
    return "text-[21px] leading-[1.22] sm:text-[26px]";
  }
  if (maxLen <= 12) return "text-[30px] leading-[1.14] sm:text-[38px]";
  if (maxLen <= 16) return "text-[25.5px] leading-[1.18] sm:text-[32px]";
  return "text-[22.5px] leading-[1.22] sm:text-[27px]";
}

function Slide01Body({
  deck,
  theme,
  elevatedGlassStyle,
  hasCustomCover = false,
}: {
  deck: CardNewsDeck;
  theme: CardNewsThemeSpec;
  elevatedGlassStyle: React.CSSProperties;
  hasCustomCover?: boolean;
}) {
  const s = deck.slides.slide01;
  const hookLines = s.powerHook
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const summaryContext = cleanCardCopy(deck.oneLiner || deck.title);

  if (hasCustomCover) {
    return (
      <div className="mt-auto flex flex-col justify-end gap-2.5 pt-24 sm:pt-32">
        <p
          className="text-[13.5px] font-bold sm:text-[15px]"
          style={{
            color: theme.accent,
            textShadow: "0 1px 12px rgba(4, 6, 11, 0.95)",
          }}
        >
          {s.leadIn}
        </p>

        <h3
          className={`font-display font-extrabold tracking-[-0.03em] break-keep [overflow-wrap:anywhere] ${slide01HookSizeClass(
            hookLines,
            true
          )}`}
          style={{ textShadow: "0 2px 18px rgba(0, 0, 0, 0.76)" }}
        >
          {hookLines.map((line, idx) => {
            const isHighlighted =
              idx === 1 || (s.accentHighlight && line.includes(s.accentHighlight));
            return (
              <span
                key={idx}
                className="block"
                style={{
                  color: isHighlighted ? theme.accent : "#FFFFFF",
                }}
              >
                {line}
              </span>
            );
          })}
        </h3>

        <div className="flex items-center">
          <span
            className="h-[2.5px] w-12 shrink-0 rounded-full"
            style={{ backgroundColor: theme.accent }}
          />
          <span
            className="h-px flex-1"
            style={{ backgroundColor: "rgba(226, 232, 240, 0.16)" }}
          />
        </div>

        <p className="line-clamp-2 text-[13.5px] font-medium leading-[1.5] text-slate-100 sm:text-[15px]">
          {summaryContext}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span
            className="inline-flex rounded-full border px-3 py-1 text-[12.5px] font-bold backdrop-blur-md sm:text-[13.5px]"
            style={{
              backgroundColor: theme.accentSoft,
              borderColor: theme.accentBorder,
              color: "#FFFFFF",
            }}
          >
            {s.subTag}
          </span>
          <span
            className="inline-flex items-center rounded-full px-3.5 py-1.5 text-[12.5px] font-extrabold sm:text-[13.5px]"
            style={{
              background: theme.ctaGradient ?? theme.ctaBg,
              color: theme.ctaInk,
            }}
          >
            {s.swipeCue}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col justify-between gap-3.5">
      <div className="space-y-2.5 pt-1 sm:space-y-3 sm:pt-2">
        <p
          className="text-[14px] font-bold sm:text-[16px]"
          style={{ color: theme.accent }}
        >
          {s.leadIn}
        </p>

        <h3
          className={`font-display font-extrabold tracking-[-0.03em] break-keep [overflow-wrap:anywhere] ${slide01HookSizeClass(
            hookLines,
            false
          )}`}
        >
          {hookLines.map((line, idx) => {
            const isHighlighted =
              idx === 1 || (s.accentHighlight && line.includes(s.accentHighlight));
            return (
              <span
                key={idx}
                className="block"
                style={{
                  color: isHighlighted ? theme.accent : theme.textPrimary,
                }}
              >
                {line}
              </span>
            );
          })}
        </h3>

        <div className="pt-0.5">
          <span
            className="inline-flex rounded-full border px-3.5 py-1.5 text-[13px] font-bold backdrop-blur-md sm:text-[14.5px]"
            style={{
              backgroundColor: theme.accentSoft,
              borderColor: theme.accentBorder,
              color: theme.textPrimary,
            }}
          >
            {s.subTag}
          </span>
        </div>
      </div>

      {/* Bottom Frosted Summary Dock (Clean 1-2 line oneLiner context — zero redundant double title) */}
      <div
        className="space-y-3 rounded-2xl border p-4 backdrop-blur-md sm:p-5"
        style={elevatedGlassStyle}
      >
        <p
          className="line-clamp-3 text-[14.5px] font-medium leading-[1.54] sm:text-[15.5px]"
          style={{ color: theme.textPrimary }}
        >
          {summaryContext}
        </p>
        <div className="pt-0.5">
          <span
            className="inline-flex items-center rounded-full px-3.5 py-1.5 text-[12.5px] font-extrabold sm:text-[13.5px]"
            style={{
              background: theme.ctaGradient ?? theme.ctaBg,
              color: theme.ctaInk,
            }}
          >
            {s.swipeCue}
          </span>
        </div>
      </div>
    </div>
  );
}

function Slide02Body({
  deck,
  theme,
  glassStyle,
  elevatedGlassStyle,
}: {
  deck: CardNewsDeck;
  theme: CardNewsThemeSpec;
  glassStyle: React.CSSProperties;
  elevatedGlassStyle: React.CSSProperties;
}) {
  const s = deck.slides.slide02;

  return (
    <div className="flex h-full flex-col justify-between gap-2.5">
      <div>
        <p className="text-[13px] font-semibold sm:text-[14.5px]" style={{ color: theme.textSubtle }}>
          {s.leadIn}
        </p>
        <h3 className="mt-0.5 font-display text-[22px] font-extrabold leading-[1.18] tracking-tight sm:text-[26px]">
          {s.title}
        </h3>
      </div>

      {/* Full-width TOP Before Band */}
      <div
        className="space-y-2 rounded-2xl border p-3.5 backdrop-blur-md sm:p-4"
        style={{
          ...glassStyle,
          borderColor: theme.errorBorder,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="rounded-full border px-2.5 py-0.5 font-mono text-[12px] font-bold sm:text-[12.5px]"
            style={{
              backgroundColor: theme.errorSoft,
              borderColor: theme.errorBorder,
              color: theme.error,
            }}
          >
            {s.before.label}
          </span>
          <span className="truncate font-mono text-[12px]" style={{ color: theme.textSubtle }}>
            {s.before.uiTitle}
          </span>
        </div>
        <ul className="space-y-1.5">
          {s.before.points.slice(0, 3).map((point, idx) => (
            <li
              key={idx}
              className="flex items-baseline justify-between gap-2 text-[13.5px] font-semibold leading-[1.38] sm:text-[15px]"
            >
              <span className="min-w-0">
                <span className="mr-1.5 font-mono" style={{ color: theme.error }}>
                  ×
                </span>
                {point}
              </span>
              {s.before.uiLines[idx] && (
                <span
                  className="hidden max-w-[38%] shrink-0 truncate font-mono text-[12px] sm:inline"
                  style={{ color: theme.textSubtle }}
                >
                  {s.before.uiLines[idx]}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Full-width BOTTOM After Band */}
      <div
        className="space-y-2 rounded-2xl border p-3.5 backdrop-blur-md sm:p-4"
        style={{
          ...elevatedGlassStyle,
          borderColor: theme.accentBorder,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="rounded-full border px-2.5 py-0.5 font-mono text-[12px] font-bold sm:text-[12.5px]"
            style={{
              backgroundColor: theme.accentSoft,
              borderColor: theme.accentBorder,
              color: theme.accent,
            }}
          >
            {s.after.label}
          </span>
          <span className="truncate font-mono text-[12px]" style={{ color: theme.textSubtle }}>
            {s.after.uiTitle}
          </span>
        </div>
        <ul className="space-y-1.5">
          {s.after.points.slice(0, 3).map((point, idx) => (
            <li
              key={idx}
              className="flex items-baseline justify-between gap-2 text-[13.5px] font-semibold leading-[1.38] sm:text-[15px]"
            >
              <span className="min-w-0">
                <span className="mr-1.5 font-mono" style={{ color: theme.accent }}>
                  ✓
                </span>
                {point}
              </span>
              {s.after.uiLines[idx] && (
                <span
                  className="hidden max-w-[38%] shrink-0 truncate font-mono text-[12px] font-semibold sm:inline"
                  style={{ color: theme.accent }}
                >
                  {s.after.uiLines[idx]}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>

      <p
        className="rounded-xl border px-3.5 py-2 text-[13px] font-bold leading-snug backdrop-blur-sm sm:text-[14px]"
        style={{
          ...glassStyle,
          color: theme.accent,
        }}
      >
        {s.footer}
      </p>
    </div>
  );
}

function Slide03Body({
  deck,
  theme,
  glassStyle,
  elevatedGlassStyle,
}: {
  deck: CardNewsDeck;
  theme: CardNewsThemeSpec;
  glassStyle: React.CSSProperties;
  elevatedGlassStyle: React.CSSProperties;
}) {
  const s = deck.slides.slide03;

  return (
    <div className="flex h-full flex-col justify-between gap-2.5">
      <div>
        <p className="text-[13px] font-semibold sm:text-[14.5px]" style={{ color: theme.textSubtle }}>
          {s.leadIn}
        </p>
        <h3 className="mt-0.5 font-display text-[22px] font-extrabold leading-[1.18] tracking-tight sm:text-[26px]">
          {s.title}
        </h3>
      </div>

      <div className="grid flex-1 grid-cols-2 gap-2.5 sm:gap-3">
        {s.items.slice(0, 4).map((item, idx) => (
          <div
            key={`${item.name}-${idx}`}
            className="flex flex-col justify-between rounded-2xl border p-3 backdrop-blur-md sm:p-3.5"
            style={idx === 0 ? elevatedGlassStyle : glassStyle}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span
                  className="font-mono text-[12px] font-bold"
                  style={{ color: theme.textSubtle }}
                >
                  0{idx + 1}
                </span>
                <span
                  className="truncate rounded-full border px-2 py-0.5 font-mono text-[12px] font-bold sm:text-[12.5px]"
                  style={{
                    backgroundColor: theme.accentSoft,
                    borderColor: theme.accentBorder,
                    color: theme.accent,
                  }}
                >
                  {item.verdict}
                </span>
              </div>
              <h4 className="line-clamp-2 text-[15px] font-extrabold leading-[1.28] sm:text-[17px]">
                {item.name}
              </h4>
            </div>
            <p
              className="mt-1.5 line-clamp-3 text-[12.5px] leading-[1.42] sm:text-[13.5px]"
              style={{ color: theme.textMuted }}
            >
              {item.detail}
            </p>
          </div>
        ))}
      </div>

      <p
        className="rounded-xl border px-3.5 py-2 text-[13px] font-bold leading-snug backdrop-blur-sm sm:text-[14px]"
        style={{
          ...glassStyle,
          borderColor: theme.accentBorder,
          color: theme.accent,
        }}
      >
        {s.cliffhangerFooter}
      </p>
    </div>
  );
}

function Slide04Body({
  deck,
  theme,
  glassStyle,
  elevatedGlassStyle,
}: {
  deck: CardNewsDeck;
  theme: CardNewsThemeSpec;
  glassStyle: React.CSSProperties;
  elevatedGlassStyle: React.CSSProperties;
}) {
  const s = deck.slides.slide04;

  return (
    <div className="flex h-full flex-col justify-between gap-2.5">
      <div>
        <p className="text-[13px] font-semibold sm:text-[14.5px]" style={{ color: theme.textSubtle }}>
          {s.leadIn}
        </p>
        <h3 className="mt-0.5 font-display text-[22px] font-extrabold leading-[1.18] tracking-tight sm:text-[26px]">
          {s.title}
        </h3>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-2.5 sm:gap-3">
        {s.bands.slice(0, 3).map((band, idx) => (
          <div
            key={band.step}
            className="rounded-2xl border p-3.5 backdrop-blur-md sm:p-4"
            style={{
              ...(idx === 0 ? elevatedGlassStyle : glassStyle),
              borderColor: idx === 0 ? theme.accentBorder : theme.border,
            }}
          >
            <div className="flex items-center gap-2">
              <span
                className="shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[12px] font-bold"
                style={{
                  backgroundColor: theme.accentSoft,
                  borderColor: theme.accentBorder,
                  color: theme.accent,
                }}
              >
                {band.step}
              </span>
              <h4 className="truncate text-[15px] font-extrabold sm:text-[17px]">
                {band.label}
              </h4>
            </div>
            <p
              className="mt-1.5 line-clamp-2 text-[13px] leading-[1.48] sm:text-[14.5px]"
              style={{ color: theme.textMuted }}
            >
              {band.formula}
            </p>
          </div>
        ))}
      </div>

      <p
        className="rounded-xl border px-3.5 py-2 font-mono text-[12.5px] font-bold leading-snug backdrop-blur-sm sm:text-[13.5px]"
        style={{
          backgroundColor: theme.accentSoft,
          borderColor: theme.accentBorder,
          color: theme.accent,
        }}
      >
        {s.lockRule}
      </p>
    </div>
  );
}

function Slide05Body({
  deck,
  theme,
  glassStyle,
  elevatedGlassStyle,
}: {
  deck: CardNewsDeck;
  theme: CardNewsThemeSpec;
  glassStyle: React.CSSProperties;
  elevatedGlassStyle: React.CSSProperties;
}) {
  const s = deck.slides.slide05;

  return (
    <div className="flex h-full flex-col justify-between gap-2.5">
      <div>
        <p className="text-[13px] font-semibold sm:text-[14.5px]" style={{ color: theme.textSubtle }}>
          {s.leadIn}
        </p>
        <h3 className="mt-0.5 font-display text-[22px] font-extrabold leading-[1.18] tracking-tight sm:text-[26px]">
          {s.title}
        </h3>
      </div>

      {/* 3-Step Flow */}
      <div className="grid grid-cols-3 gap-2">
        {s.steps.slice(0, 3).map((step) => (
          <div
            key={step.num}
            className="rounded-xl border p-2.5 backdrop-blur-md sm:p-3"
            style={glassStyle}
          >
            <p className="font-mono text-[12px] font-bold" style={{ color: theme.accent }}>
              {step.num}
            </p>
            <p className="mt-0.5 truncate text-[13.5px] font-extrabold sm:text-[15px]">
              {step.title}
            </p>
            <p
              className="mt-0.5 truncate font-mono text-[12px] font-semibold"
              style={{ color: theme.textSubtle }}
            >
              {step.metric}
            </p>
          </div>
        ))}
      </div>

      {/* Hero KPI + 4 Progress Bars */}
      <div
        className="flex flex-1 flex-col justify-between rounded-2xl border p-4 backdrop-blur-md sm:p-4.5"
        style={{
          ...elevatedGlassStyle,
          borderColor: theme.accentBorder,
        }}
      >
        <div>
          <p className="font-mono text-[12px] font-bold tracking-wider" style={{ color: theme.accent }}>
            {s.hud.label}
          </p>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="font-display text-[34px] font-extrabold leading-none tracking-tight sm:text-[42px]">
              {s.hud.primaryStat}
            </span>
            <span className="truncate text-[13.5px] font-semibold sm:text-[15px]" style={{ color: theme.textMuted }}>
              {s.hud.primaryUnit}
            </span>
          </div>
        </div>

        <div className="mt-2.5 space-y-2">
          {s.hud.bars.slice(0, 4).map((bar) => (
            <div key={bar.label} className="space-y-1">
              <div className="flex items-center justify-between text-[12.5px] font-semibold sm:text-[13.5px]">
                <span>{bar.label}</span>
                <span
                  className="font-mono tabular-nums"
                  style={{ color: bar.highlight ? theme.accent : theme.textMuted }}
                >
                  {bar.value}%
                </span>
              </div>
              <div
                className="h-2.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: theme.borderSubtle }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(8, Math.min(100, bar.value))}%`,
                    backgroundColor: bar.highlight ? theme.accent : theme.textMuted,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="truncate text-[12.5px] font-semibold sm:text-[13px]" style={{ color: theme.textSubtle }}>
        {s.footer}
      </p>
    </div>
  );
}

function Slide06Body({
  deck,
  theme,
  elevatedGlassStyle,
}: {
  deck: CardNewsDeck;
  theme: CardNewsThemeSpec;
  elevatedGlassStyle: React.CSSProperties;
}) {
  const s = deck.slides.slide06;
  const titleLines = s.title
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <div>
        <p className="text-[13.5px] font-semibold sm:text-[15px]" style={{ color: theme.textMuted }}>
          {s.leadIn}
        </p>
        <h3 className="mt-1 font-display text-[26px] font-extrabold leading-[1.15] tracking-tight sm:text-[32px]">
          {titleLines.map((line, idx) => (
            <span
              key={idx}
              className="block"
              style={{ color: idx === 1 ? theme.accent : theme.textPrimary }}
            >
              {line}
            </span>
          ))}
        </h3>
      </div>

      <ol className="space-y-2.5">
        {s.checklist.slice(0, 3).map((item, idx) => (
          <li
            key={idx}
            className="flex items-center gap-3 rounded-2xl border p-3 backdrop-blur-md sm:p-3.5"
            style={elevatedGlassStyle}
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-[13px] font-extrabold"
              style={{
                backgroundColor: theme.accentSoft,
                borderColor: theme.accentBorder,
                color: theme.accent,
              }}
            >
              0{idx + 1}
            </span>
            <span className="text-[14px] font-bold leading-[1.38] sm:text-[15.5px]">
              {item}
            </span>
          </li>
        ))}
      </ol>

      <div className="space-y-2 text-center">
        <div
          className="flex w-full items-center justify-center rounded-2xl px-4 py-3.5 text-[14px] font-extrabold sm:text-[15.5px]"
          style={{
            background: theme.ctaGradient ?? theme.ctaBg,
            color: theme.ctaInk,
          }}
        >
          {s.ctaText}
        </div>
        <p className="text-[12.5px] font-medium sm:text-[13.5px]" style={{ color: theme.textMuted }}>
          {s.ctaSub}
        </p>
      </div>
    </div>
  );
}
