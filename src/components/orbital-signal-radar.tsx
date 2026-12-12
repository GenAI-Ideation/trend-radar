"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Crosshair, Layers, Sparkles } from "lucide-react";
import type { SourcePlatform, TrendCategory } from "@/db/schema";
import { CATEGORY_META, SIGNAL_META, SOURCE_META } from "@/lib/constants";
import type { PublishedTrendItem } from "@/lib/queries";
import { CrossChannelBadge, SignalBadge, SourceBadge } from "./badges";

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
  // 90+ -> Core Singularity (28..64), 80-89 -> High Velocity (72..114), <80 -> Frontier (122..162)
  if (clamped >= 90) {
    const t = (100 - clamped) / 10;
    return 30 + t * 30 + jitter * 8;
  }
  if (clamped >= 80) {
    const t = (89 - clamped) / 9;
    return 74 + t * 36 + jitter * 8;
  }
  const t = (79 - clamped) / 39;
  return 122 + t * 34 + jitter * 8;
}

export function OrbitalSignalRadar({ items }: { items: PublishedTrendItem[] }) {
  const plotted = useMemo(() => {
    const bucketCounts: Record<string, number> = {};
    return items.slice(0, 18).map((item) => {
      const idxInCat = bucketCounts[item.category] ?? 0;
      bucketCounts[item.category] = idxInCat + 1;

      const baseAngle = CATEGORY_ANGLES[item.category] ?? 0;
      const slugNoise = hashSlug(item.slug);
      const angleOffset = (idxInCat % 2 === 0 ? 1 : -1) * (8 + idxInCat * 7) + (slugNoise - 0.5) * 14;
      const angle = baseAngle + angleOffset;
      const radius = scoreToRadius(item.importanceScore, slugNoise - 0.5);
      const pos = polarToCartesian(angle, radius);
      const nodeSize = 5 + ((Math.max(50, item.importanceScore) - 50) / 50) * 5.5;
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
        x: pos.x,
        y: pos.y,
        nodeSize: Number(nodeSize.toFixed(2)),
        color: item.signalStrength === "breaking" ? signalColor : catColor,
        platforms,
      };
    });
  }, [items]);

  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    plotted[0]?.item.slug ?? null
  );

  const activeNode =
    plotted.find((p) => p.item.slug === selectedSlug) ?? plotted[0] ?? null;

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

  return (
    <div className="obs-panel-strong relative flex flex-col justify-between overflow-hidden rounded-3xl p-5 shadow-[0_24px_80px_-32px_rgba(34,211,238,0.28)] sm:p-6">
      {/* Header Telemetry Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Crosshair className="h-4 w-4 text-cyan-500 dark:text-cyan-400" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-300">
            Orbital Signal Radar
          </span>
        </div>
        <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--ink-secondary)]">
          {plotted.length} NODES TRACKED
        </span>
      </div>

      {/* Interactive SVG Observatory Radar */}
      <div className="relative mx-auto my-2 aspect-square w-full max-w-[380px]">
        <svg
          viewBox="0 0 400 400"
          role="img"
          aria-label="실시간 트렌드 시그널 궤도 레이더"
          className="h-full w-full select-none overflow-visible"
        >
          <defs>
            <radialGradient id="radar-core-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.22" />
              <stop offset="45%" stopColor="#22D3EE" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="sweep-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
            </linearGradient>
            <filter id="node-glow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Core Glow */}
          <circle cx={CENTER} cy={CENTER} r="172" fill="url(#radar-core-glow)" />

          {/* Concentric Exponential Rings */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r="166"
            fill="none"
            stroke="currentColor"
            className="text-slate-400/25 dark:text-cyan-400/20"
            strokeWidth="1"
          />
          <circle
            cx={CENTER}
            cy={CENTER}
            r="116"
            fill="none"
            stroke="currentColor"
            className="text-slate-400/25 dark:text-cyan-400/22"
            strokeDasharray="3 5"
            strokeWidth="1"
          />
          <circle
            cx={CENTER}
            cy={CENTER}
            r="66"
            fill="none"
            stroke="currentColor"
            className="text-amber-500/35 dark:text-amber-400/35"
            strokeWidth="1.2"
          />
          <circle
            cx={CENTER}
            cy={CENTER}
            r="14"
            fill="none"
            stroke="#22D3EE"
            strokeOpacity="0.5"
            strokeWidth="1"
          />

          {/* Axis Crosshairs */}
          <line
            x1="30"
            y1={CENTER}
            x2="370"
            y2={CENTER}
            stroke="currentColor"
            className="text-slate-400/15 dark:text-cyan-300/12"
            strokeWidth="1"
          />
          <line
            x1={CENTER}
            y1="30"
            x2={CENTER}
            y2="370"
            stroke="currentColor"
            className="text-slate-400/15 dark:text-cyan-300/12"
            strokeWidth="1"
          />

          {/* Ring Labels */}
          <text
            x={CENTER}
            y={CENTER - 54}
            textAnchor="middle"
            className="fill-amber-600/80 font-mono text-[8px] font-semibold tracking-widest dark:fill-amber-300/80"
          >
            CORE 90+
          </text>
          <text
            x={CENTER}
            y={CENTER - 104}
            textAnchor="middle"
            className="fill-cyan-700/75 font-mono text-[8px] tracking-widest dark:fill-cyan-300/70"
          >
            VELOCITY 80+
          </text>
          <text
            x={CENTER}
            y={CENTER - 154}
            textAnchor="middle"
            className="fill-slate-500/80 font-mono text-[8px] tracking-widest dark:fill-slate-400/70"
          >
            FRONTIER
          </text>

          {/* Rotating Translucent Radar Sweep Beam */}
          <g className="animate-radar-sweep">
            <path
              d="M 200 200 L 200 34 A 166 166 0 0 1 308 74 Z"
              fill="url(#sweep-grad)"
              opacity="0.7"
            />
            <line
              x1={CENTER}
              y1={CENTER}
              x2={CENTER}
              y2="34"
              stroke="#22D3EE"
              strokeOpacity="0.65"
              strokeWidth="1.25"
            />
          </g>

          {/* Channel Anchor Beacons on Perimeter */}
          {beaconCoords.map((b) => (
            <g key={b.platform}>
              <circle
                cx={b.x}
                cy={b.y}
                r="11"
                fill="var(--bg-void-deep)"
                stroke={b.color}
                strokeOpacity="0.55"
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

          {/* Cross-Channel Convergence Filaments */}
          {plotted.map((node) => {
            const isSelected = activeNode?.item.slug === node.item.slug;
            const isCross = node.item.crossSourceCount >= 2;
            if (!isCross && !isSelected) return null;

            return node.platforms.map((plat) => {
              const beacon = beaconCoords.find((b) => b.platform === plat);
              if (!beacon) return null;
              const ctrlX = (node.x + beacon.x) / 2 + (CENTER - node.x) * 0.14;
              const ctrlY = (node.y + beacon.y) / 2 + (CENTER - node.y) * 0.14;
              return (
                <path
                  key={`${node.item.slug}-${plat}`}
                  d={`M ${node.x} ${node.y} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${beacon.x} ${beacon.y}`}
                  fill="none"
                  stroke={isSelected ? "#FBBF24" : beacon.color}
                  strokeOpacity={isSelected ? 0.65 : 0.22}
                  strokeWidth={isSelected ? 1.5 : 0.9}
                  strokeDasharray={isSelected ? undefined : "3 4"}
                />
              );
            });
          })}

          {/* Plotted Trend Signal Nodes */}
          {plotted.map((node) => {
            const isSelected = activeNode?.item.slug === node.item.slug;
            const isCross = node.item.crossSourceCount >= 2;

            return (
              <g
                key={node.item.slug}
                onMouseEnter={() => setSelectedSlug(node.item.slug)}
                onClick={() => setSelectedSlug(node.item.slug)}
                role="button"
                tabIndex={0}
                aria-label={`${node.item.title} (신호 강도 ${node.item.importanceScore})`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedSlug(node.item.slug);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                {/* Cross-channel satellite orbital ring */}
                {isCross && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={node.nodeSize + 5.5}
                    fill="none"
                    stroke="#FBBF24"
                    strokeOpacity={isSelected ? 0.95 : 0.45}
                    strokeWidth="1.2"
                    strokeDasharray="2 3"
                  />
                )}

                {/* Active targeting reticle */}
                {isSelected && (
                  <motion.circle
                    cx={node.x}
                    cy={node.y}
                    r={node.nodeSize + 10}
                    fill="none"
                    stroke={node.color}
                    strokeWidth="1.4"
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 0.85 }}
                    transition={{ duration: 0.25 }}
                  />
                )}

                {/* Hit area + luminous node */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.nodeSize + 7}
                  fill="transparent"
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected ? node.nodeSize + 1.5 : node.nodeSize}
                  fill={node.color}
                  fillOpacity={isSelected ? 1 : 0.82}
                  filter="url(#node-glow)"
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={Math.max(2, node.nodeSize * 0.36)}
                  fill="#FFFFFF"
                  fillOpacity={isSelected ? 0.95 : 0.65}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Live Signal HUD */}
      {activeNode && (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeNode.item.slug}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
            className="rounded-2xl border border-cyan-500/25 bg-[var(--bg-subtle)] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <SignalBadge signal={activeNode.item.signalStrength} />
                <CrossChannelBadge count={activeNode.item.crossSourceCount} />
              </div>
              <span className="font-mono text-xs font-bold text-cyan-600 dark:text-cyan-300">
                IDX {activeNode.item.importanceScore}
              </span>
            </div>

            <Link
              href={`/trends/${activeNode.item.slug}`}
              className="mt-2.5 block text-sm font-bold leading-snug text-[var(--ink-primary)] transition-colors hover:text-cyan-600 dark:hover:text-cyan-300"
            >
              {activeNode.item.title}
            </Link>

            <p className="mt-1.5 line-clamp-2 break-keep text-xs leading-relaxed text-[var(--ink-secondary)]">
              {activeNode.item.oneLiner}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
              <div className="flex flex-wrap items-center gap-1">
                {activeNode.platforms.slice(0, 3).map((p) => (
                  <SourceBadge key={p} source={p} compact />
                ))}
                {activeNode.item.crossSourceCount >= 2 && (
                  <span className="inline-flex items-center gap-0.5 pl-1 font-mono text-[10px] text-amber-600 dark:text-amber-300">
                    <Layers className="h-3 w-3" />
                    수렴
                  </span>
                )}
              </div>

              <Link
                href={`/trends/${activeNode.item.slug}`}
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-cyan-600 hover:underline dark:text-cyan-300"
              >
                <Sparkles className="h-3 w-3" />
                <span>심층 분석</span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
