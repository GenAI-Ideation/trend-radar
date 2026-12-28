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
const INITIAL_VISIBLE = 12;

export function CardNewsHubFeed({
  decks,
  gridMode = "mix",
  onGridModeChange,
}: {
  decks: CardNewsDeck[];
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

    return [...list].sort((a, b) => {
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
  }, [decks, query, category, source, sort]);

  const hasFilters = query.trim().length > 0 || category !== "all" || source !== "all";
  const displayed = hasFilters ? filteredDecks : filteredDecks.slice(0, visibleCount);
  const remaining = filteredDecks.length - displayed.length;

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
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h2 className="text-xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
            최신 AI · 테크 카드뉴스
          </h2>
          <span className="font-mono text-xs text-[var(--ink-muted)]">
            {filteredDecks.length}개 덱
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Grid Mix + Single-Theme Mode Switcher */}
          <div
            role="radiogroup"
            aria-label="피드 테마 모드 선택"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-glass)] p-1"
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
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? "bg-sky-400/20 text-[var(--ink-primary)] ring-1 ring-sky-400/45"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/35"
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
          <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-glass)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSort("recent")}
              className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                sort === "recent"
                  ? "bg-sky-400/20 text-sky-700 dark:text-sky-200"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              최신순
            </button>
            <button
              type="button"
              onClick={() => setSort("importance")}
              className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                sort === "importance"
                  ? "bg-sky-400/20 text-sky-700 dark:text-sky-200"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              중요도순
            </button>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="obs-panel rounded-3xl p-4 sm:p-5">
        <div className="space-y-3.5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="주제, 모델, 키워드로 카드뉴스 검색..."
                aria-label="카드뉴스 검색"
                className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] pr-10 pl-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-sky-400 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="검색어 지우기"
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSource("all")}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  source === "all"
                    ? "bg-[var(--ink-primary)] text-[var(--bg-void)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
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
                    className={`rounded-xl px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                      selected
                        ? "bg-sky-400/20 text-sky-700 ring-1 ring-sky-400/50 dark:text-sky-200"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    {src === "reddit" || src === "arcalive" ? meta.label : meta.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCategory("all")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  category === "all"
                    ? "bg-sky-400/20 text-sky-700 ring-1 ring-sky-400/50 dark:text-sky-200"
                    : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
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
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? "bg-sky-400/20 text-sky-700 ring-1 ring-sky-400/50 dark:text-sky-200"
                        : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    <span>{meta.label}</span>
                    <span className="font-mono text-[10px] opacity-65">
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
                className="text-xs font-semibold text-sky-600 hover:underline dark:text-sky-300"
              >
                필터 초기화
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4:5 Cover Grid with Policy-Safe Native In-Feed AdSlot after first 6 cards */}
      {displayed.length === 0 ? (
        <div className="obs-panel rounded-3xl border-dashed p-12 text-center">
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            조건에 맞는 카드뉴스가 없습니다.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-sky-300 px-4 py-2 text-xs font-bold text-slate-950"
          >
            필터 초기화
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {displayed.map((deck, idx) => {
              const assignment = gridAssignments[idx];
              return (
                <Fragment key={deck.slug}>
                  <div>
                    <CardNewsCoverCard
                      deck={deck}
                      themeId={assignment?.themeId ?? DEFAULT_CARD_NEWS_THEME}
                      templateId={assignment?.templateId ?? "hero-hook"}
                      pattern={assignment?.pattern}
                      onOpenDeck={handleOpenDeck}
                    />
                  </div>
                  {idx === 5 && (
                    <div className="col-span-full">
                      <AdSlot placement="home" format="horizontal" />
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>

          {displayed.length < 6 && <AdSlot placement="home" format="horizontal" />}

          {remaining > 0 && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 12)}
                className="obs-panel inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-sky-400/50"
              >
                카드뉴스 더 보기 ({Math.min(12, remaining)}개 / 남은 {remaining}개)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Quick 6-Slide Deck Modal */}
      {modalState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${modalState.deck.title} 6장 카드뉴스`}
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={() => setModalState(null)}
            className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
          />
          <div className="relative z-10 max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl">
            <button
              type="button"
              onClick={() => setModalState(null)}
              aria-label="카드뉴스 닫기"
              className="absolute top-3 right-3 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-slate-950/75 text-white backdrop-blur-md transition-colors hover:bg-slate-900"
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
