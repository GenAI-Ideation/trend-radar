"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Film,
  Layers,
  Loader2,
  Palette,
  Sparkles,
} from "lucide-react";
import {
  CARD_NEWS_THEMES,
  CARD_NEWS_THEME_LIST,
  DEFAULT_CARD_NEWS_THEME,
  formatInstagramCaption,
  formatReelsScript,
  formatXPost,
  getCardVisualPattern,
  stripInlineBackticks,
  type CardNewsDeck,
  type CardNewsThemeId,
} from "@/lib/card-news";
import type { CardExportScale } from "@/lib/card-news/canvas-export";
import { CATEGORY_META, SIGNAL_META } from "@/lib/constants";
import { getNativeShell, trackMonetizeEvent } from "@/lib/monetize";
import { NativeShareButton } from "@/components/monetize/native-share-button";
import { CardNewsSlide, SLIDE_TABS } from "./card-news-slide";

type CopyKind = "instagram" | "x" | "reels";

export function CardNewsDeckViewer({
  deck,
  initialTheme,
  mode = "detail",
  screen = "card_deck",
  onThemeChange,
}: {
  deck: CardNewsDeck;
  initialTheme?: CardNewsThemeId;
  mode?: "hero" | "detail" | "modal";
  screen?: string;
  onThemeChange?: (theme: CardNewsThemeId) => void;
}) {
  const [localThemeId, setLocalThemeId] = useState<CardNewsThemeId>(
    initialTheme ?? deck.defaultTheme ?? DEFAULT_CARD_NEWS_THEME
  );
  const [activeSlide, setActiveSlide] = useState(0);
  const [exportScale, setExportScale] = useState<CardExportScale>(1);
  const [exportState, setExportState] = useState<
    | { kind: "idle" }
    | { kind: "single" }
    | { kind: "all"; completed: number; total: number }
    | { kind: "done"; message: string }
    | { kind: "error"; message: string }
  >({ kind: "idle" });
  const [copiedKind, setCopiedKind] = useState<CopyKind | null>(null);

  const trackRef = useRef<HTMLDivElement | null>(null);

  // Use controlled theme when parent passes both initialTheme & onThemeChange
  const themeId = onThemeChange && initialTheme ? initialTheme : localThemeId;

  useEffect(() => {
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: "auto" });
    }
  }, [deck.slug]);

  const theme = CARD_NEWS_THEMES[themeId];
  const pattern = getCardVisualPattern(deck.slug, theme.id, deck.category);
  const cleanTitle = stripInlineBackticks(deck.title);
  const cleanOneLiner = stripInlineBackticks(deck.oneLiner);
  const categoryMeta = CATEGORY_META[deck.category];
  const signalMeta = SIGNAL_META[deck.signalStrength];

  const scrollToSlide = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(5, index));
    setActiveSlide(clamped);
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({
      left: clamped * track.clientWidth,
      behavior: "smooth",
    });
  }, []);

  function handleTrackScroll() {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const nextIdx = Math.round(track.scrollLeft / track.clientWidth);
    if (nextIdx !== activeSlide && nextIdx >= 0 && nextIdx <= 5) {
      setActiveSlide(nextIdx);
    }
  }

  function handleSelectTheme(nextTheme: CardNewsThemeId) {
    setLocalThemeId(nextTheme);
    onThemeChange?.(nextTheme);
    void getNativeShell().haptic("selection");
  }

  async function handleCopy(kind: CopyKind) {
    const text =
      kind === "instagram"
        ? formatInstagramCaption(deck)
        : kind === "x"
          ? formatXPost(deck)
          : formatReelsScript(deck);

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }

      setCopiedKind(kind);
      void getNativeShell().haptic("success");
      trackMonetizeEvent("core_action", {
        actionName: `copy_${kind}_caption`,
        screen,
      });
      window.setTimeout(() => {
        setCopiedKind((prev) => (prev === kind ? null : prev));
      }, 2200);
    } catch {
      setExportState({ kind: "error", message: "클립보드 복사에 실패했습니다." });
    }
  }

  async function handleExportSingle() {
    if (exportState.kind === "single" || exportState.kind === "all") return;
    setExportState({ kind: "single" });
    try {
      const { exportSlidePng } = await import("@/lib/card-news/canvas-export");
      await exportSlidePng(deck, activeSlide, themeId, exportScale);
      void getNativeShell().haptic("success");
      trackMonetizeEvent("core_action", {
        actionName: "download_card_png_single",
        screen,
        value: exportScale,
      });
      setExportState({
        kind: "done",
        message: `슬라이드 0${activeSlide + 1} PNG 저장 완료 (${exportScale === 2 ? "2160×2700" : "1080×1350"})`,
      });
      window.setTimeout(() => setExportState({ kind: "idle" }), 3200);
    } catch {
      setExportState({
        kind: "error",
        message: "이미지 저장 중 오류가 발생했습니다.",
      });
    }
  }

  async function handleExportAll() {
    if (exportState.kind === "single" || exportState.kind === "all") return;
    setExportState({ kind: "all", completed: 0, total: 6 });
    try {
      const { exportAllSlidesPng } = await import("@/lib/card-news/canvas-export");
      await exportAllSlidesPng(deck, themeId, exportScale, (completed, total) => {
        setExportState({ kind: "all", completed, total });
      });
      void getNativeShell().haptic("success");
      trackMonetizeEvent("core_action", {
        actionName: "download_card_png_all",
        screen,
        value: exportScale,
      });
      setExportState({
        kind: "done",
        message: `카드뉴스 6장 전체 PNG 저장 완료 (${exportScale === 2 ? "2160×2700" : "1080×1350"})`,
      });
      window.setTimeout(() => setExportState({ kind: "idle" }), 3600);
    } catch {
      setExportState({
        kind: "error",
        message: "전체 이미지 저장 중 오류가 발생했습니다.",
      });
    }
  }

  const isExporting = exportState.kind === "single" || exportState.kind === "all";

  return (
    <section
      aria-label={`${deck.title} 6장 카드뉴스`}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          scrollToSlide(activeSlide - 1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          scrollToSlide(activeSlide + 1);
        }
      }}
      tabIndex={0}
      className="obs-panel-strong relative overflow-hidden rounded-3xl p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 sm:p-6 lg:p-8"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
        {/* Left: Swipeable 4:5 Card News Stage */}
        <div className="mx-auto w-full max-w-[440px] space-y-3.5 lg:col-span-6 lg:max-w-[460px]">
          <div className="relative">
            {/* Horizontal Scroll-Snap Track */}
            <div
              ref={trackRef}
              onScroll={handleTrackScroll}
              className="flex snap-x snap-mandatory overflow-x-auto rounded-[26px] [scrollbar-width:none] [touch-action:pan-y] [&::-webkit-scrollbar]:hidden"
            >
              {SLIDE_TABS.map((tab) => (
                <div key={tab.index} className="w-full shrink-0 snap-center">
                  <CardNewsSlide
                    deck={deck}
                    slideIndex={tab.index}
                    theme={theme}
                    pattern={pattern}
                    priority={tab.index === 0}
                  />
                </div>
              ))}
            </div>

            {/* Desktop Prev / Next Floating Controls */}
            <button
              type="button"
              onClick={() => scrollToSlide(activeSlide - 1)}
              disabled={activeSlide === 0}
              aria-label="이전 슬라이드"
              className="absolute top-1/2 left-2.5 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/60 text-white backdrop-blur-md transition-all hover:bg-slate-950/80 disabled:pointer-events-none disabled:opacity-0 sm:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToSlide(activeSlide + 1)}
              disabled={activeSlide === 5}
              aria-label="다음 슬라이드"
              className="absolute top-1/2 right-2.5 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/60 text-white backdrop-blur-md transition-all hover:bg-slate-950/80 disabled:pointer-events-none disabled:opacity-0 sm:inline-flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Clickable 01..06 Slide Tabs */}
          <div
            role="tablist"
            aria-label="카드뉴스 슬라이드 선택"
            className="grid grid-cols-6 gap-1.5"
          >
            {SLIDE_TABS.map((tab) => {
              const isActive = activeSlide === tab.index;
              return (
                <button
                  key={tab.index}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => scrollToSlide(tab.index)}
                  className={`flex flex-col items-center justify-center rounded-xl border py-1.5 text-center transition-all ${
                    isActive
                      ? "border-sky-400/60 bg-sky-400/15 text-[var(--ink-primary)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span className="font-mono text-[10px] font-bold">
                    {tab.num}
                  </span>
                  <span className="text-[11px] font-semibold">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Studio Controls (Theme Switcher, PNG Export, SNS Copy, Reading CTA) */}
        <div className="flex flex-col justify-between space-y-5 lg:col-span-6">
          {/* Header Meta */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              {mode === "hero" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-400/15 px-2.5 py-0.5 text-sky-600 dark:text-sky-300">
                  <Sparkles className="h-3 w-3" />
                  오늘의 TOP 1 카드뉴스
                </span>
              )}
              <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[var(--ink-secondary)]">
                {categoryMeta?.label ?? deck.category}
              </span>
              <span
                className="rounded-full border px-2.5 py-0.5 font-mono text-[11px]"
                style={{
                  borderColor: `${signalMeta?.color ?? "#7DD3FC"}55`,
                  color: signalMeta?.color ?? "#7DD3FC",
                }}
              >
                중요도 {deck.importanceScore}점
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                카드 점수 {deck.score.totalScore}/100
              </span>
            </div>

            {mode === "hero" ? (
              <h1 className="break-keep text-2xl font-bold leading-[1.28] tracking-tight text-[var(--ink-primary)] sm:text-[30px]">
                <Link
                  href={`/trends/${deck.slug}?theme=${themeId}`}
                  className="transition-colors hover:text-sky-500 dark:hover:text-sky-300"
                >
                  {cleanTitle}
                </Link>
              </h1>
            ) : (
              <h2 className="break-keep text-xl font-bold leading-[1.3] tracking-tight text-[var(--ink-primary)] sm:text-2xl">
                {cleanTitle}
              </h2>
            )}

            <p className="break-keep text-sm leading-relaxed text-[var(--ink-secondary)]">
              {cleanOneLiner}
            </p>
          </div>

          {/* 4-Theme Live Glass Switcher */}
          <div className="space-y-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[var(--ink-primary)]">
                <Palette className="h-3.5 w-3.5 text-sky-400" />
                글래스 스튜디오 테마
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                {theme.tagline}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="카드뉴스 테마 선택"
              className="grid grid-cols-2 gap-2"
            >
              {CARD_NEWS_THEME_LIST.map((preset) => {
                const selected = preset.id === themeId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleSelectTheme(preset.id)}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all ${
                      selected
                        ? "border-sky-400/70 bg-sky-400/15 text-[var(--ink-primary)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-glass)] text-[var(--ink-secondary)] hover:border-sky-400/40 hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 rounded-full border border-white/30"
                      style={{
                        background: `linear-gradient(135deg, ${preset.swatchColors[0]} 0%, ${preset.swatchColors[1]} 55%, ${preset.swatchColors[2]} 100%)`,
                      }}
                    />
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PNG Export Controls (Client Canvas 2D — zero server cost) */}
          <div className="space-y-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-primary)]">
                <Download className="h-3.5 w-3.5 text-sky-400" />
                4:5 카드뉴스 PNG 내보내기
              </span>

              <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-glass)] p-0.5 font-mono text-[10.5px]">
                <button
                  type="button"
                  onClick={() => setExportScale(1)}
                  className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
                    exportScale === 1
                      ? "bg-sky-400/20 text-sky-600 dark:text-sky-200"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  1080×1350
                </button>
                <button
                  type="button"
                  onClick={() => setExportScale(2)}
                  className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
                    exportScale === 2
                      ? "bg-sky-400/20 text-sky-600 dark:text-sky-200"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  2160×2700 HD
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => void handleExportSingle()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--ink-primary)] px-3.5 py-2.5 text-xs font-bold text-[var(--bg-void)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exportState.kind === "single" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>현재 카드 PNG 저장 (0{activeSlide + 1})</span>
              </button>

              <button
                type="button"
                disabled={isExporting}
                onClick={() => void handleExportAll()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/45 bg-sky-400/12 px-3.5 py-2.5 text-xs font-bold text-sky-700 transition-colors hover:bg-sky-400/20 disabled:cursor-not-allowed disabled:opacity-60 dark:text-sky-200"
              >
                {exportState.kind === "all" ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>
                      저장 중 ({exportState.completed}/{exportState.total})
                    </span>
                  </>
                ) : (
                  <>
                    <Layers className="h-3.5 w-3.5" />
                    <span>6장 전체 저장</span>
                  </>
                )}
              </button>
            </div>

            {exportState.kind === "done" && (
              <p role="status" className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                {exportState.message}
              </p>
            )}
            {exportState.kind === "error" && (
              <p role="alert" className="text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                {exportState.message}
              </p>
            )}
          </div>

          {/* 1-Click SNS Caption Copy + Share */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopy("instagram")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-sky-400/50"
              >
                {copiedKind === "instagram" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-sky-500 dark:text-sky-300" />
                )}
                <span>
                  {copiedKind === "instagram" ? "복사됨" : "인스타·스레드 캡션 복사"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopy("x")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-sky-400/50"
              >
                {copiedKind === "x" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-sky-500 dark:text-sky-300" />
                )}
                <span>{copiedKind === "x" ? "복사됨" : "X 포스트 복사"}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopy("reels")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-sky-400/50"
              >
                {copiedKind === "reels" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Film className="h-3.5 w-3.5 text-sky-500 dark:text-sky-300" />
                )}
                <span>
                  {copiedKind === "reels" ? "복사됨" : "30초 릴스 대본 복사"}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-3.5">
              <NativeShareButton
                title={cleanTitle}
                text={cleanOneLiner}
                path={`/trends/${deck.slug}?theme=${themeId}`}
                screen={screen}
              />

              {mode === "detail" ? (
                <a
                  href="#editorial-deep-dive"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-400/12 px-4 py-2 text-xs font-bold text-sky-700 transition-colors hover:bg-sky-400/20 dark:text-sky-200"
                >
                  <span>심층 분석 원문 읽기</span>
                  <ArrowDown className="h-3.5 w-3.5" />
                </a>
              ) : (
                <Link
                  href={`/trends/${deck.slug}?theme=${themeId}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-300 px-4 py-2 text-xs font-extrabold text-slate-950 transition-transform hover:scale-[1.01] hover:bg-sky-200"
                >
                  <span>심층 분석 · 비교표 전문 보기</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
