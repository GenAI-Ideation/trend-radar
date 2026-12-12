"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { EDITION_SLOTS, formatKoreanDate } from "@/lib/constants";
import type { PublishedBriefing, PublishedTrendItem } from "@/lib/queries";
import { OrbitalSignalRadar } from "./orbital-signal-radar";

function AnimatedCounter({ target }: { target: number }) {
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduceMotion) return;

    let rafId = 0;
    const duration = 650;
    const start = performance.now();

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * target));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target]);

  return <span className="tabular-nums">{display}</span>;
}

export function HeroStage({
  briefing,
  items,
}: {
  briefing: PublishedBriefing;
  items: PublishedTrendItem[];
}) {
  const [summaryOpen, setSummaryOpen] = useState(false);

  const slotMeta = EDITION_SLOTS[briefing.editionSlot] ?? EDITION_SLOTS.special;
  const crossChannelCount = items.filter((i) => i.crossSourceCount >= 2).length;
  const peakScore =
    items.length > 0 ? Math.max(...items.map((i) => i.importanceScore)) : 0;

  return (
    <section
      aria-label="오늘의 브리핑 요약"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch"
    >
      {/* Left 7 Columns: Airy Keynote Typography & Scannable Takeaways */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="obs-panel-strong relative flex flex-col justify-between overflow-hidden rounded-3xl p-7 sm:p-9 lg:col-span-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-amber-400/50"
        />

        <div className="space-y-6">
          {/* Minimal Clean Eyebrow */}
          <div className="inline-flex items-center gap-2.5 text-xs font-medium text-[var(--ink-secondary)]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span className="font-mono text-cyan-600 dark:text-cyan-300">
              {formatKoreanDate(briefing.editionDate)}
            </span>
            <span className="opacity-35">·</span>
            <span>{slotMeta.label}</span>
          </div>

          {/* Monumental Breathing Headline */}
          <h1 className="break-keep bg-gradient-to-br from-[var(--ink-primary)] via-[var(--ink-primary)] to-cyan-600 bg-clip-text text-[26px] font-bold leading-[1.26] tracking-[-0.025em] text-transparent sm:text-[34px] dark:to-cyan-200">
            {briefing.title}
          </h1>

          {/* 3 Instant-Scan Numbered Takeaways (Replaces Dense Wall of Text) */}
          <ul className="space-y-3 pt-1">
            {briefing.keyTakeaways.slice(0, summaryOpen ? undefined : 3).map((point, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 text-[14.5px] leading-relaxed text-[var(--ink-secondary)]"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-cyan-500/35 bg-cyan-500/10 font-mono text-[10px] font-bold text-cyan-600 dark:text-cyan-300">
                  {idx + 1}
                </span>
                <span className="break-keep">{point}</span>
              </li>
            ))}
          </ul>

          {/* Progressive Disclosure: Full Editor Summary on Demand */}
          <div>
            <button
              type="button"
              aria-expanded={summaryOpen}
              onClick={() => setSummaryOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)] transition-colors hover:text-cyan-600 dark:hover:text-cyan-300"
            >
              <span>{summaryOpen ? "접기" : "전체 요약과 에디터 총평 펼치기"}</span>
              {summaryOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            <AnimatePresence initial={false}>
              {summaryOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.24 }}
                  className="overflow-hidden"
                >
                  <p className="mt-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 break-keep whitespace-pre-line text-sm leading-7 text-[var(--ink-secondary)]">
                    {briefing.executiveSummary}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Clean Unboxed Telemetry Numerals + Single Primary CTA */}
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6 border-t border-[var(--border-hairline)] pt-6">
          <div className="flex items-center gap-6 sm:gap-8">
            <div>
              <p className="font-display text-2xl font-bold leading-none text-[var(--ink-primary)] sm:text-3xl">
                <AnimatedCounter target={items.length} />
              </p>
              <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                포착 시그널
              </p>
            </div>
            <div className="h-7 w-px bg-[var(--border-hairline)]" />
            <div>
              <p className="font-display text-2xl font-bold leading-none text-amber-600 sm:text-3xl dark:text-amber-300">
                <AnimatedCounter target={crossChannelCount} />
              </p>
              <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                교차 수렴
              </p>
            </div>
            <div className="h-7 w-px bg-[var(--border-hairline)]" />
            <div>
              <p className="font-display text-2xl font-bold leading-none text-cyan-600 sm:text-3xl dark:text-cyan-300">
                <AnimatedCounter target={peakScore} />
              </p>
              <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                최고 강도
              </p>
            </div>
          </div>

          <Link
            href={`/briefings/${briefing.slug}`}
            className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-[0_10px_28px_-10px_rgba(34,211,238,0.65)] transition-all hover:scale-[1.02]"
          >
            <span>브리핑 탐색하기</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </motion.div>

      {/* Right 5 Columns: Interactive Orbital Signal Radar */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        className="lg:col-span-5"
      >
        <OrbitalSignalRadar items={items} />
      </motion.div>
    </section>
  );
}
