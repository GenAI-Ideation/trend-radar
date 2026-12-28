"use client";

import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import {
  CARD_NEWS_THEMES,
  DEFAULT_CARD_NEWS_THEME,
  type CardNewsDeck,
  type CardNewsThemeId,
} from "@/lib/card-news";
import { CATEGORY_META, SIGNAL_META, SOURCE_META } from "@/lib/constants";

export function CardNewsCoverCard({
  deck,
  themeId = DEFAULT_CARD_NEWS_THEME,
  onOpenDeck,
}: {
  deck: CardNewsDeck;
  themeId?: CardNewsThemeId;
  onOpenDeck?: (deck: CardNewsDeck) => void;
}) {
  const theme = CARD_NEWS_THEMES[themeId] ?? CARD_NEWS_THEMES["fluted-glass"];
  const cat = CATEGORY_META[deck.category];
  const signal = SIGNAL_META[deck.signalStrength] ?? SIGNAL_META.notable;
  const source = SOURCE_META[deck.primarySource] ?? SOURCE_META.web;

  const hookLines = deck.slides.slide01.powerHook
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <article
      className="group relative flex h-full flex-col justify-between overflow-hidden rounded-[24px] border transition-transform duration-300 hover:-translate-y-1"
      style={{
        backgroundColor: theme.bg,
        borderColor: theme.border,
        color: theme.textPrimary,
      }}
    >
      {/* 4:5 Cover Artwork Stage (Zero backdrop-filter for 60fps mobile grid scroll) */}
      <div className="relative aspect-[4/5] w-full overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={theme.studioImage}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: theme.coverScrim }}
        />

        <div className="relative z-10 flex h-full flex-col justify-between p-4 break-keep sm:p-5">
          {/* Top Badges */}
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
                color: theme.textPrimary,
              }}
            >
              <span
                className="inline-flex h-4 min-w-[22px] items-center justify-center rounded px-1 font-mono text-[10px] font-extrabold text-slate-950"
                style={{ backgroundColor: signal.color }}
              >
                {deck.importanceScore}
              </span>
              <span>{cat?.label ?? deck.category}</span>
            </span>

            <span
              className="rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold"
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.accent,
              }}
            >
              6 SLIDES
            </span>
          </div>

          {/* Center Power Hook */}
          <Link href={`/trends/${deck.slug}`} className="block space-y-2 py-2">
            <p
              className="line-clamp-1 text-xs font-semibold"
              style={{ color: theme.textMuted }}
            >
              {deck.slides.slide01.leadIn}
            </p>
            <h3 className="font-display text-[26px] font-extrabold leading-[1.14] tracking-[-0.03em] sm:text-[28px]">
              {hookLines.map((line, idx) => (
                <span
                  key={idx}
                  className="block"
                  style={{
                    color: idx === 1 ? theme.accent : theme.textPrimary,
                  }}
                >
                  {line}
                </span>
              ))}
            </h3>
          </Link>

          {/* Bottom Summary Glass Dock */}
          <div
            className="space-y-2.5 rounded-2xl border p-3.5"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
              boxShadow: theme.innerHighlight,
            }}
          >
            <Link href={`/trends/${deck.slug}`} className="block">
              <p className="line-clamp-2 text-[13.5px] font-bold leading-snug transition-opacity group-hover:opacity-90">
                {deck.title.replace(/`([^`]+)`/g, "$1")}
              </p>
            </Link>

            <div
              className="flex items-center justify-between gap-2 border-t pt-2.5 text-[11px] font-bold"
              style={{ borderColor: theme.borderSubtle }}
            >
              <span className="font-mono" style={{ color: theme.textSubtle }}>
                {source.shortLabel}
                {deck.crossSourceCount >= 2 ? ` · ${deck.crossSourceCount}채널` : ""}
              </span>

              <div className="flex items-center gap-2.5">
                {onOpenDeck && (
                  <button
                    type="button"
                    onClick={() => onOpenDeck(deck)}
                    className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-opacity hover:opacity-85"
                    style={{
                      backgroundColor: theme.accentSoft,
                      borderColor: theme.accentBorder,
                      color: theme.accent,
                    }}
                  >
                    <Layers className="h-3 w-3" />
                    <span>카드 보기</span>
                  </button>
                )}
                <Link
                  href={`/trends/${deck.slug}`}
                  className="inline-flex items-center gap-0.5 transition-transform group-hover:translate-x-0.5"
                  style={{ color: theme.textPrimary }}
                >
                  <span>전문</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
