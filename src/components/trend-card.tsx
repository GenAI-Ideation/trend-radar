"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, MessageSquare, Sparkles, TrendingUp } from "lucide-react";
import type { PublishedTrendItem } from "@/lib/queries";
import {
  CategoryBadge,
  CrossChannelBadge,
  ImportanceMeter,
  SignalBadge,
  SourceBadge,
} from "./badges";

function handleSpotlightMove(e: MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
}

export function TrendCard({
  item,
  rank,
  compact = false,
}: {
  item: PublishedTrendItem;
  rank?: number;
  compact?: boolean;
}) {
  const uniqueSources = item.sources.length
    ? item.sources
    : [{ platform: item.primarySource, url: item.primaryUrl }];

  const isBreaking = item.signalStrength === "breaking";

  return (
    <article
      onMouseMove={handleSpotlightMove}
      className={`spotlight-card group flex flex-col justify-between overflow-hidden rounded-2xl p-5 hover:-translate-y-1 hover:shadow-[0_18px_48px_-24px_rgba(34,211,238,0.35)] ${
        isBreaking ? "ring-1 ring-rose-500/25 dark:ring-rose-400/25" : ""
      }`}
    >
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {typeof rank === "number" && (
              <span className="mr-0.5 font-mono text-xs font-bold text-cyan-600 dark:text-cyan-400">
                #{String(rank).padStart(2, "0")}
              </span>
            )}
            <SignalBadge signal={item.signalStrength} />
            <CategoryBadge category={item.category} />
            <CrossChannelBadge count={item.crossSourceCount} />
          </div>
          <ImportanceMeter score={item.importanceScore} />
        </div>

        <Link href={`/trends/${item.slug}`} className="block">
          <h3 className="break-keep text-[17px] font-bold leading-snug tracking-tight text-[var(--ink-primary)] transition-colors group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
            {item.title}
          </h3>
        </Link>

        {item.originalTitle && !compact && (
          <p className="mt-1 truncate font-mono text-[11px] text-[var(--ink-muted)]">
            {item.originalTitle}
          </p>
        )}

        <p className="mt-2.5 break-keep text-sm leading-relaxed text-[var(--ink-secondary)]">
          {item.oneLiner}
        </p>

        {!compact && item.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {item.tags.slice(0, 5).map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--ink-muted)]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {uniqueSources.slice(0, 3).map((src, idx) => (
            <span
              key={`${src.platform}-${idx}`}
              className="inline-flex items-center gap-1.5"
            >
              <SourceBadge
                source={src.platform}
                compact={uniqueSources.length > 2}
              />
              {(typeof src.points === "number" ||
                typeof src.comments === "number") && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--ink-muted)]">
                  {typeof src.points === "number" && (
                    <span className="inline-flex items-center gap-0.5">
                      <TrendingUp className="h-3 w-3" />
                      {src.points}
                    </span>
                  )}
                  {typeof src.comments === "number" && (
                    <span className="inline-flex items-center gap-0.5">
                      <MessageSquare className="h-3 w-3" />
                      {src.comments}
                    </span>
                  )}
                </span>
              )}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold">
          <Link
            href={`/trends/${item.slug}`}
            className="inline-flex items-center gap-1 text-cyan-600 transition-transform group-hover:translate-x-0.5 hover:underline dark:text-cyan-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>심층 분석</span>
          </Link>
          <a
            href={item.primaryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
          >
            <span>원문</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}
