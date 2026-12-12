import Link from "next/link";
import { Radio } from "lucide-react";
import { SIGNAL_META, SOURCE_META } from "@/lib/constants";
import type { PublishedTrendItem } from "@/lib/queries";

export function SignalTicker({ items }: { items: PublishedTrendItem[] }) {
  if (items.length === 0) return null;

  const tickerItems = items.slice(0, 12);
  const doubled = [...tickerItems, ...tickerItems];

  return (
    <div
      aria-label="실시간 트렌드 시그널 티커"
      className="obs-panel relative overflow-hidden rounded-2xl"
    >
      <div className="flex items-center">
        <div className="z-10 flex shrink-0 items-center gap-2 border-r border-[var(--border-hairline)] bg-[var(--bg-glass-strong)] px-3.5 py-2.5 font-mono text-[11px] font-bold tracking-[0.14em] text-cyan-600 dark:text-cyan-300">
          <Radio className="h-3.5 w-3.5 animate-pulse text-rose-500 dark:text-rose-400" />
          <span>SIGNAL STREAM</span>
        </div>

        <div className="relative flex-1 overflow-hidden py-2">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[var(--bg-void)] to-transparent opacity-70" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[var(--bg-void)] to-transparent opacity-70" />

          <div className="animate-ticker items-center gap-6 px-4">
            {doubled.map((item, idx) => {
              const signal = SIGNAL_META[item.signalStrength] ?? SIGNAL_META.notable;
              const source = SOURCE_META[item.primarySource] ?? SOURCE_META.web;
              return (
                <Link
                  key={`${item.id}-${idx}`}
                  href={`/trends/${item.slug}`}
                  className="group inline-flex shrink-0 items-center gap-2.5 text-xs transition-opacity hover:opacity-100"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: signal.color,
                      boxShadow: `0 0 8px ${signal.color}`,
                    }}
                  />
                  <span className="font-mono text-[10.5px] font-bold text-amber-600 dark:text-amber-300">
                    {item.importanceScore}
                  </span>
                  <span className="max-w-[260px] truncate font-medium text-[var(--ink-primary)] transition-colors group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
                    {item.title}
                  </span>
                  <span className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--ink-muted)]">
                    {source.shortLabel}
                    {item.crossSourceCount >= 2 ? `·${item.crossSourceCount}X` : ""}
                  </span>
                  <span className="text-[var(--border-hairline)]">/</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
