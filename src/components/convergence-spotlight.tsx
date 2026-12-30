"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Flame } from "lucide-react";
import { CATEGORY_META, SIGNAL_META, SOURCE_META } from "@/lib/constants";
import type { PublishedTrendItem } from "@/lib/queries";
import { SignalArtwork } from "./signal-artwork";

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
  const featured = [...crossItems, ...items.filter((item) => item.crossSourceCount < 2)].slice(0, 3);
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
        {/* Monumental Supernova Lead Card with Generative SVG Cover */}
        <motion.article
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.4 }}
          onMouseMove={handleSpotlightMove}
          className={`spotlight-card group relative flex flex-col justify-between overflow-hidden rounded-3xl hover:-translate-y-1 ${flanking.length ? "lg:col-span-7" : "lg:col-span-12 lg:grid lg:grid-cols-2 lg:items-center"}`}
        >
          {/* Full-Bleed Editorial SVG Thumbnail */}
          <Link
            href={`/trends/${lead.slug}`}
            className="relative block aspect-[24/11] w-full"
          >
            <SignalArtwork
              slug={lead.slug}
              category={lead.category}
              signalStrength={lead.signalStrength}
              importanceScore={lead.importanceScore}
              crossSourceCount={lead.crossSourceCount}
              variant="hero"
              className="h-full w-full"
            />
            <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-4 sm:p-5">
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/65 px-3 py-1 backdrop-blur-md">
                <span className="inline-flex h-5 min-w-[26px] items-center justify-center rounded-md bg-gradient-to-br from-amber-400 to-rose-500 font-mono text-[11px] font-bold text-slate-950">
                  {lead.importanceScore}
                </span>
                <span
                  className="text-xs font-semibold"
                  style={{ color: leadSignal.color }}
                >
                  {leadSignal.label}
                </span>
                <span className="text-xs text-slate-300">
                  · {CATEGORY_META[lead.category]?.label}
                </span>
              </div>

              {lead.crossSourceCount >= 2 && (
                <span className="rounded-full border border-amber-400/35 bg-slate-950/65 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-300 backdrop-blur-md">
                  {lead.crossSourceCount}개 채널 수렴
                </span>
              )}
            </div>
          </Link>

          <div className="flex flex-1 flex-col justify-between p-6 pt-5 sm:p-7 sm:pt-5">
            <div className="space-y-3.5">
              <Link href={`/trends/${lead.slug}`} className="block">
                <h3 className="break-keep text-xl font-bold leading-[1.32] tracking-tight text-[var(--ink-primary)] transition-colors group-hover:text-cyan-600 sm:text-2xl dark:group-hover:text-cyan-300">
                  {lead.title}
                </h3>
              </Link>

              <p className="line-clamp-2 break-keep text-[14.5px] leading-relaxed text-[var(--ink-secondary)]">
                {lead.oneLiner}
              </p>

              <div className="border-t border-[var(--border-hairline)] pt-3">
                <p className="line-clamp-2 break-keep text-xs font-normal leading-relaxed text-[var(--ink-secondary)] sm:text-[13px]">
                  <strong className="mr-1.5 font-semibold text-sky-700 dark:text-sky-300">
                    핵심 의미
                  </strong>
                  {lead.whyItMatters}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
              <ChannelDots item={lead} />

              <Link
                href={`/trends/${lead.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-600 transition-transform group-hover:translate-x-0.5 dark:text-cyan-300"
              >
                <span>심층 분석 읽기</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </motion.article>

        {/* Flanking 2 Visual Feature Cards */}
        <div className="flex flex-col gap-5 empty:hidden lg:col-span-5">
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
                className="spotlight-card group flex flex-1 flex-col justify-between overflow-hidden rounded-3xl hover:-translate-y-1"
              >
                <Link
                  href={`/trends/${item.slug}`}
                  className={`relative block w-full ${flanking.length === 1 ? "aspect-[24/11]" : "h-36"}`}
                >
                  <SignalArtwork
                    slug={item.slug}
                    category={item.category}
                    signalStrength={item.signalStrength}
                    importanceScore={item.importanceScore}
                    crossSourceCount={item.crossSourceCount}
                    variant="card"
                    className="h-full w-full"
                  />
                  <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3.5">
                    <div className="flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/65 px-2.5 py-0.5 backdrop-blur-md">
                      <span
                        className="inline-flex h-5 min-w-[24px] items-center justify-center rounded font-mono text-[10.5px] font-bold text-slate-950"
                        style={{ backgroundColor: sig.color }}
                      >
                        {item.importanceScore}
                      </span>
                      <span className="text-[11px] font-medium text-slate-200">
                        {CATEGORY_META[item.category]?.label}
                      </span>
                    </div>

                    {item.crossSourceCount >= 2 && (
                      <span className="rounded-full border border-amber-400/35 bg-slate-950/65 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-amber-300 backdrop-blur-md">
                        {item.crossSourceCount}개 채널
                      </span>
                    )}
                  </div>
                </Link>

                <div className="flex flex-1 flex-col justify-between p-5 pt-4">
                  <div className="space-y-2">
                    <Link href={`/trends/${item.slug}`} className="block">
                      <h3 className="line-clamp-2 break-keep text-[16px] font-bold leading-snug text-[var(--ink-primary)] transition-colors group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
                        {item.title}
                      </h3>
                    </Link>

                    <p className="line-clamp-2 break-keep text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {item.oneLiner}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                    <ChannelDots item={item} />
                    <Link
                      href={`/trends/${item.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 transition-transform group-hover:translate-x-0.5 dark:text-cyan-300"
                    >
                      <span>읽기</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
