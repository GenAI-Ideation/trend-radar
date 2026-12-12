"use client";

import { motion } from "framer-motion";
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
      {/* Clean Uncluttered KPI Strip */}
      <section
        aria-label="요약 통계"
        className="obs-panel grid grid-cols-3 divide-x divide-[var(--border-hairline)] rounded-3xl py-6"
      >
        <div className="px-5 text-center sm:px-8">
          <p className="font-display text-3xl font-bold tabular-nums text-[var(--ink-primary)] sm:text-4xl">
            {stats.totalBriefings}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">발행 에디션</p>
        </div>

        <div className="px-5 text-center sm:px-8">
          <p className="font-display text-3xl font-bold tabular-nums text-cyan-600 sm:text-4xl dark:text-cyan-300">
            {stats.totalTrends}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">큐레이션 시그널</p>
        </div>

        <div className="px-5 text-center sm:px-8">
          <p className="font-display text-3xl font-bold tabular-nums text-amber-600 sm:text-4xl dark:text-amber-300">
            {stats.crossChannelTrends}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">교차 수렴</p>
        </div>
      </section>

      {stats.totalTrends > 0 && (
        <section
          aria-label="채널 및 분야 분포"
          className="grid grid-cols-1 gap-6 md:grid-cols-2"
        >
          <div className="obs-panel rounded-3xl p-6">
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">
              대표 채널 분포
            </h2>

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
                  <span className="text-[10px] text-[var(--ink-muted)]">
                    전체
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
                    <span className="font-mono text-[var(--ink-secondary)]">
                      {seg.count}건 ({seg.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="obs-panel rounded-3xl p-6">
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">
              분야별 분포
            </h2>
            <div className="mt-5 space-y-3">
              {categoryEntries.map(([cat, cnt]) => {
                const meta = CATEGORY_META[cat as TrendCategory];
                const pct = Math.round((cnt / stats.totalTrends) * 100);
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--ink-primary)]">
                        {meta?.label ?? cat}
                      </span>
                      <span className="font-mono text-[var(--ink-secondary)]">
                        {cnt}건 ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800/90">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${Math.max(6, pct)}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: meta?.color ?? "#22D3EE" }}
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
