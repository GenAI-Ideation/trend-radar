"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { SourcePlatform, TrendCategory } from "@/db/schema";
import { CATEGORY_META, SIGNAL_META, SOURCE_META } from "@/lib/constants";
import type { PublishedTrendItem } from "@/lib/queries";

const CENTER = 200;

const CATEGORY_ANGLES: Record<TrendCategory, number> = {
  "ai-models": -80,
  agents: -28,
  "dev-tools": 24,
  infra: 76,
  "open-source": 128,
  product: 180,
  industry: 232,
};

const CHANNEL_BEACONS: Array<{
  platform: SourcePlatform;
  label: string;
  angleDeg: number;
}> = [
  { platform: "geeknews", label: "GN", angleDeg: -135 },
  { platform: "hackernews", label: "HN", angleDeg: -45 },
  { platform: "x", label: "X", angleDeg: 45 },
  { platform: "threads", label: "TH", angleDeg: 135 },
];

function hashSlug(slug: string): number {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i += 1) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function polarToCartesian(angleDeg: number, radius: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((CENTER + Math.cos(rad) * radius).toFixed(2)),
    y: Number((CENTER + Math.sin(rad) * radius).toFixed(2)),
  };
}

function scoreToRadius(score: number, jitter: number): number {
  const clamped = Math.max(40, Math.min(100, score));
  if (clamped >= 90) {
    const t = (100 - clamped) / 10;
    return 32 + t * 28 + jitter * 7;
  }
  if (clamped >= 80) {
    const t = (89 - clamped) / 9;
    return 74 + t * 34 + jitter * 7;
  }
  const t = (79 - clamped) / 39;
  return 120 + t * 32 + jitter * 7;
}

