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
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tracking-tight ${meta.badgeClass}`}
    >
      {compact ? meta.shortLabel : meta.label}
    </span>
  );
}

export function SignalBadge({ signal }: { signal: SignalStrength }) {
  const meta = SIGNAL_META[signal] ?? SIGNAL_META.notable;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
}

export function CategoryBadge({ category }: { category: TrendCategory }) {
  const meta = CATEGORY_META[category];
  return (
    <span className="inline-flex items-center rounded-md border border-[#E6E4DE] bg-[#F3F1EC] px-2 py-0.5 text-[11px] font-medium text-[#374151] dark:border-[#2A303D] dark:bg-[#1C2029] dark:text-[#C5CAD6]">
      {meta?.label ?? category}
    </span>
  );
}

export function EditionSlotBadge({ slot }: { slot: EditionSlot }) {
  const meta = EDITION_SLOTS[slot] ?? EDITION_SLOTS.special;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
      <span>{meta.timeLabel}</span>
      <span className="opacity-50">·</span>
      <span className="font-sans">{meta.label}</span>
    </span>
  );
}

export function CrossChannelBadge({ count }: { count: number }) {
  if (count < 2) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 dark:border-amber-700/80 dark:bg-amber-950/60 dark:text-amber-200">
      <span className="font-mono">{count}x</span>
      <span>교차 화제</span>
    </span>
  );
}

export function ImportanceMeter({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const barColor =
    clamped >= 88
      ? "bg-rose-600 dark:bg-rose-400"
      : clamped >= 75
        ? "bg-amber-500 dark:bg-amber-400"
        : "bg-emerald-600 dark:bg-emerald-400";

  return (
    <div
      className="inline-flex items-center gap-2"
      title={`중요도 점수 ${clamped}/100`}
    >
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#E6E4DE] dark:bg-[#252A35]">
        <div
          className={`h-full rounded-full ${barColor}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span className="font-mono text-xs font-semibold tabular-nums text-[#111318] dark:text-[#F3F2EE]">
        {clamped}
      </span>
    </div>
  );
}
