"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownWideNarrow, Clock, Layers, Search, X } from "lucide-react";
import type {
  SignalStrength,
  SourcePlatform,
  TrendCategory,
} from "@/db/schema";
import {
  CATEGORY_LIST,
  CATEGORY_META,
  SIGNAL_LIST,
  SIGNAL_META,
  SOURCE_META,
} from "@/lib/constants";
import type { PublishedTrendItem } from "@/lib/queries";
import { SignalTelemetry } from "./signal-telemetry";
import { TrendCard } from "./trend-card";

const FILTER_SOURCES: SourcePlatform[] = [
  "geeknews",
  "hackernews",
  "x",
  "threads",
];

export function TrendExplorer({
  initialItems,
}: {
  initialItems: PublishedTrendItem[];
}) {
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<SourcePlatform | "all">("all");
  const [category, setCategory] = useState<TrendCategory | "all">("all");
  const [signal, setSignal] = useState<SignalStrength | "all">("all");
  const [crossOnly, setCrossOnly] = useState(false);
  const [sort, setSort] = useState<"importance" | "recent">("importance");
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Keyboard "/" shortcut to focus the command search bar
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
      if (signal !== "all" && item.signalStrength !== signal) {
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
  }, [initialItems, query, source, category, signal, crossOnly, sort]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    source !== "all" ||
    category !== "all" ||
    signal !== "all" ||
    crossOnly;

  function resetFilters() {
    setQuery("");
    setSource("all");
    setCategory("all");
    setSignal("all");
    setCrossOnly(false);
  }

  return (
    <div className="space-y-12">
      {/* Live Signal Velocity Telemetry Bar wired directly to Explorer filters */}
      <SignalTelemetry
        items={initialItems}
        activeCategory={category}
        activeSource={source}
        onSelectCategory={setCategory}
        onSelectSource={setSource}
      />

      <section
        id="radar-explorer"
        aria-label="트렌드 레이더 탐색기"
        className="scroll-mt-24 space-y-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-400">
              Command Signal Explorer
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              전체 시그널 레이더 탐색
            </h2>
          </div>

          <div className="inline-flex self-start rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-glass)] p-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setSort("importance")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                sort === "importance"
                  ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-200"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <ArrowDownWideNarrow className="h-3.5 w-3.5" />
              중요도순
            </button>
            <button
              type="button"
              onClick={() => setSort("recent")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                sort === "recent"
                  ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-200"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              최신순
            </button>
          </div>
        </div>

        {/* Glassmorphic Command Filter Dock */}
        <div className="obs-panel-strong space-y-3.5 rounded-3xl p-4 sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="키워드, 모델명, 기술 태그 검색 (예: MCP, Claude, 추론, Rust)"
                aria-label="트렌드 검색"
                className="h-11 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] pr-14 pl-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="검색어 지우기"
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-glass)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ink-muted)] sm:inline">
                  /
                </kbd>
              )}
            </div>

            {/* Source Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSource("all")}
                className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                  source === "all"
                    ? "bg-cyan-500 text-slate-950 shadow-[0_0_20px_-6px_rgba(34,211,238,0.8)]"
                    : "border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:border-cyan-400/40 hover:text-[var(--ink-primary)]"
                }`}
              >
                전체 채널
              </button>
              {FILTER_SOURCES.map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSource(source === src ? "all" : src)}
                  className={`rounded-xl px-3 py-2 font-mono text-xs font-semibold transition-all ${
                    source === src
                      ? "bg-cyan-500 text-slate-950 shadow-[0_0_20px_-6px_rgba(34,211,238,0.8)]"
                      : "border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:border-cyan-400/40 hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {SOURCE_META[src].label}
                </button>
              ))}
            </div>
          </div>

          {/* Category + Signal Pills Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-hairline)] pt-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCategory("all")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  category === "all"
                    ? "bg-[var(--ink-primary)] text-[var(--bg-void)]"
                    : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                전체 분야
              </button>
              {CATEGORY_LIST.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(category === cat ? "all" : cat)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    category === cat
                      ? "bg-cyan-500/20 text-cyan-700 ring-1 ring-cyan-400/60 dark:text-cyan-200"
                      : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {CATEGORY_META[cat].label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {SIGNAL_LIST.map((sig) => (
                <button
                  key={sig}
                  type="button"
                  onClick={() => setSignal(signal === sig ? "all" : sig)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                    signal === sig
                      ? "border-cyan-400 bg-cyan-500/20 text-cyan-700 dark:text-cyan-200"
                      : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:border-cyan-400/40"
                  }`}
                >
                  {SIGNAL_META[sig].label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setCrossOnly(!crossOnly)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  crossOnly
                    ? "border-amber-400 bg-amber-400 text-slate-950 shadow-[0_0_18px_-4px_rgba(251,191,36,0.8)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:border-amber-400/50"
                }`}
              >
                <Layers className="h-3 w-3" />
                2개+ 채널
              </button>
            </div>
          </div>
        </div>

        {/* Results Count + Reset */}
        <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
          <p className="font-mono">
            DISPLAYING{" "}
            <strong className="text-cyan-600 dark:text-cyan-300">
              {filteredItems.length}
            </strong>{" "}
            / {initialItems.length} SIGNALS
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-mono font-semibold text-cyan-600 hover:underline dark:text-cyan-300"
            >
              <X className="h-3.5 w-3.5" />
              필터 초기화
            </button>
          )}
        </div>

        {/* Animated Layout Grid */}
        {filteredItems.length > 0 ? (
          <motion.div
            layout
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.25 }}
                >
                  <TrendCard item={item} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <div className="obs-panel rounded-3xl border-dashed p-12 text-center">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              선택한 조건에 맞는 시그널이 관측되지 않았습니다.
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              검색어를 줄이거나 채널·분야 필터를 초기화해 보세요.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 transition-opacity hover:opacity-90"
            >
              모든 시그널 보기
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
