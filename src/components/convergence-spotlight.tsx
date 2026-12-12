"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Flame,
  Layers,
  MessageSquare,
  Sparkles,
  TrendingUp,
} from "lucide-react";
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

export function ConvergenceSpotlight({
  items,
}: {
  items: PublishedTrendItem[];
}) {
  if (items.length === 0) return null;

  const crossItems = items.filter((item) => item.crossSourceCount >= 2);
  const featured = (crossItems.length > 0 ? crossItems : items).slice(0, 3);
  const [lead, ...flanking] = featured;
  const isCrossMode = crossItems.length > 0;

  return (
    <section aria-label="교차 채널 수렴 스포트라이트" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-[0.16em] text-amber-600 dark:text-amber-400">
            <Flame className="h-3.5 w-3.5" />
            <span>
              {isCrossMode
                ? "Cross-Channel Convergence"
                : "Peak Signal Spotlight"}
            </span>
          </div>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
            {isCrossMode
              ? "다중 채널 동시 수렴 · 초신성 시그널"
              : "이번 에디션 최고 강도 시그널"}
          </h2>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-amber-700 dark:border-amber-400/35 dark:text-amber-300">
          <Layers className="h-3.5 w-3.5" />
          {isCrossMode
            ? `${crossItems.length}개 신호 2개+ 채널 동시 포착`
            : `TOP ${featured.length} HIGH-VELOCITY SIGNALS`}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Monumental Supernova Feature Card */}
        <motion.article
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.45 }}
          onMouseMove={handleSpotlightMove}
          className="spotlight-card group relative flex flex-col justify-between overflow-hidden rounded-3xl p-6 shadow-[0_24px_70px_-36px_rgba(251,191,36,0.45)] hover:-translate-y-1 sm:p-8 lg:col-span-7"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-400 via-rose-500 to-cyan-400"
          />

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-600 dark:text-amber-300">
                  SIGNAL #01
                </span>
                <SignalBadge signal={lead.signalStrength} />
                <CategoryBadge category={lead.category} />
                <CrossChannelBadge count={lead.crossSourceCount} />
              </div>
              <ImportanceMeter score={lead.importanceScore} />
            </div>

            <Link href={`/trends/${lead.slug}`} className="block">
              <h3 className="break-keep text-xl font-bold leading-snug tracking-tight text-[var(--ink-primary)] transition-colors group-hover:text-cyan-600 sm:text-2xl dark:group-hover:text-cyan-300">
                {lead.title}
              </h3>
            </Link>

            {lead.originalTitle && (
              <p className="truncate font-mono text-xs text-[var(--ink-muted)]">
                {lead.originalTitle}
              </p>
            )}

            <p className="break-keep text-sm leading-7 text-[var(--ink-secondary)]">
              {lead.oneLiner}
            </p>

            {/* Why It Matters Highlight Strip */}
            <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/6 p-4 dark:border-cyan-400/20 dark:bg-cyan-400/6">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-cyan-600 dark:text-cyan-300">
                WHY IT MATTERS
              </p>
              <p className="mt-1.5 break-keep text-sm leading-relaxed text-[var(--ink-primary)]">
                {lead.whyItMatters}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              {lead.sources.slice(0, 4).map((src, idx) => (
                <span
                  key={`${src.platform}-${idx}`}
                  className="inline-flex items-center gap-1.5"
                >
                  <SourceBadge source={src.platform} />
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

            <div className="flex items-center gap-4 text-xs font-bold">
              <Link
                href={`/trends/${lead.slug}`}
                className="inline-flex items-center gap-1 text-cyan-600 hover:underline dark:text-cyan-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>심층 브리핑</span>
              </Link>
              <a
                href={lead.primaryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <span>원문</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </motion.article>

        {/* Flanking High-Velocity Cards */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {flanking.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.45, delay: 0.08 * (idx + 1) }}
              onMouseMove={handleSpotlightMove}
              className="spotlight-card group flex flex-1 flex-col justify-between rounded-3xl p-5 hover:-translate-y-1"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-cyan-600 dark:text-cyan-400">
                      #{String(idx + 2).padStart(2, "0")}
                    </span>
                    <SignalBadge signal={item.signalStrength} />
                    <CrossChannelBadge count={item.crossSourceCount} />
                  </div>
                  <ImportanceMeter score={item.importanceScore} />
                </div>

                <Link href={`/trends/${item.slug}`} className="mt-3 block">
                  <h3 className="break-keep text-base font-bold leading-snug text-[var(--ink-primary)] transition-colors group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
                    {item.title}
                  </h3>
                </Link>

                <p className="mt-2 line-clamp-2 break-keep text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {item.oneLiner}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {item.sources.slice(0, 3).map((src, sIdx) => (
                    <SourceBadge
                      key={`${src.platform}-${sIdx}`}
                      source={src.platform}
                      compact
                    />
                  ))}
                </div>
                <Link
                  href={`/trends/${item.slug}`}
                  className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-300"
                >
                  <span>심층 분석</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
