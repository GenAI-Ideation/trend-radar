"use client";

import { motion } from "framer-motion";
import { BarChart3, Layers, Newspaper, Orbit } from "lucide-react";
import type { SourcePlatform, TrendCategory } from "@/db/schema";
import { CATEGORY_META, SOURCE_META } from "@/lib/constants";
import type { ArchiveData } from "@/lib/queries";
import { SourceBadge } from "./badges";

export function ArchiveTelemetry({ stats }: { stats: ArchiveData["stats"] }) {
  const sourceEntries = Object.entries(stats.sourceBreakdown).sort(
    (a, b) => b[1] - a[1]
  );
  const categoryEntries = Object.entries(stats.categoryBreakdown).sort(
    (a, b) => b[1] - a[1]
  );

  // Build SVG donut segments for channel distribution
  const totalForDonut = Math.max(
    1,
    sourceEntries.reduce((sum, [, c]) => sum + c, 0)
  );
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const donutSegments = sourceEntries.reduce<
    Array<{
      platform: SourcePlatform;
      count: number;
      pct: number;
      color: string;
      length: number;
      offset: number;
    }>
  >((acc, [src, cnt]) => {
    const platform = src in SOURCE_META ? (src as SourcePlatform) : "web";
    const pct = Math.round((cnt / totalForDonut) * 100);
    const length = (cnt / totalForDonut) * circumference;
    const prevSum = acc.reduce((s, item) => s + item.length, 0);
    acc.push({
      platform,
      count: cnt,
      pct,
      color: SOURCE_META[platform].color,
      length,
      offset: prevSum,
    });
    return acc;
  }, []);

  return (
    <div className="space-y-6">
      {/* Top KPI Telemetry Cards */}
      <section
        aria-label="누적 텔레메트리 요약"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="obs-panel rounded-3xl p-5"
        >
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
            <Newspaper className="h-4 w-4" />
            <span>Editions Logged</span>
          </div>
          <p className="mt-2 font-display text-4xl font-bold tabular-nums text-[var(--ink-primary)]">
            {stats.totalBriefings}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">누적 발행 브리핑</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.06 }}
          className="obs-panel rounded-3xl p-5"
        >
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            <BarChart3 className="h-4 w-4" />
            <span>Signals Indexed</span>
          </div>
          <p className="mt-2 font-display text-4xl font-bold tabular-nums text-[var(--ink-primary)]">
            {stats.totalTrends}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">누적 큐레이션 시그널</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.12 }}
          className="obs-panel rounded-3xl p-5"
        >
          <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <Layers className="h-4 w-4" />
            <span>Cross-Channel Spikes</span>
          </div>
          <p className="mt-2 font-display text-4xl font-bold tabular-nums text-[var(--ink-primary)]">
            {stats.crossChannelTrends}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">2개+ 채널 교차 화제</p>
        </motion.div>
      </section>

      {/* Visual Breakdown Charts */}
      {stats.totalTrends > 0 && (
        <section
          aria-label="채널 및 분야 분포 차트"
          className="grid grid-cols-1 gap-6 md:grid-cols-2"
        >
          {/* SVG Channel Orbital Donut */}
          <div className="obs-panel rounded-3xl p-6">
            <div className="flex items-center gap-2">
              <Orbit className="h-4 w-4 text-cyan-500 dark:text-cyan-400" />
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[var(--ink-primary)]">
                Channel Signal Distribution
              </h2>
            </div>

            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative h-36 w-36 shrink-0">
                <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    className="text-slate-300/30 dark:text-slate-800"
                    strokeWidth="12"
                  />
                  {donutSegments.map((seg) => (
                    <motion.circle
                      key={seg.platform}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="12"
                      strokeDasharray={`${Math.max(2, seg.length - 2)} ${circumference}`}
                      strokeDashoffset={-seg.offset}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.6 }}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-2xl font-bold text-[var(--ink-primary)]">
                    {stats.totalTrends}
                  </span>
                  <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--ink-muted)]">
                    TOTAL
                  </span>
                </div>
              </div>

              <div className="w-full flex-1 space-y-2.5">
                {donutSegments.map((seg) => (
                  <div
                    key={seg.platform}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <SourceBadge source={seg.platform} />
                    <span className="font-mono font-semibold text-[var(--ink-secondary)]">
                      {seg.count}건 ({seg.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Animated Category Momentum Bars */}
          <div className="obs-panel rounded-3xl p-6">
            <h2 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[var(--ink-primary)]">
              Category Momentum Breakdown
            </h2>
            <div className="mt-5 space-y-3">
              {categoryEntries.map(([cat, cnt]) => {
                const meta = CATEGORY_META[cat as TrendCategory];
                const pct = Math.round((cnt / stats.totalTrends) * 100);
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        {meta?.label ?? cat}
                      </span>
                      <span className="font-mono text-[var(--ink-secondary)]">
                        {cnt}건 ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800/90">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${Math.max(6, pct)}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full rounded-full"
                        style={{
                          backgroundColor: meta?.color ?? "#22D3EE",
                          boxShadow: meta?.glow
                            ? `0 0 12px ${meta.glow}`
                            : undefined,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
