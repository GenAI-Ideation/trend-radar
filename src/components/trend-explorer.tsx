"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  LayoutGrid,
  List,
  Search,
  X,
} from "lucide-react";
import type { SourcePlatform, TrendCategory } from "@/db/schema";
import {
  CATEGORY_LIST,
  CATEGORY_META,
  SIGNAL_META,
  SOURCE_META,
  SOURCE_LIST,
} from "@/lib/constants";
import type { PublishedTrendItem } from "@/lib/queries";
import { TrendCard } from "./trend-card";

const TrendQuickDrawer = dynamic(
  () => import("./trend-quick-drawer").then((mod) => mod.TrendQuickDrawer),
  { ssr: false }
);

const INITIAL_VISIBLE_COUNT = 12;
const PAGE_INCREMENT = 12;

const FILTER_SOURCES = SOURCE_LIST.filter((source) => source !== "web");

export function TrendExplorer({
  initialItems,
}: {
  initialItems: PublishedTrendItem[];
}) {
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<SourcePlatform | "all">("all");
  const [category, setCategory] = useState<TrendCategory | "all">("all");
  const [crossOnly, setCrossOnly] = useState(false);
  const [sort, setSort] = useState<"importance" | "recent">("importance");
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);
  const [previewItem, setPreviewItem] = useState<PublishedTrendItem | null>(
    null
  );
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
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
      searchInputRef.current?.focus();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of initialItems) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [initialItems]);

  const activeCategories = useMemo(
    () =>
      CATEGORY_LIST.filter((cat) => (categoryCounts[cat] ?? 0) > 0).sort(
        (a, b) => (categoryCounts[b] ?? 0) - (categoryCounts[a] ?? 0)
      ),
    [categoryCounts]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = initialItems.filter((item) => {
      if (source !== "all") {
        const matchesSource =
          item.primarySource === source ||
          item.sources.some((s) => s.platform === source);
        if (!matchesSource) return false;
      }
      if (category !== "all" && item.category !== category) {
        return false;
      }
      if (crossOnly && item.crossSourceCount < 2) {
        return false;
      }
      if (q) {
        const haystack = [
          item.title,
          item.originalTitle ?? "",
          item.oneLiner,
          item.whyItMatters,
          item.tags.join(" "),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sort === "recent") {
        const timeA = a.publishedAt ? Date.parse(a.publishedAt) : 0;
        const timeB = b.publishedAt ? Date.parse(b.publishedAt) : 0;
        if (timeB !== timeA) return timeB - timeA;
        return b.importanceScore - a.importanceScore;
      }
      if (b.importanceScore !== a.importanceScore) {
        return b.importanceScore - a.importanceScore;
      }
      const timeA = a.publishedAt ? Date.parse(a.publishedAt) : 0;
      const timeB = b.publishedAt ? Date.parse(b.publishedAt) : 0;
      return timeB - timeA;
    });
  }, [initialItems, query, source, category, crossOnly, sort]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    source !== "all" ||
    category !== "all" ||
    crossOnly;

  const displayedItems = useMemo(() => {
    if (hasActiveFilters || viewMode === "list") {
      return filteredItems;
    }
    return filteredItems.slice(0, visibleCount);
  }, [filteredItems, hasActiveFilters, viewMode, visibleCount]);

  const remainingCount = filteredItems.length - displayedItems.length;

  function resetFilters() {
    setQuery("");
    setSource("all");
    setCategory("all");
    setCrossOnly(false);
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  }

  return (
    <section
      id="radar-explorer"
      aria-label="전체 시그널 탐색"
      className="scroll-mt-24 space-y-6"
    >
      {/* Section Header + Clean View & Sort Switchers */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h2 className="text-xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
            전체 시그널 피드
          </h2>
          <span className="font-mono text-xs text-[var(--ink-muted)]">
            {filteredItems.length}건
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Sort */}
          <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-glass)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setSort("importance")}
              className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                sort === "importance"
                  ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-200"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              중요도순
            </button>
            <button
              type="button"
              onClick={() => setSort("recent")}
              className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                sort === "recent"
                  ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-200"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              최신순
            </button>
          </div>

          {/* Card / Compact List Toggle */}
          <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-glass)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              aria-label="카드 뷰"
              title="카드 뷰"
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                viewMode === "cards"
                  ? "bg-[var(--ink-primary)] text-[var(--bg-void)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="컴팩트 리스트 뷰"
              title="컴팩트 리스트 뷰"
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                viewMode === "list"
                  ? "bg-[var(--ink-primary)] text-[var(--bg-void)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Unified Sleek Command Filter Bar + Visual Category Spectrum */}
      <div className="obs-panel-strong overflow-hidden rounded-3xl">
        {/* Interactive Plasma Spectrum Bar (Visual Category Distribution) */}
        {initialItems.length > 0 && (
          <div
            className="flex h-1.5 w-full overflow-hidden bg-[var(--bg-subtle)]"
            aria-label="분야별 분포 스펙트럼"
          >
            {activeCategories.map((cat) => {
              const cnt = categoryCounts[cat] ?? 0;
              const pct = (cnt / initialItems.length) * 100;
              const meta = CATEGORY_META[cat];
              const dimmed = category !== "all" && category !== cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(category === cat ? "all" : cat)}
                  title={`${meta.label}: ${cnt}건`}
                  style={{
                    width: `${pct}%`,
                    backgroundColor: meta.color,
                    opacity: dimmed ? 0.22 : 0.9,
                  }}
                  className="h-full transition-opacity duration-200 hover:opacity-100"
                />
              );
            })}
          </div>
        )}

        <div className="space-y-3.5 p-4 sm:p-5">
          {/* Row 1: Search + Channel Filter */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="모델, 키워드, 도구 검색..."
                aria-label="트렌드 검색"
                className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] pr-12 pl-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-cyan-400 focus:outline-none"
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
                <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-muted)] sm:inline">
                  /
                </kbd>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSource("all")}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  source === "all"
                    ? "bg-[var(--ink-primary)] text-[var(--bg-void)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                전체
              </button>
              {FILTER_SOURCES.map((src) => {
                const meta = SOURCE_META[src];
                const isSelected = source === src;
                return (
                  <button
                    key={src}
                    title={meta.label}
                    aria-label={meta.label}
                    aria-pressed={isSelected}
                    type="button"
                    onClick={() => setSource(isSelected ? "all" : src)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-xs font-semibold transition-all ${
                      isSelected
                        ? "bg-cyan-500/20 text-cyan-700 ring-1 ring-cyan-400/50 dark:text-cyan-200"
                        : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    {src === "reddit" || src === "arcalive" ? meta.label : meta.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Interactive Category Chips with Counts */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCategory("all")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  category === "all"
                    ? "bg-cyan-500/20 text-cyan-700 ring-1 ring-cyan-400/50 dark:text-cyan-200"
                    : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                전체 분야
              </button>
              {activeCategories.map((cat) => {
                const meta = CATEGORY_META[cat];
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(isSelected ? "all" : cat)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                      isSelected
                        ? "bg-cyan-500/20 text-cyan-700 ring-1 ring-cyan-400/50 dark:text-cyan-200"
                        : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span>{meta.label}</span>
                    <span className="font-mono text-[10.5px] opacity-60">
                      {categoryCounts[cat]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCrossOnly(!crossOnly)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  crossOnly
                    ? "bg-amber-400 text-slate-950"
                    : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-amber-500"
                }`}
              >
                2개+ 채널만
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-300"
                >
                  초기화
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Results: Card Grid OR Ultra-Scannable Compact List */}
      {filteredItems.length === 0 ? (
        <div className="obs-panel rounded-3xl border-dashed p-12 text-center">
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            선택한 조건에 맞는 시그널이 없습니다.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-slate-950"
          >
            필터 초기화
          </button>
        </div>
      ) : viewMode === "cards" ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {displayedItems.map((item) => (
              <div
                key={item.id}
                className="[content-visibility:auto] [contain-intrinsic-size:auto_360px]"
              >
                <TrendCard item={item} onQuickView={setPreviewItem} />
              </div>
            ))}
          </div>

          {remainingCount > 0 && (
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((prev) => prev + PAGE_INCREMENT)
                }
                className="obs-panel inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-cyan-400/50 hover:text-cyan-600 dark:hover:text-cyan-300"
              >
                <span>
                  시그널 더 보기 ({Math.min(PAGE_INCREMENT, remainingCount)}건 /{" "}
                  남은 {remainingCount}건)
                </span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {remainingCount > PAGE_INCREMENT && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredItems.length)}
                  className="rounded-2xl px-3.5 py-2.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
                >
                  전체 {filteredItems.length}건 펼치기
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Ultra-Scannable Compact Signal List */
        <div className="obs-panel divide-y divide-[var(--border-hairline)] overflow-hidden rounded-3xl">
          {filteredItems.map((item) => {
            const signal = SIGNAL_META[item.signalStrength] ?? SIGNAL_META.notable;
            const cat = CATEGORY_META[item.category];
            const platforms = Array.from(
              new Set([item.primarySource, ...item.sources.map((s) => s.platform)])
            ).slice(0, 3);

            return (
              <div
                key={item.id}
                onClick={() => setPreviewItem(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setPreviewItem(item);
                  }
                }}
                className="group flex cursor-pointer flex-col gap-2 px-5 py-4 transition-colors hover:bg-[var(--bg-subtle)] sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <span
                    className="inline-flex h-6 w-8 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold text-slate-950"
                    style={{ backgroundColor: signal.color }}
                  >
                    {item.importanceScore}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14.5px] font-semibold text-[var(--ink-primary)] transition-colors group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
                      {item.title}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4 pl-11 sm:pl-0">
                  <span className="hidden items-center gap-1.5 text-xs text-[var(--ink-muted)] md:inline-flex">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: cat?.color ?? "#22D3EE" }}
                    />
                    {cat?.label}
                  </span>

                  <div className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--ink-muted)]">
                    {platforms.map((p) => (
                      <span key={p}>{SOURCE_META[p]?.shortLabel ?? p}</span>
                    ))}
                  </div>

                  <Link
                    href={`/trends/${item.slug}`}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`${item.title} 전문 보기`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-cyan-500/15 hover:text-cyan-400"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cinematic Slide-Over Quick-Read Sheet (lazy-loaded only when opened) */}
      {previewItem && (
        <TrendQuickDrawer
          item={previewItem}
          onClose={() => setPreviewItem(null)}
        />
      )}
    </section>
  );
}
