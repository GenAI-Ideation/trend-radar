import Link from "next/link";
import { Orbit, Rss } from "lucide-react";
import { EDITION_SLOTS, SITE_NAME, formatKstShortTime } from "@/lib/constants";
import { getHomePageData } from "@/lib/queries";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const data = await getHomePageData();
  const latest = data.latestBriefing;
  const latestSlot = latest
    ? EDITION_SLOTS[latest.editionSlot]?.code ?? latest.editionSlot.toUpperCase()
    : null;

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border-hairline)] bg-[var(--bg-glass-strong)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="group flex items-center gap-3">
            <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/40 bg-gradient-to-br from-cyan-500/20 via-sky-500/10 to-amber-500/15 text-cyan-600 shadow-[0_0_24px_-6px_rgba(34,211,238,0.65)] transition-transform duration-300 group-hover:scale-105 dark:border-cyan-400/45 dark:text-cyan-300">
              <Orbit className="h-4.5 w-4.5 transition-transform duration-700 group-hover:rotate-90" />
            </span>
            <div className="flex flex-col">
              <span className="font-display text-sm font-bold tracking-[0.2em] text-[var(--ink-primary)]">
                {SITE_NAME}
              </span>
              <span className="hidden font-mono text-[10px] tracking-[0.16em] text-[var(--ink-muted)] sm:block">
                SINGULARITY OBSERVATORY
              </span>
            </div>
          </Link>

          <nav
            aria-label="주요 메뉴"
            className="flex items-center gap-1 text-sm font-medium"
          >
            <Link
              href="/"
              className="rounded-lg px-3 py-1.5 text-[var(--ink-primary)] transition-colors hover:bg-cyan-500/10 hover:text-cyan-600 dark:hover:text-cyan-300"
            >
              관측소
            </Link>
            <Link
              href="/archive"
              className="rounded-lg px-3 py-1.5 text-[var(--ink-secondary)] transition-colors hover:bg-cyan-500/10 hover:text-[var(--ink-primary)]"
            >
              아카이브
            </Link>
            <a
              href="/rss.xml"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-mono text-xs text-[var(--ink-secondary)] transition-colors hover:bg-cyan-500/10 hover:text-[var(--ink-primary)]"
            >
              <Rss className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
              <span>RSS</span>
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] md:flex dark:border-emerald-400/25 dark:bg-emerald-400/10">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            </span>
            {latest ? (
              <span className="text-emerald-800 dark:text-emerald-300">
                SYNC {formatKstShortTime(latest.publishedAt)} · {latestSlot}
                <span className="mx-1.5 opacity-40">/</span>
                <span className="text-[var(--ink-secondary)]">
                  GN · HN · X · TH
                </span>
              </span>
            ) : (
              <span className="text-emerald-800 dark:text-emerald-300">
                LIVE TELEMETRY · GN · HN · X · TH
              </span>
            )}
          </div>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
