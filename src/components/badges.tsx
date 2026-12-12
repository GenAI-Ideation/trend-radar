import type {
  EditionSlot,
  SignalStrength,
  SourcePlatform,
  TrendCategory,
} from "@/db/schema";
import {
  CATEGORY_META,
  EDITION_SLOTS,
  SIGNAL_META,
  SOURCE_META,
} from "@/lib/constants";

export function SourceBadge({
  source,
  compact = false,
}: {
  source: SourcePlatform;
  compact?: boolean;
}) {
  const meta = SOURCE_META[source] ?? SOURCE_META.web;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-semibold tracking-tight ${meta.badgeClass}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}

export function SignalBadge({ signal }: { signal: SignalStrength }) {
  const meta = SIGNAL_META[signal] ?? SIGNAL_META.notable;
  const isBreaking = signal === "breaking";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold tracking-wide ${meta.badgeClass}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {isBreaking && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-80" />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      </span>
      <span>{meta.label}</span>
    </span>
  );
}

export function CategoryBadge({ category }: { category: TrendCategory }) {
  const meta = CATEGORY_META[category];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-300/60 bg-slate-900/5 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700/70 dark:bg-slate-800/70 dark:text-slate-200">
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta?.color ?? "#22D3EE" }}
      />
      {meta?.label ?? category}
    </span>
  );
}

export function EditionSlotBadge({ slot }: { slot: EditionSlot }) {
  const meta = EDITION_SLOTS[slot] ?? EDITION_SLOTS.special;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-cyan-700 dark:border-cyan-400/35 dark:bg-cyan-400/10 dark:text-cyan-300">
      <span>{meta.timeLabel}</span>
      <span className="opacity-45">·</span>
      <span className="font-sans">{meta.label}</span>
    </span>
  );
}

export function CrossChannelBadge({ count }: { count: number }) {
  if (count < 2) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/12 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-amber-700 shadow-[0_0_16px_-4px_rgba(251,191,36,0.45)] dark:border-amber-400/45 dark:bg-amber-400/15 dark:text-amber-300">
      <span>{count}x</span>
      <span className="font-sans">교차 수렴</span>
    </span>
  );
}

export function ImportanceMeter({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const gradient =
    clamped >= 90
      ? "from-amber-400 via-rose-500 to-rose-400"
      : clamped >= 80
        ? "from-cyan-400 to-amber-400"
        : "from-emerald-400 to-cyan-400";

  return (
    <div
      className="inline-flex items-center gap-2"
      title={`신호 강도 지수 ${clamped}/100`}
    >
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${gradient}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span className="font-mono text-xs font-bold tabular-nums text-[var(--ink-primary)]">
        {clamped}
      </span>
    </div>
  );
}
