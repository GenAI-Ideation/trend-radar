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
} from "lucide-react";
import {
  CARD_NEWS_THEMES,
  CARD_NEWS_THEME_LIST,
  DEFAULT_CARD_NEWS_THEME,
  formatInstagramCaption,
  formatReelsScript,
  formatXPost,
  getCardVisualPattern,
  resolveSafeCoverAccent,
  resolveSafeCoverImageUrl,
  stripInlineBackticks,
  type CardNewsDeck,
  type CardNewsThemeId,
} from "@/lib/card-news";
import type { CardExportScale } from "@/lib/card-news/canvas-export";
import { CATEGORY_META, SIGNAL_META } from "@/lib/constants";
import { getNativeShell, trackMonetizeEvent } from "@/lib/monetize";
import { NativeShareButton } from "@/components/monetize/native-share-button";
import { useToast } from "@/components/ui/toast-provider";
import { CardNewsSlide, SLIDE_TABS } from "./card-news-slide";

type CopyKind = "instagram" | "x" | "reels";

const COPY_TOAST_LABELS: Record<CopyKind, string> = {
  instagram: "인스타·스레드 캡션을 복사했습니다",
  x: "X 포스트를 클립보드에 복사했습니다",
  reels: "30초 릴스 대본을 복사했습니다",
};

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
  const hasValidCover = Boolean(resolveSafeCoverImageUrl(deck.coverImageUrl));
  const coverAccent = resolveSafeCoverAccent(deck.coverAccentColor) ?? "#38BDF8";
  const [preferStudioForSlug, setPreferStudioForSlug] = useState<string | null>(
    null
  );
  const usingCustomCover =
    hasValidCover && preferStudioForSlug !== deck.slug;
  const preferStudioTexture = !usingCustomCover;

  const [localThemeId, setLocalThemeId] = useState<CardNewsThemeId>(
    initialTheme ?? deck.defaultTheme ?? DEFAULT_CARD_NEWS_THEME
  );
  const [activeSlide, setActiveSlide] = useState(0);
  const [exportScale, setExportScale] = useState<CardExportScale>(1);
  const [exportState, setExportState] = useState<
    | { kind: "idle" }
    | { kind: "single" }
    | { kind: "all"; completed: number; total: number }
  >({ kind: "idle" });
  const [copiedKind, setCopiedKind] = useState<CopyKind | null>(null);
  const { pushToast } = useToast();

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
    if (hasValidCover) {
      setPreferStudioForSlug(deck.slug);
    }
    setLocalThemeId(nextTheme);
    onThemeChange?.(nextTheme);
    void getNativeShell().haptic("selection");
  }

  function handleSelectCustomCover() {
    setPreferStudioForSlug(null);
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
      let copied = false;
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch {
          copied = false;
        }
      }
      if (!copied) {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-9999px";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        copied = document.execCommand("copy");
        document.body.removeChild(ta);
      }

      if (!copied) {
        throw new Error("copy_failed");
      }

      setCopiedKind(kind);
      void getNativeShell().haptic("success");
      trackMonetizeEvent("core_action", {
        actionName: `copy_${kind}_caption`,
        screen,
      });
      pushToast({
        title: COPY_TOAST_LABELS[kind],
        description: cleanTitle.slice(0, 46),
        tone: "success",
      });
      window.setTimeout(() => {
        setCopiedKind((prev) => (prev === kind ? null : prev));
      }, 2200);
    } catch {
      pushToast({
        title: "클립보드 복사에 실패했습니다",
        description: "브라우저 권한을 확인해 주세요.",
        tone: "error",
      });
    }
  }

  async function handleExportSingle() {
    if (exportState.kind === "single" || exportState.kind === "all") return;
    setExportState({ kind: "single" });
    try {
      const { exportSlidePng } = await import("@/lib/card-news/canvas-export");
      await exportSlidePng(deck, activeSlide, themeId, exportScale, {
        preferStudioTexture,
      });
      void getNativeShell().haptic("success");
      trackMonetizeEvent("core_action", {
        actionName: "download_card_png_single",
        screen,
        value: exportScale,
      });
      pushToast({
        title: `슬라이드 0${activeSlide + 1} PNG 저장 완료`,
        description: exportScale === 2 ? "2160×2700 고해상도 (2x)" : "1080×1350 표준 (1x)",
        tone: "success",
      });
      setExportState({ kind: "idle" });
    } catch {
      setExportState({ kind: "idle" });
      pushToast({
        title: "이미지 저장 중 오류가 발생했습니다",
        tone: "error",
      });
    }
  }

  async function handleExportAll() {
    if (exportState.kind === "single" || exportState.kind === "all") return;
    setExportState({ kind: "all", completed: 0, total: 6 });
    try {
      const { exportAllSlidesPng } = await import("@/lib/card-news/canvas-export");
      await exportAllSlidesPng(
        deck,
        themeId,
        exportScale,
        (completed, total) => {
          setExportState({ kind: "all", completed, total });
        },
        { preferStudioTexture }
      );
      void getNativeShell().haptic("success");
      trackMonetizeEvent("core_action", {
        actionName: "download_card_png_all",
        screen,
        value: exportScale,
      });
      pushToast({
        title: "카드뉴스 6장 전체 PNG 저장 완료",
        description: exportScale === 2 ? "2160×2700 고해상도 (2x)" : "1080×1350 표준 (1x)",
        tone: "success",
      });
      setExportState({ kind: "idle" });
    } catch {
      setExportState({ kind: "idle" });
      pushToast({
        title: "전체 이미지 저장 중 오류가 발생했습니다",
        tone: "error",
      });
    }
  }

  const isExporting = exportState.kind === "single" || exportState.kind === "all";
  const isModal = mode === "modal";

  return (
    <section
      aria-label={`${cleanTitle} 6장 카드뉴스`}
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
      className={
        isModal
          ? "relative overflow-hidden rounded-[28px] border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)] p-5 focus:outline-none sm:p-7 lg:p-9"
          : "relative focus:outline-none"
      }
      style={
        isModal
          ? {
              boxShadow: "var(--specular-rim), var(--shadow-stage)",
            }
          : undefined
      }
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-11">
        {/* Left: Floating 4:5 Fluted-Glass / Studio Deck with Realistic Multi-Layer Elevation */}
        <div className="mx-auto w-full min-w-0 max-w-[460px] space-y-4 lg:col-span-6 lg:max-w-[480px]">
          <div className="relative">
            <div
              ref={trackRef}
              onScroll={handleTrackScroll}
              className="stage-elevation flex snap-x snap-mandatory overflow-x-auto rounded-[26px] [scrollbar-width:none] [touch-action:pan-y] [&::-webkit-scrollbar]:hidden"
            >
              {SLIDE_TABS.map((tab) => (
                <div key={tab.index} className="w-full shrink-0 snap-center">
                  <CardNewsSlide
                    deck={deck}
                    slideIndex={tab.index}
                    theme={theme}
                    pattern={pattern}
                    preferStudioTexture={preferStudioTexture}
                    priority={tab.index === 0}
                  />
                </div>
              ))}
            </div>

            {/* Subtle Outer-Edge Prev / Next Controls (Zero overlap with slide text) */}
            <button
              type="button"
              onClick={() => scrollToSlide(activeSlide - 1)}
              disabled={activeSlide === 0}
              aria-label="이전 슬라이드"
              className="absolute top-1/2 -left-4 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)]/95 text-[var(--ink-primary)] shadow-md backdrop-blur-md transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-sky-400/60 hover:text-sky-600 active:scale-[0.94] disabled:pointer-events-none disabled:opacity-0 sm:inline-flex lg:-left-5 dark:hover:text-sky-300"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollToSlide(activeSlide + 1)}
              disabled={activeSlide === 5}
              aria-label="다음 슬라이드"
              className="absolute top-1/2 -right-4 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)]/95 text-[var(--ink-primary)] shadow-md backdrop-blur-md transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-sky-400/60 hover:text-sky-600 active:scale-[0.94] disabled:pointer-events-none disabled:opacity-0 sm:inline-flex lg:-right-5 dark:hover:text-sky-300"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Unboxed Segmented Slide Scrubber */}
          <div
            role="tablist"
            aria-label="카드뉴스 슬라이드 선택"
            className="grid grid-cols-6 gap-1 border-b border-[var(--border-hairline)] pb-1.5"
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
                  className={`relative flex flex-col items-center justify-center rounded-lg py-2 text-center transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                    isActive
                      ? "bg-sky-500/12 text-[var(--ink-primary)]"
                      : "text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span
                    className={`font-mono text-[12px] font-bold tabular-nums sm:text-[12.5px] ${
                      isActive ? "text-sky-600 dark:text-sky-300" : ""
                    }`}
                  >
                    {tab.num}
                  </span>
                  <span className="text-[12.5px] font-bold sm:text-[13.5px]">
                    {tab.label}
                  </span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2 -bottom-1.5 h-[2.5px] rounded-full bg-sky-500 dark:bg-sky-300"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Unboxed, Spacious Editorial Controls (Zero nested sub-boxes) */}
        <div className="flex min-w-0 flex-col justify-center space-y-6 lg:col-span-6">
          {/* Refined Editorial Metadata Line */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13.5px] sm:text-sm">
              {mode === "hero" && (
                <>
                  <span className="inline-flex items-center gap-1.5 font-editorial font-bold text-sky-700 dark:text-sky-300">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-sky-500 dark:bg-sky-300"
                    />
                    오늘의 대표 브리핑
                  </span>
                  <span className="text-[var(--ink-muted)]" aria-hidden="true">
                    ·
                  </span>
                </>
              )}
              <span className="font-semibold text-[var(--ink-primary)]">
                {categoryMeta?.label ?? deck.category}
              </span>
              <span className="text-[var(--ink-muted)]" aria-hidden="true">
                ·
              </span>
              <span
                className="font-mono font-bold tabular-nums"
                style={{ color: signalMeta?.color ?? "var(--accent-cyan)" }}
              >
                중요도 {deck.importanceScore}
              </span>
              <span className="text-[var(--ink-muted)]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                6장 카드
              </span>
            </div>

            {mode === "hero" ? (
              <h1 className="break-keep font-display text-3xl font-extrabold leading-[1.18] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-4xl lg:text-[40px]">
                <Link
                  href={`/trends/${deck.slug}?theme=${themeId}`}
                  className="transition-colors duration-150 hover:text-sky-600 dark:hover:text-sky-300"
                >
                  {cleanTitle}
                </Link>
              </h1>
            ) : (
              <h2 className="break-keep font-display text-2xl font-extrabold leading-[1.18] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[32px]">
                {cleanTitle}
              </h2>
            )}

            <p className="max-w-xl break-keep text-[16px] font-normal leading-[1.7] text-[var(--ink-secondary)] sm:text-[17px]">
              {cleanOneLiner}
            </p>
          </div>

          {/* Inline Tactile Studio Texture & 3D Cover Selector */}
          <div className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13.5px]">
              <span className="font-semibold text-[var(--ink-primary)]">
                스튜디오 질감
              </span>
              <span className="font-mono text-[13px] text-[var(--ink-muted)]">
                {usingCustomCover
                  ? "3D 커버 · Blender Cycles Studio"
                  : `${theme.label} · ${theme.tagline}`}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="카드뉴스 테마 선택"
              className={`grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--bg-subtle)] p-1 ${
                hasValidCover ? "sm:grid-cols-5" : "sm:grid-cols-4"
              }`}
            >
              {hasValidCover && (
                <button
                  type="button"
                  role="radio"
                  aria-checked={usingCustomCover}
                  title="주제 맞춤 Blender 3D 커버"
                  onClick={handleSelectCustomCover}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-2.5 py-2.5 text-[13px] font-semibold transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:text-[13.5px] ${
                    usingCustomCover
                      ? "bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-xs ring-1 ring-sky-500/35 dark:ring-sky-300/40"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/15 dark:ring-white/30"
                    style={{
                      background: `radial-gradient(circle at 30% 30%, ${coverAccent} 0%, #06070A 85%)`,
                    }}
                  />
                  <span className="truncate">3D 커버</span>
                </button>
              )}
              {CARD_NEWS_THEME_LIST.map((preset) => {
                const selected = !usingCustomCover && preset.id === themeId;
                const compactLabel = preset.label
                  .replace(" 글래스", "")
                  .replace("글래스 ", "")
                  .replace("리퀴드 크롬", "크롬");
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    title={preset.label}
                    onClick={() => handleSelectTheme(preset.id)}
                    className={`inline-flex items-center justify-center gap-2 rounded-lg px-2.5 py-2.5 text-[13px] font-semibold transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:text-[13.5px] ${
                      selected
                        ? "bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-xs ring-1 ring-sky-500/35 dark:ring-sky-300/40"
                        : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/15 dark:ring-white/30"
                      style={{
                        background: `linear-gradient(135deg, ${preset.swatchColors[0]} 0%, ${preset.swatchColors[1]} 55%, ${preset.swatchColors[2]} 100%)`,
                      }}
                    />
                    <span className="truncate">{compactLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Reading CTA + Balanced PNG Export Controls (Zero orphan wrapping) */}
          <div className="space-y-3.5 border-t border-[var(--border-hairline)] pt-5">
            <div className="flex flex-wrap items-center gap-3">
              {mode === "detail" ? (
                <a
                  href="#editorial-deep-dive"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0b1221] px-5 text-[14.5px] font-bold text-white shadow-[0_12px_28px_-12px_rgba(11,18,33,0.45)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[#16233e] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:text-[15px] dark:bg-sky-300 dark:text-slate-950 dark:shadow-[0_12px_28px_-12px_rgba(56,189,248,0.55)] dark:hover:bg-sky-200"
                >
                  <span>심층 분석 원문 읽기</span>
                  <ArrowDown className="h-4 w-4" />
                </a>
              ) : (
                <Link
                  href={`/trends/${deck.slug}?theme=${themeId}`}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0b1221] px-5 text-[14.5px] font-extrabold text-white shadow-[0_12px_28px_-12px_rgba(11,18,33,0.45)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[#16233e] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:text-[15px] dark:bg-sky-300 dark:text-slate-950 dark:shadow-[0_12px_28px_-12px_rgba(56,189,248,0.55)] dark:hover:bg-sky-200"
                >
                  <span>심층 분석 · 비교표 보기</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              <button
                type="button"
                disabled={isExporting}
                onClick={() => void handleExportSingle()}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline-strong)] bg-[var(--bg-subtle)] px-4.5 text-[14px] font-semibold text-[var(--ink-primary)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-sky-400/50 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {exportState.kind === "single" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4 text-sky-600 dark:text-sky-300" />
                )}
                <span className="tabular-nums">PNG 저장 (0{activeSlide + 1})</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[13.5px]">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => void handleExportAll()}
                className="inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13.5px] font-semibold text-[var(--ink-secondary)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
              >
                {exportState.kind === "all" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="tabular-nums">
                      전체 저장 중 ({exportState.completed}/{exportState.total})
                    </span>
                  </>
                ) : (
                  <>
                    <Layers className="h-4 w-4 text-sky-600 dark:text-sky-300" />
                    <span>6장 전체 PNG 저장</span>
                  </>
                )}
              </button>

              <div
                aria-label="PNG 해상도 선택"
                className="inline-flex items-center rounded-lg bg-[var(--bg-subtle)] p-1 font-mono text-[12.5px] tabular-nums"
              >
                <button
                  type="button"
                  onClick={() => setExportScale(1)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors duration-150 ${
                    exportScale === 1
                      ? "bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-2xs"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  1080p
                </button>
                <button
                  type="button"
                  onClick={() => setExportScale(2)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition-colors duration-150 ${
                    exportScale === 2
                      ? "bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-2xs"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  2x HD
                </button>
              </div>
            </div>
          </div>

          {/* Quiet SNS Copy & Share Utility Strip (Triggers Toast) */}
          <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  data-copy-kind="instagram"
                  onClick={() => void handleCopy("instagram")}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13.5px] font-semibold text-[var(--ink-secondary)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:text-sm"
                >
                  {copiedKind === "instagram" ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Copy className="h-4 w-4 text-sky-600 dark:text-sky-300" />
                  )}
                  <span>인스타 캡션</span>
                </button>

                <button
                  type="button"
                  data-copy-kind="x"
                  onClick={() => void handleCopy("x")}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13.5px] font-semibold text-[var(--ink-secondary)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:text-sm"
                >
                  {copiedKind === "x" ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Copy className="h-4 w-4 text-sky-600 dark:text-sky-300" />
                  )}
                  <span>X 포스트</span>
                </button>

                <button
                  type="button"
                  data-copy-kind="reels"
                  onClick={() => void handleCopy("reels")}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13.5px] font-semibold text-[var(--ink-secondary)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:text-sm"
                >
                  {copiedKind === "reels" ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Film className="h-4 w-4 text-sky-600 dark:text-sky-300" />
                  )}
                  <span>릴스 대본</span>
                </button>
              </div>

              <NativeShareButton
                title={cleanTitle}
                text={cleanOneLiner}
                path={`/trends/${deck.slug}?theme=${themeId}`}
                screen={screen}
              />
            </div>

            {isModal && (
              <p className="hidden font-mono text-[12.5px] text-[var(--ink-muted)] sm:block">
                단축키: ← → 슬라이드 이동 · Esc 닫기
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
