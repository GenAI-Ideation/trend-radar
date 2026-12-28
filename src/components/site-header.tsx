import Link from "next/link";
import { Bell, FlaskConical, Layers, Rss } from "lucide-react";
import { SITE_NAME, formatKstShortTime } from "@/lib/constants";
import { getLatestHeaderMeta } from "@/lib/queries";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const { slug: latestBriefingSlug, publishedAt: latestPublishedAt } =
    await getLatestHeaderMeta();
  const briefingHref = latestBriefingSlug
    ? `/briefings/${latestBriefingSlug}`
    : "/archive";

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border-hairline)] bg-[var(--bg-glass-strong)] backdrop-blur-xl">
      <div className="mx-auto flex h-15 max-w-6xl items-center justify-between gap-1 px-2 whitespace-nowrap min-[400px]:gap-2 min-[400px]:px-4 sm:gap-4 sm:px-6">
        <div className="flex items-center gap-1 min-[400px]:gap-3 lg:gap-7">
          <Link href="/" className="group flex items-center gap-1.5 sm:gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-400/12 text-sky-600 transition-transform duration-300 group-hover:scale-105 dark:border-sky-300/35 dark:text-sky-300">
              <Layers className="h-4 w-4" />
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
              className="rounded-lg px-2.5 py-1.5 font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-sky-600 dark:hover:text-sky-300"
            >
              카드뉴스<span className="max-md:sr-only"> 허브</span>
            </Link>
            <Link
              href={briefingHref}
              className="rounded-lg px-2.5 py-1.5 text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            >
              브리핑
            </Link>
            <Link
              href="/lab"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            >
              <FlaskConical className="hidden size-4 text-emerald-600 md:block dark:text-emerald-300" />
              실험실
            </Link>
            <Link
              href="/archive"
              className="rounded-lg px-2.5 py-1.5 text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            >
              아카이브
            </Link>
            <a
              href="/rss.xml"
              className="hidden items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:inline-flex"
            >
              <Rss className="h-3.5 w-3.5 text-sky-500/80 dark:text-sky-300/80" />
              <span className="font-mono max-md:sr-only">RSS</span>
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-1 min-[400px]:gap-2.5">
          {latestPublishedAt && (
            <div className="hidden items-center gap-2 rounded-full border border-sky-400/25 bg-sky-400/10 px-3 py-1 text-xs lg:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              <span className="font-mono text-[11px] text-sky-700 dark:text-sky-200">
                {formatKstShortTime(latestPublishedAt)} 업데이트
              </span>
            </div>
          )}
          <Link
            href="/#subscribe"
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-400/12 px-2 py-1.5 text-xs font-semibold text-sky-700 transition-colors hover:border-sky-300 hover:bg-sky-400/20 min-[400px]:px-3 dark:text-sky-200"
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
