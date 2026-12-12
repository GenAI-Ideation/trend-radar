"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Layers,
  Newspaper,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  EDITION_SLOTS,
  formatCoordinateDate,
  formatKstDateTime,
} from "@/lib/constants";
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
    const duration = 700;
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
  const [deckTab, setDeckTab] = useState<"summary" | "takeaways">("summary");

  const slotMeta = EDITION_SLOTS[briefing.editionSlot] ?? EDITION_SLOTS.special;
  const crossChannelCount = items.filter((i) => i.crossSourceCount >= 2).length;
  const peakScore =
    items.length > 0 ? Math.max(...items.map((i) => i.importanceScore)) : 0;
  const channelsCount = Math.max(
    briefing.sourcesCovered.length,
    new Set(items.flatMap((i) => [i.primarySource, ...i.sources.map((s) => s.platform)]))
      .size
  );

  // Build deterministic velocity sparkline from sorted item scores
  const sparkScores = [...items]
    .sort((a, b) => a.importanceScore - b.importanceScore)
    .map((i) => i.importanceScore);
  const sparkPoints =
    sparkScores.length > 1
      ? sparkScores
          .map((score, idx) => {
            const x = (idx / (sparkScores.length - 1)) * 120;
            const y = 30 - ((Math.max(40, score) - 40) / 60) * 26;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(" ")
      : "0,24 60,16 120,6";

  return (
    <section
      aria-label="최신 브리핑 관측 스테이지"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Left 7 Columns: Kinetic Presentation Hero & Velocity Readout */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="obs-panel-strong relative flex flex-col justify-between overflow-hidden rounded-3xl p-6 sm:p-9 lg:col-span-7"
      >
        {/* Top Luminous Edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-amber-400/60"
        />

        <div className="space-y-5">
          {/* Edition Coordinate Pill */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-3.5 py-1 font-mono text-[11px] font-semibold tracking-wider text-cyan-700 dark:border-cyan-400/35 dark:bg-cyan-400/10 dark:text-cyan-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-80" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span>
                EDITION // {formatCoordinateDate(briefing.editionDate)} · {slotMeta.code} · LIVE NEON SYNC
              </span>
            </div>

            <span className="font-mono text-[11px] text-[var(--ink-muted)]">
              {formatKstDateTime(briefing.publishedAt)} KST
            </span>
          </div>

          {/* Monumental Headline */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="space-y-3"
          >
            <h1 className="break-keep bg-gradient-to-br from-[var(--ink-primary)] via-[var(--ink-primary)] to-cyan-600 bg-clip-text text-2xl font-bold leading-[1.2] tracking-tight text-transparent sm:text-4xl dark:to-cyan-200">
              {briefing.title}
            </h1>
            <p className="break-keep text-base font-medium leading-relaxed text-[var(--ink-secondary)]">
              {briefing.subtitle}
            </p>
          </motion.div>

          {/* Intelligence Explosion Velocity Readout */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                <Activity className="h-3 w-3 text-cyan-500 dark:text-cyan-400" />
                <span>Signals</span>
              </div>
              <p className="mt-1 font-display text-2xl font-bold text-[var(--ink-primary)]">
                <AnimatedCounter target={items.length} />
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">큐레이션 신호</p>
            </div>

            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-300">
                <Layers className="h-3 w-3" />
                <span>Converged</span>
              </div>
              <p className="mt-1 font-display text-2xl font-bold text-amber-600 dark:text-amber-300">
                <AnimatedCounter target={crossChannelCount} />
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">교차 채널 화제</p>
            </div>

            <div className="rounded-2xl border border-rose-500/25 bg-rose-500/5 p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-rose-600 dark:text-rose-300">
                <Zap className="h-3 w-3" />
                <span>Peak IDX</span>
              </div>
              <div className="mt-1 flex items-end justify-between gap-1">
                <p className="font-display text-2xl font-bold text-rose-600 dark:text-rose-300">
                  <AnimatedCounter target={peakScore} />
                </p>
                <svg
                  viewBox="0 0 120 32"
                  className="h-6 w-14 overflow-visible"
                  aria-hidden="true"
                >
                  <polyline
                    fill="none"
                    stroke="#FB7185"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={sparkPoints}
                  />
                </svg>
              </div>
              <p className="text-[11px] text-[var(--ink-muted)]">최고 강도 지수</p>
            </div>

            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                <Sparkles className="h-3 w-3" />
                <span>Channels</span>
              </div>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-600 dark:text-emerald-300">
                <AnimatedCounter target={channelsCount} />
              </p>
              <p className="text-[11px] text-[var(--ink-muted)]">실시간 관측망</p>
            </div>
          </div>

          {/* Interactive Executive Summary / Key Takeaways Deck */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
              <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-glass)] p-0.5">
                <button
                  type="button"
                  onClick={() => setDeckTab("summary")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    deckTab === "summary"
                      ? "bg-cyan-500/20 text-cyan-700 shadow-sm dark:text-cyan-200"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  에디터 브리핑
                </button>
                <button
                  type="button"
                  onClick={() => setDeckTab("takeaways")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    deckTab === "takeaways"
                      ? "bg-amber-500/20 text-amber-700 shadow-sm dark:text-amber-200"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  핵심 테이크어웨이 ({briefing.keyTakeaways.length})
                </button>
              </div>

              <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)]">
                BRIEFING DECK
              </span>
            </div>

            <div className="mt-3.5 min-h-[124px]">
              <AnimatePresence mode="wait">
                {deckTab === "summary" ? (
                  <motion.p
                    key="summary"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="break-keep whitespace-pre-line text-sm leading-7 text-[var(--ink-secondary)]"
                  >
                    {briefing.executiveSummary}
                  </motion.p>
                ) : (
                  <motion.ul
                    key="takeaways"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-2.5"
                  >
                    {briefing.keyTakeaways.map((point, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--ink-primary)]"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500 dark:text-emerald-400" />
                        <span className="break-keep">{point}</span>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Hero CTA Bar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-2">
          <Link
            href={`/briefings/${briefing.slug}`}
            className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-[0_10px_30px_-10px_rgba(34,211,238,0.65)] transition-all hover:scale-[1.01] hover:shadow-[0_14px_38px_-10px_rgba(34,211,238,0.85)]"
          >
            <Newspaper className="h-4 w-4" />
            <span>에디션 전체 브리핑 열기 ({briefing.itemCount}건)</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <a
            href="#radar-explorer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5 font-mono text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-cyan-400/50 hover:text-[var(--ink-primary)]"
          >
            <span>전체 레이더 탐색 ↓</span>
          </a>
        </div>
      </motion.div>

      {/* Right 5 Columns: Interactive Orbital Signal Radar */}
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="lg:col-span-5"
      >
        <OrbitalSignalRadar items={items} />
      </motion.div>
    </section>
  );
}
