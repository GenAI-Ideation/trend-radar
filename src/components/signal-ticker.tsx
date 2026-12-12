import Link from "next/link";
import { SIGNAL_META } from "@/lib/constants";
import type { PublishedTrendItem } from "@/lib/queries";

export function SignalTicker({ items }: { items: PublishedTrendItem[] }) {
  if (items.length === 0) return null;

  const tickerItems = items.slice(0, 8);
  const doubled = [...tickerItems, ...tickerItems];

  return (
    <div
      aria-label="실시간 주요 시그널 스트림"
      className="relative -mx-4 overflow-hidden border-y border-[var(--border-hairline)] bg-[var(--bg-glass)] py-2 backdrop-blur-md sm:mx-0 sm:rounded-full sm:border"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[var(--bg-void)] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[var(--bg-void)] to-transparent" />

      <div className="animate-ticker items-center gap-7 px-6">
        {doubled.map((item, idx) => {
          const signal = SIGNAL_META[item.signalStrength] ?? SIGNAL_META.notable;
          return (
            <Link
              key={`${item.id}-${idx}`}
              href={`/trends/${item.slug}`}
              className="group inline-flex shrink-0 items-center gap-2 text-xs"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: signal.color,
                  boxShadow: `0 0 8px ${signal.color}`,
                }}
              />
              <span className="font-mono text-[11px] font-bold text-amber-600 dark:text-amber-300">
                {item.importanceScore}
              </span>
              <span className="max-w-[240px] truncate font-medium text-[var(--ink-secondary)] transition-colors group-hover:text-[var(--ink-primary)]">
                {item.title}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
