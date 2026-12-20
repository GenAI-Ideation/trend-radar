import Link from "next/link";
import { Bell, FlaskConical, Orbit, Rss } from "lucide-react";
import { SITE_NAME, formatKstShortTime } from "@/lib/constants";
import { getLatestPublishedAt } from "@/lib/queries";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const latestPublishedAt = await getLatestPublishedAt();

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border-hairline)] bg-[var(--bg-glass-strong)] backdrop-blur-xl">
      <div className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-1 px-2 whitespace-nowrap min-[400px]:gap-2 min-[400px]:px-4 sm:gap-4 sm:px-6">
        <div className="flex items-center gap-1 min-[400px]:gap-3 lg:gap-7">
          <Link href="/" className="group flex items-center gap-1.5 sm:gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-500/35 bg-cyan-500/10 text-cyan-600 shadow-[0_0_20px_-6px_rgba(34,211,238,0.6)] transition-transform duration-300 group-hover:scale-105 dark:border-cyan-400/40 dark:text-cyan-300">
              <Orbit className="h-4 w-4 transition-transform duration-700 group-hover:rotate-90" />
            </span>
            <span className="font-display text-xs font-bold tracking-widest text-[var(--ink-primary)] max-[512px]:sr-only sm:text-sm sm:tracking-[0.18em]">
              {SITE_NAME}
            </span>
          </Link>

          <nav
            aria-label="주요 메뉴"
            className="flex items-center text-xs font-medium min-[400px]:gap-1 max-md:[&>a]:px-1.5 md:text-sm"
          >
            <Link
              href="/"
              className="rounded-lg px-3 py-1.5 text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-cyan-600 dark:hover:text-cyan-300"
            >
              <span className="max-md:sr-only">오늘의 </span>브리핑
            </Link>
            <Link
              href="/lab"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <FlaskConical className="hidden size-4 text-emerald-700 md:block dark:text-emerald-300" />
              실험실
            </Link>
            <Link
              href="/archive"
              className="rounded-lg px-3 py-1.5 text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            >
              아카이브
            </Link>
            <a
              href="/rss.xml"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            >
              <Rss className="h-3.5 w-3.5 text-amber-500/80 dark:text-amber-400/80" />
              <span className="font-mono max-md:sr-only">RSS</span>
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-1 min-[400px]:gap-2.5">
          {latestPublishedAt && (
            <div className="hidden items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/8 px-3 py-1 text-xs lg:flex">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              </span>
              <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                {formatKstShortTime(latestPublishedAt)} 업데이트
              </span>
            </div>
          )}
          <Link
            href="/#subscribe"
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-2 py-1.5 text-xs font-semibold min-[400px]:px-3 text-cyan-700 transition-colors hover:border-cyan-400 hover:bg-cyan-500/15 dark:text-cyan-300"
          >
            <Bell className="hidden h-3.5 w-3.5 min-[400px]:block" />
            <span>구독</span>
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
