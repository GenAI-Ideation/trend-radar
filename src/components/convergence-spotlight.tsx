"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Flame } from "lucide-react";
import { CATEGORY_META, SIGNAL_META, SOURCE_META } from "@/lib/constants";
import type { PublishedTrendItem } from "@/lib/queries";

function handleSpotlightMove(e: MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
}

function ChannelDots({ item }: { item: PublishedTrendItem }) {
  const platforms = Array.from(
    new Set([item.primarySource, ...item.sources.map((s) => s.platform)])
  ).slice(0, 4);

  return (
    <div className="flex items-center gap-2">
      {platforms.map((plat) => {
        const meta = SOURCE_META[plat] ?? SOURCE_META.web;
        return (
          <span
            key={plat}
            className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[var(--ink-muted)]"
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
  );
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
  const leadSignal = SIGNAL_META[lead.signalStrength] ?? SIGNAL_META.notable;

  return (
    <section aria-label="핵심 하이라이트" className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Flame className="h-4.5 w-4.5 text-amber-500 dark:text-amber-400" />
          <h2 className="text-xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
            지금 가장 뜨거운 시그널
          </h2>
        </div>
        <span className="font-mono text-xs text-[var(--ink-muted)]">
          TOP {featured.length}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Monumental Supernova Lead Card */}
        <motion.article
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.4 }}
          onMouseMove={handleSpotlightMove}
          className="spotlight-card group relative flex flex-col justify-between overflow-hidden rounded-3xl p-7 hover:-translate-y-1 sm:p-8 lg:col-span-7"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-400 via-rose-500 to-cyan-400"
          />

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 min-w-[34px] items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-rose-500 font-mono text-xs font-bold text-slate-950">
                  {lead.importanceScore}
                </span>
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: leadSignal.color }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: leadSignal.color }}
                  />
                  {leadSignal.label}
                </span>
                <span className="text-xs text-[var(--ink-muted)]">
                  · {CATEGORY_META[lead.category]?.label}
                </span>
              </div>

              {lead.crossSourceCount >= 2 && (
                <span className="rounded-full bg-amber-500/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  {lead.crossSourceCount}개 채널 수렴
                </span>
              )}
            </div>

            <Link href={`/trends/${lead.slug}`} className="block">
              <h3 className="break-keep text-xl font-bold leading-[1.32] tracking-tight text-[var(--ink-primary)] transition-colors group-hover:text-cyan-600 sm:text-2xl dark:group-hover:text-cyan-300">
                {lead.title}
              </h3>
            </Link>

            <p className="line-clamp-2 break-keep text-[14.5px] leading-relaxed text-[var(--ink-secondary)]">
              {lead.oneLiner}
            </p>

            {/* Concise Single-Block Key Insight */}
            <div className="border-l-2 border-cyan-400/70 pl-4">
              <p className="line-clamp-2 break-keep text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-[13px]">
                <strong className="mr-1.5 font-semibold text-cyan-700 dark:text-cyan-300">
                  핵심 의미
                </strong>
                {lead.whyItMatters}
              </p>
            </div>
          </div>

          <div className="mt-7 flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
            <ChannelDots item={lead} />

            <Link
              href={`/trends/${lead.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-600 transition-transform group-hover:translate-x-0.5 dark:text-cyan-300"
            >
              <span>심층 분석 읽기</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.article>

        {/* Flanking 2 Clean High-Velocity Cards */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {flanking.map((item, idx) => {
            const sig = SIGNAL_META[item.signalStrength] ?? SIGNAL_META.notable;
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.4, delay: 0.07 * (idx + 1) }}
                onMouseMove={handleSpotlightMove}
                className="spotlight-card group flex flex-1 flex-col justify-between rounded-3xl p-6 hover:-translate-y-1"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-flex h-6 min-w-[30px] items-center justify-center rounded-md font-mono text-xs font-bold text-slate-950"
                        style={{ backgroundColor: sig.color }}
                      >
                        {item.importanceScore}
                      </span>
                      <span className="text-xs font-medium text-[var(--ink-muted)]">
                        {CATEGORY_META[item.category]?.label}
                      </span>
                    </div>

                    {item.crossSourceCount >= 2 && (
                      <span className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                        {item.crossSourceCount}개 채널
                      </span>
                    )}
                  </div>

                  <Link href={`/trends/${item.slug}`} className="block">
                    <h3 className="line-clamp-2 break-keep text-[16.5px] font-bold leading-snug text-[var(--ink-primary)] transition-colors group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
                      {item.title}
                    </h3>
                  </Link>

                  <p className="line-clamp-2 break-keep text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {item.oneLiner}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3.5">
                  <ChannelDots item={item} />
                  <Link
                    href={`/trends/${item.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 transition-transform group-hover:translate-x-0.5 dark:text-cyan-300"
                  >
                    <span>읽기</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
