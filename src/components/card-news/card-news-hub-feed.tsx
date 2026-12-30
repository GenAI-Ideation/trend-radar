"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { SourcePlatform, TrendCategory } from "@/db/schema";
import {
  DEFAULT_CARD_NEWS_THEME,
  GRID_MODE_OPTIONS,
  assignGridCardStyles,
  type CardNewsDeck,
  type CardNewsGridMode,
  type CardNewsThemeId,
} from "@/lib/card-news";
import {
  CATEGORY_LIST,
  CATEGORY_META,
  SOURCE_LIST,
  SOURCE_META,
} from "@/lib/constants";
import { AdSlot } from "@/components/monetize/ad-slot";
import { CardNewsCoverCard } from "./card-news-cover-card";
import { CardNewsDeckViewer } from "./card-news-deck-viewer";

const FILTER_SOURCES = SOURCE_LIST.filter((source) => source !== "web");
// 11 cards = Row 1 (2-col spread + 1 cover) + Row 2 (3 covers) + Row 3 (3 covers) + Row 4 (3 covers)
// Yields 4 complete rows on 3-col desktop AND 6 complete rows on 2-col tablet with zero orphan cards.
const INITIAL_VISIBLE = 11;

export function CardNewsHubFeed({
  decks,
  featuredSlug,
  gridMode = "mix",
  onGridModeChange,
}: {
  decks: CardNewsDeck[];
  featuredSlug?: string;
  gridMode?: CardNewsGridMode;
  onGridModeChange?: (next: CardNewsGridMode) => void;
}) {
  const [localGridMode, setLocalGridMode] = useState<CardNewsGridMode>(gridMode);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<TrendCategory | "all">("all");
  const [source, setSource] = useState<SourcePlatform | "all">("all");
  const [sort, setSort] = useState<"recent" | "importance">("recent");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [modalState, setModalState] = useState<{
    deck: CardNewsDeck;
    initialTheme: CardNewsThemeId;
  } | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const activeGridMode = onGridModeChange ? gridMode : localGridMode;
  function handleGridModeChange(next: CardNewsGridMode) {
    setLocalGridMode(next);
    onGridModeChange?.(next);
  }

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape" && modalState) {
        setModalState(null);
        return;
      }
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || modalState) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [modalState]);

  useEffect(() => {
    if (!modalState) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [modalState]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of decks) {
      counts[d.category] = (counts[d.category] ?? 0) + 1;
    }
    return counts;
  }, [decks]);

  const activeCategories = useMemo(
    () =>
      CATEGORY_LIST.filter((cat) => (categoryCounts[cat] ?? 0) > 0).sort(
        (a, b) => (categoryCounts[b] ?? 0) - (categoryCounts[a] ?? 0)
      ),
    [categoryCounts]
  );

  const filteredDecks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = decks.filter((deck) => {
      if (category !== "all" && deck.category !== category) return false;
      if (source !== "all" && deck.primarySource !== source) return false;
      if (q) {
        const hay = `${deck.title} ${deck.oneLiner} ${deck.slides.slide01.powerHook} ${deck.sns.hashtags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list].sort((a, b) => {
      if (sort === "importance") {
        if (b.importanceScore !== a.importanceScore) {
          return b.importanceScore - a.importanceScore;
        }
        return b.score.totalScore - a.score.totalScore;
      }
      const ta = a.publishedAt ? Date.parse(a.publishedAt) : 0;
      const tb = b.publishedAt ? Date.parse(b.publishedAt) : 0;
      if (tb !== ta) return tb - ta;
      return b.importanceScore - a.importanceScore;
    });

    // Avoid repeating the Hero Top-1 deck immediately at Slot 0 (the 2-col Lead Spread)
    // when browsing the unfiltered default feed, while keeping it searchable & accessible.
    if (
      featuredSlug &&
      !q &&
      category === "all" &&
      source === "all" &&
      sorted.length > 2 &&
      sorted[0]?.slug === featuredSlug
    ) {
      const [heroDup, ...rest] = sorted;
      return [...rest, heroDup];
    }

    return sorted;
  }, [decks, featuredSlug, query, category, source, sort]);

  const hasFilters = query.trim().length > 0 || category !== "all" || source !== "all";
  const displayed = hasFilters ? filteredDecks : filteredDecks.slice(0, visibleCount);
  const remaining = filteredDecks.length - displayed.length;
  const useLeadSpread = displayed.length >= 2;
  const adInsertIndex = useLeadSpread ? 4 : 5;

  const gridAssignments = useMemo(
    () => assignGridCardStyles(displayed, activeGridMode),
    [displayed, activeGridMode]
  );

  function handleOpenDeck(deck: CardNewsDeck, assignedTheme: CardNewsThemeId) {
    setModalState({ deck, initialTheme: assignedTheme });
  }

  function resetFilters() {
    setQuery("");
    setCategory("all");
    setSource("all");
    setVisibleCount(INITIAL_VISIBLE);
  }

  return (
    <section
      id="card-hub-feed"
      aria-label="전체 카드뉴스 피드"
      className="scroll-mt-24 space-y-6"
    >
      {/* Editorial Section Header + Texture Mode & Sort */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="font-editorial text-[13.5px] font-semibold text-sky-700 sm:text-sm dark:text-sky-300">
            큐레이션 갤러리
          </p>
          <div className="flex items-baseline gap-3">
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[32px]">
              최신 AI · 테크 카드뉴스
            </h2>
            <span className="font-mono text-sm font-medium text-[var(--ink-muted)] tabular-nums">
              {filteredDecks.length}개
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Unboxed Tactile Mix / Texture Switcher */}
          <div
            role="radiogroup"
            aria-label="피드 테마 모드 선택"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[var(--bg-subtle)] p-1"
          >
            {GRID_MODE_OPTIONS.map((option) => {
              const active = option.id === activeGridMode;
              const isMix = option.id === "mix";
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  data-grid-mode={option.id}
                  onClick={() => handleGridModeChange(option.id)}
                  title={option.label}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[12.5px] font-semibold transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:gap-1.5 sm:px-3 sm:text-[13px] ${
                    active
                      ? "bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-2xs"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/15 dark:ring-white/30"
                    style={{
                      background: isMix
                        ? `conic-gradient(${option.swatchColors[0]} 0deg 90deg, ${option.swatchColors[2]} 90deg 180deg, ${option.swatchColors[3]} 180deg 270deg, ${option.swatchColors[1]} 270deg 360deg)`
                        : `linear-gradient(135deg, ${option.swatchColors[0]}, ${option.swatchColors[1]})`,
                    }}
                  />
                  <span>{option.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Sort Switch */}
          <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-1 text-[13.5px]">
            <button
              type="button"
              onClick={() => setSort("recent")}
              className={`rounded-lg px-3 py-1.5 font-semibold transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.96] ${
                sort === "recent"
                  ? "bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-2xs"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              최신순
            </button>
            <button
              type="button"
              onClick={() => setSort("importance")}
              className={`rounded-lg px-3 py-1.5 font-semibold transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.96] ${
                sort === "importance"
                  ? "bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-2xs"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              중요도순
            </button>
          </div>
        </div>
      </div>

      {/* Open Horizontal Search & Filter Toolbar (Zero boxed SaaS container) */}
      <div className="space-y-4 border-y border-[var(--border-hairline)] py-4.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4.5 w-4.5 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="주제, 모델, 키워드로 검색"
              aria-label="카드뉴스 검색"
              className="h-11 w-full rounded-xl bg-[var(--bg-subtle)] pr-10 pl-10.5 text-[15px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors duration-150 focus:bg-[var(--bg-elevated)] focus:outline-none focus:ring-2 focus:ring-sky-400/35"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="검색어 지우기"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-[var(--border-hairline-strong)] px-1.5 py-0.5 font-mono text-[12px] font-medium text-[var(--ink-muted)] sm:inline-block"
              >
                /
              </kbd>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setSource("all")}
              className={`rounded-lg px-3 py-2 text-[13.5px] font-semibold transition-all duration-150 active:scale-[0.97] sm:text-sm ${
                source === "all"
                  ? "bg-[var(--ink-primary)] text-[var(--bg-void)]"
                  : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
              }`}
            >
              전체 채널
            </button>
            {FILTER_SOURCES.map((src) => {
              const meta = SOURCE_META[src];
              const selected = source === src;
              return (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSource(selected ? "all" : src)}
                  className={`rounded-lg px-3 py-2 font-mono text-[13.5px] font-medium transition-all duration-150 active:scale-[0.97] sm:text-sm ${
                    selected
                      ? "bg-sky-500/15 font-semibold text-sky-700 dark:text-sky-200"
                      : "text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {src === "reddit" || src === "arcalive" ? meta.label : meta.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1.5">
            <button
              type="button"
              onClick={() => setCategory("all")}
              className={`rounded-lg px-3 py-1.5 text-[13.5px] font-semibold transition-all duration-150 active:scale-[0.97] sm:text-sm ${
                category === "all"
                  ? "bg-sky-500/14 text-sky-700 dark:text-sky-200"
                  : "text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
              }`}
            >
              전체 분야
            </button>
            {activeCategories.map((cat) => {
              const meta = CATEGORY_META[cat];
              const selected = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(selected ? "all" : cat)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13.5px] font-medium transition-all duration-150 active:scale-[0.97] sm:text-sm ${
                    selected
                      ? "bg-sky-500/14 font-semibold text-sky-700 dark:text-sky-200"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span>{meta.label}</span>
                  <span className="font-mono text-[12.5px] opacity-70 tabular-nums">
                    {categoryCounts[cat]}
                  </span>
                </button>
              );
            })}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-[13.5px] font-semibold text-sky-700 hover:underline dark:text-sky-300"
            >
              필터 초기화
            </button>
          )}
        </div>
      </div>

      {/* Asymmetric Editorial Magazine Mix Gallery */}
      {displayed.length === 0 ? (
        <div className="border-b border-[var(--border-hairline)] py-14 text-center">
          <p className="text-base font-semibold text-[var(--ink-primary)]">
            조건에 맞는 카드뉴스가 없습니다.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-[var(--ink-primary)] px-5 py-2.5 text-sm font-bold text-[var(--bg-void)] transition-all duration-150 active:scale-[0.97]"
          >
            필터 초기화
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displayed.map((deck, idx) => {
              const assignment = gridAssignments[idx];
              const isLeadSpread = useLeadSpread && idx === 0;
              return (
                <Fragment key={deck.slug}>
                  <div className={isLeadSpread ? "sm:col-span-2 lg:col-span-2" : ""}>
                    <CardNewsCoverCard
                      deck={deck}
                      themeId={assignment?.themeId ?? DEFAULT_CARD_NEWS_THEME}
                      templateId={assignment?.templateId ?? "hero-hook"}
                      pattern={assignment?.pattern}
                      variant={isLeadSpread ? "feature-spread" : "cover"}
                      onOpenDeck={handleOpenDeck}
                    />
                  </div>
                  {idx === adInsertIndex && (
                    <div className="col-span-full py-1">
                      <AdSlot placement="home" format="horizontal" />
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>

          {displayed.length <= adInsertIndex && (
            <AdSlot placement="home" format="horizontal" />
          )}

          {remaining > 0 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 12)}
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-[var(--border-hairline-strong)] bg-[var(--bg-subtle)] px-7 text-[14.5px] font-semibold text-[var(--ink-primary)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-sky-400/50 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
              >
                <span className="tabular-nums">
                  카드뉴스 더 보기 ({Math.min(12, remaining)}개 / 남은 {remaining}개)
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Quick 6-Slide Deck Modal (Expo-out scale(0.96) -> 1, Zero Bounce) */}
      {modalState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${modalState.deck.title} 6장 카드뉴스`}
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={() => setModalState(null)}
            className="backdrop-enter absolute inset-0 bg-slate-950/72 backdrop-blur-md"
          />
          <div className="modal-enter relative z-10 max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-[28px]">
            <button
              type="button"
              onClick={() => setModalState(null)}
              aria-label="카드뉴스 닫기"
              className="absolute top-4 right-4 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)]/90 text-[var(--ink-primary)] backdrop-blur-md transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-105 active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              <X className="h-4 w-4" />
            </button>
            <CardNewsDeckViewer
              key={`${modalState.deck.slug}-${modalState.initialTheme}`}
              deck={modalState.deck}
              initialTheme={modalState.initialTheme}
              mode="modal"
              screen="home_quick_modal"
            />
          </div>
        </div>
      )}
    </section>
  );
}