export function OrbitalSignalRadar({ items }: { items: PublishedTrendItem[] }) {
  const plotted = useMemo(() => {
    const sorted = [...items]
      .sort((a, b) => b.importanceScore - a.importanceScore)
      .slice(0, 16);
    const bucketCounts: Record<string, number> = {};

    return sorted.map((item, rankIdx) => {
      const idxInCat = bucketCounts[item.category] ?? 0;
      bucketCounts[item.category] = idxInCat + 1;

      const baseAngle = CATEGORY_ANGLES[item.category] ?? 0;
      const slugNoise = hashSlug(item.slug);
      const angleOffset =
        (idxInCat % 2 === 0 ? 1 : -1) * (10 + idxInCat * 8) +
        (slugNoise - 0.5) * 14;
      const angle = baseAngle + angleOffset;
      const radius = scoreToRadius(item.importanceScore, slugNoise - 0.5);
      const pos = polarToCartesian(angle, radius);
      const nodeSize =
        5.5 + ((Math.max(50, item.importanceScore) - 50) / 50) * 5.5;
      const signalColor = SIGNAL_META[item.signalStrength]?.color ?? "#22D3EE";
      const catColor = CATEGORY_META[item.category]?.color ?? "#22D3EE";
      const platforms = Array.from(
        new Set<SourcePlatform>([
          item.primarySource,
          ...item.sources.map((s) => s.platform),
        ])
      );

      return {
        item,
        rank: rankIdx + 1,
        x: pos.x,
        y: pos.y,
        nodeSize: Number(nodeSize.toFixed(2)),
        color: item.signalStrength === "breaking" ? signalColor : catColor,
        platforms,
      };
    });
  }, [items]);

  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = plotted.length > 0 ? activeIndex % plotted.length : 0;
  const activeNode = plotted[safeIndex] ?? null;

  const beaconCoords = useMemo(
    () =>
      CHANNEL_BEACONS.map((b) => ({
        ...b,
        ...polarToCartesian(b.angleDeg, 178),
        color: SOURCE_META[b.platform].color,
      })),
    []
  );

  if (plotted.length === 0) return null;

  function step(delta: number) {
    setActiveIndex((prev) => (prev + delta + plotted.length) % plotted.length);
  }

  return (
    <div className="obs-panel-strong relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-5 shadow-[0_24px_80px_-36px_rgba(34,211,238,0.3)] sm:p-6">
      {/* Subtle Top Bar + Keynote Stepper */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--ink-secondary)]">
          실시간 시그널 레이더
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="이전 시그널"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] transition-colors hover:border-cyan-400/50 hover:text-[var(--ink-primary)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[44px] text-center font-mono text-[11px] font-semibold tabular-nums text-[var(--ink-muted)]">
            {String(safeIndex + 1).padStart(2, "0")}/
            {String(plotted.length).padStart(2, "0")}
          </span>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="다음 시그널"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] transition-colors hover:border-cyan-400/50 hover:text-[var(--ink-primary)]"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Sculpted SVG Observatory Radar */}
      <div className="relative mx-auto my-2 aspect-square w-full max-w-[330px]">
        <svg
          viewBox="0 0 400 400"
          role="img"
          aria-label="실시간 트렌드 시그널 궤도 레이더"
          className="h-full w-full select-none overflow-visible"
        >
          <defs>
            <radialGradient id="radar-core-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.22" />
              <stop offset="48%" stopColor="#22D3EE" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="sweep-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
            </linearGradient>
            <filter id="node-glow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="3.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle cx={CENTER} cy={CENTER} r="170" fill="url(#radar-core-glow)" />

          {/* Concentric Rings */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r="164"
            fill="none"
            stroke="currentColor"
            className="text-slate-400/20 dark:text-cyan-400/16"
            strokeWidth="1"
          />
          <circle
            cx={CENTER}
            cy={CENTER}
            r="114"
            fill="none"
            stroke="currentColor"
            className="text-slate-400/22 dark:text-cyan-400/20"
            strokeDasharray="3 6"
            strokeWidth="1"
          />
          <circle
            cx={CENTER}
            cy={CENTER}
            r="64"
            fill="none"
            stroke="currentColor"
            className="text-amber-500/35 dark:text-amber-400/35"
            strokeWidth="1.2"
          />

          {/* Subtle Ring Labels */}
          <text
            x={CENTER}
            y={CENTER - 52}
            textAnchor="middle"
            className="fill-amber-600/75 font-mono text-[8px] font-semibold tracking-widest dark:fill-amber-300/75"
          >
            90+
          </text>
          <text
            x={CENTER}
            y={CENTER - 102}
            textAnchor="middle"
            className="fill-cyan-700/65 font-mono text-[8px] tracking-widest dark:fill-cyan-300/60"
          >
            80+
          </text>

          {/* Rotating Sweep Beam */}
          <g className="animate-radar-sweep">
            <path
              d="M 200 200 L 200 36 A 164 164 0 0 1 304 75 Z"
              fill="url(#sweep-grad)"
              opacity="0.7"
            />
            <line
              x1={CENTER}
              y1={CENTER}
              x2={CENTER}
              y2="36"
              stroke="#22D3EE"
              strokeOpacity="0.55"
              strokeWidth="1.15"
            />
          </g>

          {/* Perimeter Channel Anchors */}
          {beaconCoords.map((b) => (
            <g key={b.platform}>
              <circle
                cx={b.x}
                cy={b.y}
                r="11"
                fill="var(--bg-void-deep)"
                stroke={b.color}
                strokeOpacity="0.5"
                strokeWidth="1"
              />
              <text
                x={b.x}
                y={b.y + 3}
                textAnchor="middle"
                fill={b.color}
                className="font-mono text-[8.5px] font-bold"
              >
                {b.label}
              </text>
            </g>
          ))}

          {/* Active Node Convergence Filaments */}
          {activeNode &&
            activeNode.platforms.map((plat) => {
              const beacon = beaconCoords.find((b) => b.platform === plat);
              if (!beacon) return null;
              const ctrlX =
                (activeNode.x + beacon.x) / 2 + (CENTER - activeNode.x) * 0.16;
              const ctrlY =
                (activeNode.y + beacon.y) / 2 + (CENTER - activeNode.y) * 0.16;
              return (
                <path
                  key={`${activeNode.item.slug}-${plat}`}
                  d={`M ${activeNode.x} ${activeNode.y} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${beacon.x} ${beacon.y}`}
                  fill="none"
                  stroke={beacon.color}
                  strokeOpacity={0.7}
                  strokeWidth={1.5}
                />
              );
            })}

          {/* Plotted Signal Nodes */}
          {plotted.map((node, idx) => {
            const isSelected = safeIndex === idx;
            const isCross = node.item.crossSourceCount >= 2;

            return (
              <g
                key={node.item.slug}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                role="button"
                tabIndex={0}
                aria-label={`${node.rank}위: ${node.item.title}`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveIndex(idx);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                {isCross && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={node.nodeSize + 5}
                    fill="none"
                    stroke="#FBBF24"
                    strokeOpacity={isSelected ? 0.9 : 0.35}
                    strokeWidth="1.1"
                    strokeDasharray="2 3"
                  />
                )}

                {isSelected && (
                  <motion.circle
                    cx={node.x}
                    cy={node.y}
                    r={node.nodeSize + 10.5}
                    fill="none"
                    stroke={node.color}
                    strokeWidth="1.4"
                    initial={{ scale: 0.72, opacity: 0 }}
                    animate={{ scale: 1, opacity: 0.9 }}
                    transition={{ duration: 0.22 }}
                  />
                )}

                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.nodeSize + 8}
                  fill="transparent"
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected ? node.nodeSize + 1.5 : node.nodeSize}
                  fill={node.color}
                  fillOpacity={isSelected ? 1 : 0.75}
                  filter="url(#node-glow)"
                />

                {/* Top 3 intuitive rank numbers directly inside/near nodes */}
                {node.rank <= 3 ? (
                  <text
                    x={node.x}
                    y={node.y + 3}
                    textAnchor="middle"
                    className="pointer-events-none fill-slate-950 font-mono text-[8.5px] font-bold"
                  >
                    {node.rank}
                  </text>
                ) : (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={Math.max(1.8, node.nodeSize * 0.34)}
                    fill="#FFFFFF"
                    fillOpacity={isSelected ? 0.95 : 0.6}
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Ultra-Clean Floating Live Signal HUD */}
      {activeNode && (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeNode.item.slug}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.18 }}
            className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex h-6 min-w-[30px] items-center justify-center rounded-lg font-mono text-xs font-bold text-slate-950"
                  style={{ backgroundColor: activeNode.color }}
                >
                  {activeNode.item.importanceScore}
                </span>
                <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                  {CATEGORY_META[activeNode.item.category]?.label}
                </span>
                {activeNode.item.crossSourceCount >= 2 && (
                  <span className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                    · {activeNode.item.crossSourceCount}개 채널
                  </span>
                )}
              </div>

              <Link
                href={`/trends/${activeNode.item.slug}`}
                className="inline-flex items-center gap-0.5 text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-300"
              >
                <span>읽기</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <Link
              href={`/trends/${activeNode.item.slug}`}
              className="mt-2.5 line-clamp-2 block break-keep text-[14.5px] font-bold leading-snug text-[var(--ink-primary)] transition-colors hover:text-cyan-600 dark:hover:text-cyan-300"
            >
              {activeNode.item.title}
            </Link>

            <p className="mt-1.5 line-clamp-1 text-xs text-[var(--ink-muted)]">
              {activeNode.item.oneLiner}
            </p>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
