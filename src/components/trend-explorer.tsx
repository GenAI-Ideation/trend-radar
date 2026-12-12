"use client";

import { useMemo, useState } from "react";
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
    <section aria-label="트렌드 레이더 탐색기" className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0D7A5F] dark:text-emerald-400">
            Interactive Radar
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#111318] dark:text-[#F3F2EE]">
            트렌드 레이더 탐색
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E6E4DE] bg-white p-0.5 dark:border-[#252A35] dark:bg-[#15181F]">
            <button
              type="button"
              onClick={() => setSort("importance")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                sort === "importance"
                  ? "bg-[#111318] text-white dark:bg-[#F3F2EE] dark:text-[#111318]"
                  : "text-[#525866] hover:text-[#111318] dark:text-[#ADB3BF] dark:hover:text-white"
              }`}
            >
              <ArrowDownWideNarrow className="h-3.5 w-3.5" />
              중요도순
            </button>
            <button
              type="button"
              onClick={() => setSort("recent")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                sort === "recent"
                  ? "bg-[#111318] text-white dark:bg-[#F3F2EE] dark:text-[#111318]"
                  : "text-[#525866] hover:text-[#111318] dark:text-[#ADB3BF] dark:hover:text-white"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              최신순
            </button>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-[#E6E4DE] bg-white p-4 dark:border-[#252A35] dark:bg-[#15181F]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#787E8C]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="키워드, 모델명, 기술 태그 검색 (예: MCP, Claude, Rust, 추론)"
              aria-label="트렌드 검색"
              className="h-10 w-full rounded-xl border border-[#E6E4DE] bg-[#FAFAF8] pr-9 pl-9 text-sm text-[#111318] placeholder:text-[#787E8C] focus:border-[#0D7A5F] focus:outline-none dark:border-[#2A303D] dark:bg-[#0E1014] dark:text-[#F3F2EE] dark:placeholder:text-[#7E8594] dark:focus:border-emerald-400"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="검색어 지우기"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[#787E8C] hover:text-[#111318] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Source Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSource("all")}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                source === "all"
                  ? "bg-[#111318] text-white dark:bg-[#F3F2EE] dark:text-[#111318]"
                  : "border border-[#E6E4DE] bg-[#FAFAF8] text-[#525866] hover:bg-[#F3F1EC] dark:border-[#2A303D] dark:bg-[#1C2029] dark:text-[#ADB3BF]"
              }`}
            >
              전체 채널
            </button>
            {FILTER_SOURCES.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSource(source === src ? "all" : src)}
                className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-medium transition-colors ${
                  source === src
                    ? "bg-[#0D7A5F] text-white dark:bg-emerald-500 dark:text-[#0E1014]"
                    : "border border-[#E6E4DE] bg-[#FAFAF8] text-[#525866] hover:bg-[#F3F1EC] dark:border-[#2A303D] dark:bg-[#1C2029] dark:text-[#ADB3BF]"
                }`}
              >
                {SOURCE_META[src].label}
              </button>
            ))}
          </div>
        </div>

        {/* Category + Signal Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EEE8] pt-3 dark:border-[#222733]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategory("all")}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                category === "all"
                  ? "bg-[#111318] text-white dark:bg-[#F3F2EE] dark:text-[#111318]"
                  : "bg-[#F3F1EC] text-[#525866] hover:text-[#111318] dark:bg-[#1C2029] dark:text-[#ADB3BF]"
              }`}
            >
              전체 분야
            </button>
            {CATEGORY_LIST.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(category === cat ? "all" : cat)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  category === cat
                    ? "bg-[#0D7A5F] text-white dark:bg-emerald-500 dark:text-[#0E1014]"
                    : "bg-[#F3F1EC] text-[#525866] hover:text-[#111318] dark:bg-[#1C2029] dark:text-[#ADB3BF]"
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
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  signal === sig
                    ? "border-[#111318] bg-[#111318] text-white dark:border-[#F3F2EE] dark:bg-[#F3F2EE] dark:text-[#111318]"
                    : "border-[#E6E4DE] bg-white text-[#525866] hover:border-[#CFCBC2] dark:border-[#2A303D] dark:bg-[#15181F] dark:text-[#ADB3BF]"
                }`}
              >
                {SIGNAL_META[sig].label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setCrossOnly(!crossOnly)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                crossOnly
                  ? "border-amber-500 bg-amber-500 text-white dark:border-amber-400 dark:bg-amber-400 dark:text-[#0E1014]"
                  : "border-[#E6E4DE] bg-white text-[#525866] hover:border-amber-300 dark:border-[#2A303D] dark:bg-[#15181F] dark:text-[#ADB3BF]"
              }`}
            >
              <Layers className="h-3 w-3" />
              2개+ 채널
            </button>
          </div>
        </div>
      </div>

      {/* Results Count + Reset */}
      <div className="flex items-center justify-between text-xs text-[#525866] dark:text-[#9AA0AC]">
        <p className="font-mono">
          총 <strong className="text-[#111318] dark:text-[#F3F2EE]">{filteredItems.length}</strong>건의 트렌드 신호
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 font-medium text-[#0D7A5F] hover:underline dark:text-emerald-400"
          >
            <X className="h-3.5 w-3.5" />
            필터 초기화
          </button>
        )}
      </div>

      {/* Cards Grid */}
      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredItems.map((item) => (
            <TrendCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#D6D3CB] bg-white/70 p-12 text-center dark:border-[#2A303D] dark:bg-[#15181F]/60">
          <p className="text-sm font-semibold text-[#111318] dark:text-[#F3F2EE]">
            선택한 조건에 맞는 트렌드 항목이 없습니다.
          </p>
          <p className="mt-1 text-xs text-[#525866] dark:text-[#9AA0AC]">
            검색어를 줄이거나 채널·카테고리 필터를 초기화해 보세요.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-lg bg-[#111318] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#F3F2EE] dark:text-[#111318]"
          >
            모든 트렌드 보기
          </button>
        </div>
      )}
    </section>
  );
}
