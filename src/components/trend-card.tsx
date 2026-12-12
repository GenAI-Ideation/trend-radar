"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { ArrowRight, Eye } from "lucide-react";
import { CATEGORY_META, SIGNAL_META, SOURCE_META } from "@/lib/constants";
import type { PublishedTrendItem } from "@/lib/queries";

function handleSpotlightMove(e: MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
}

export function TrendCard({
  item,
  compact = false,
  onQuickView,
}: {
  item: PublishedTrendItem;
  compact?: boolean;
  onQuickView?: (item: PublishedTrendItem) => void;
}) {
  const signal = SIGNAL_META[item.signalStrength] ?? SIGNAL_META.notable;
  const cat = CATEGORY_META[item.category];
  const platforms = Array.from(
    new Set([item.primarySource, ...item.sources.map((s) => s.platform)])
  ).slice(0, 4);

  const isBreaking = item.signalStrength === "breaking";

  return (
    <article
      onMouseMove={handleSpotlightMove}
      className={`spotlight-card group flex h-full flex-col justify-between overflow-hidden rounded-3xl p-6 hover:-translate-y-1 hover:shadow-[0_18px_48px_-26px_rgba(34,211,238,0.35)] ${
        isBreaking ? "ring-1 ring-rose-500/25 dark:ring-rose-400/20" : ""
      }`}
    >
      <div className="space-y-3.5">
        {/* Layer 1: Minimal Signal Score + Category + Convergence */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-6 min-w-[30px] items-center justify-center rounded-md font-mono text-xs font-bold text-slate-950"
              style={{ backgroundColor: signal.color }}
            >
              {item.importanceScore}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: cat?.color ?? "#22D3EE" }}
              />
              {cat?.label ?? item.category}
            </span>
          </div>

          {item.crossSourceCount >= 2 ? (
            <span className="rounded-full bg-amber-500/12 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
              {item.crossSourceCount}개 채널
            </span>
          ) : (
            <span
              className="font-mono text-[10.5px] font-semibold"
              style={{ color: signal.color }}
            >
              {signal.label}
            </span>
          )}
        </div>

        {/* Layer 2: Crisp Korean Headline */}
        <Link href={`/trends/${item.slug}`} className="block">
          <h3 className="line-clamp-2 break-keep text-[17px] font-bold leading-[1.42] tracking-tight text-[var(--ink-primary)] transition-colors group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
            {item.title}
          </h3>
        </Link>

        {/* Layer 3: Concise 2-Line Summary */}
        {!compact && (
          <p className="line-clamp-2 break-keep text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
            {item.oneLiner}
          </p>
        )}
      </div>

      {/* Layer 4: Quiet Channel Dots + Quick Preview & Deep Dive */}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-3.5">
        <div className="flex items-center gap-2">
          {platforms.map((plat) => {
            const meta = SOURCE_META[plat] ?? SOURCE_META.web;
            return (
              <span
                key={plat}
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ink-muted)]"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: meta.color }}
                />
                {meta.shortLabel}
              </span>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold">
          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(item)}
              className="inline-flex items-center gap-1 text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>요약</span>
            </button>
          )}
          <Link
            href={`/trends/${item.slug}`}
            className="inline-flex items-center gap-1 text-cyan-600 transition-transform group-hover:translate-x-0.5 dark:text-cyan-300"
          >
            <span>전문</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
