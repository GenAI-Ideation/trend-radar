"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Cpu, Radio } from "lucide-react";
import type { SourcePlatform, TrendCategory } from "@/db/schema";
import { CATEGORY_LIST, CATEGORY_META, SOURCE_META } from "@/lib/constants";
import type { PublishedTrendItem } from "@/lib/queries";

const TELEMETRY_CHANNELS: SourcePlatform[] = [
  "geeknews",
  "hackernews",
  "x",
  "threads",
];

export function SignalTelemetry({
  items,
  activeCategory,
  activeSource,
  onSelectCategory,
  onSelectSource,
}: {
  items: PublishedTrendItem[];
  activeCategory: TrendCategory | "all";
  activeSource: SourcePlatform | "all";
  onSelectCategory: (cat: TrendCategory | "all") => void;
  onSelectSource: (src: SourcePlatform | "all") => void;
}) {
  const { categoryCounts, maxCategoryCount, channelCounts } = useMemo(() => {
    const catMap: Record<TrendCategory, number> = {
      "ai-models": 0,
      agents: 0,
      "dev-tools": 0,
      infra: 0,
      product: 0,
      "open-source": 0,
      industry: 0,
    };
    const srcMap: Record<SourcePlatform, number> = {
      geeknews: 0,
      hackernews: 0,
      x: 0,
      threads: 0,
      web: 0,
    };

    for (const item of items) {
      if (item.category in catMap) {
        catMap[item.category] += 1;
      }
      const platforms = new Set<SourcePlatform>([
        item.primarySource,
        ...item.sources.map((s) => s.platform),
      ]);
      for (const plat of platforms) {
        if (plat in srcMap) {
          srcMap[plat] += 1;
        }
      }
    }

    const maxCat = Math.max(1, ...Object.values(catMap));
    return {
      categoryCounts: catMap,
      maxCategoryCount: maxCat,
      channelCounts: srcMap,
    };
  }, [items]);

  const sortedCategories = useMemo(
    () =>
      [...CATEGORY_LIST].sort(
        (a, b) => (categoryCounts[b] ?? 0) - (categoryCounts[a] ?? 0)
      ),
    [categoryCounts]
  );

  return (
    <section
      aria-label="시그널 속도 텔레메트리"
      className="grid grid-cols-1 gap-5 lg:grid-cols-12"
    >
      {/* Category Momentum Matrix */}
      <div className="obs-panel rounded-3xl p-5 sm:p-6 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-500 dark:text-cyan-400" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[var(--ink-primary)]">
              Category Momentum Matrix
            </h3>
          </div>
          <span className="font-mono text-[10.5px] text-[var(--ink-muted)]">
            바 클릭으로 즉시 필터링
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          {sortedCategories.map((cat) => {
            const count = categoryCounts[cat] ?? 0;
            const meta = CATEGORY_META[cat];
            const widthPct = Math.round((count / maxCategoryCount) * 100);
            const isSelected = activeCategory === cat;

            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(isSelected ? "all" : cat)}
                className={`group flex w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left transition-all ${
                  isSelected
                    ? "bg-cyan-500/15 ring-1 ring-cyan-400/50"
                    : "hover:bg-[var(--bg-subtle)]"
                }`}
              >
                <span className="w-20 shrink-0 text-xs font-semibold text-[var(--ink-primary)]">
                  {meta.label}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800/90">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${count > 0 ? Math.max(8, widthPct) : 0}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: meta.color,
                      boxShadow: count > 0 ? `0 0 12px ${meta.glow}` : undefined,
                    }}
                  />
                </div>
                <span className="w-10 text-right font-mono text-xs font-bold tabular-nums text-[var(--ink-secondary)]">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Platform Convergence Pulse */}
      <div className="obs-panel flex flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
              <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[var(--ink-primary)]">
                Platform Convergence Pulse
              </h3>
            </div>
            <span className="font-mono text-[10.5px] text-[var(--ink-muted)]">
              4 CHANNELS
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            {TELEMETRY_CHANNELS.map((channel) => {
              const meta = SOURCE_META[channel];
              const count = channelCounts[channel] ?? 0;
              const isSelected = activeSource === channel;

              return (
                <button
                  key={channel}
                  type="button"
                  onClick={() => onSelectSource(isSelected ? "all" : channel)}
                  className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all ${
                    isSelected
                      ? "border-cyan-400/70 bg-cyan-500/12 shadow-[0_0_24px_-8px_rgba(34,211,238,0.5)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-slate-400/50 dark:hover:border-slate-600"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[var(--ink-primary)]">
                      {meta.label}
                    </span>
                    <span className="relative flex h-2 w-2">
                      {count > 0 && (
                        <span
                          className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60"
                          style={{ backgroundColor: meta.color }}
                        />
                      )}
                      <span
                        className="relative inline-flex h-2 w-2 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                    </span>
                  </div>

                  <p className="mt-3 font-display text-2xl font-bold tabular-nums text-[var(--ink-primary)]">
                    {count}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                    SIGNALS CAPTURED
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-4 font-mono text-[10.5px] text-[var(--ink-muted)]">
          * 다중 채널에서 동시 포착된 항목은 해당 플랫폼 모두에 집계됩니다.
        </p>
      </div>
    </section>
  );
}
