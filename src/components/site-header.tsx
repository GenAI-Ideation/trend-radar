import Link from "next/link";
import { FlaskConical, Layers, Rss } from "lucide-react";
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
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-1.5 px-3 whitespace-nowrap sm:gap-4 sm:px-6">
        <div className="flex items-center gap-1.5 sm:gap-6 lg:gap-8">
          <Link
            href="/"
            className="group flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:gap-2.5"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/12 text-sky-600 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 dark:bg-sky-400/12 dark:text-sky-300">
              <Layers className="h-4 w-4" />
            </span>
            <span className="font-display text-[13.5px] font-extrabold tracking-[0.14em] text-[var(--ink-primary)] max-[540px]:sr-only sm:text-[15px]">
              {SITE_NAME}
            </span>
          </Link>

          <nav
            aria-label="주요 메뉴"
            className="flex items-center gap-0 text-[13px] font-medium sm:gap-1 sm:text-[14.5px] md:text-[15px]"
          >
            <Link
              href="/"
              className="rounded-lg px-1.5 py-2 font-semibold text-[var(--ink-primary)] transition-colors duration-150 hover:bg-[var(--bg-subtle)] hover:text-sky-600 active:scale-[0.97] sm:px-3 dark:hover:text-sky-300"
            >
              카드뉴스<span className="max-md:sr-only"> 허브</span>
            </Link>
            <Link
              href={briefingHref}
              className="rounded-lg px-1.5 py-2 text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] active:scale-[0.97] sm:px-3"
            >
              브리핑
            </Link>
            <Link
              href="/lab"
              className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-2 text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] active:scale-[0.97] sm:px-3"
            >
              <FlaskConical className="hidden size-4 text-emerald-600 md:block dark:text-emerald-300" />
              실험실
            </Link>
            <Link
              href="/archive"
              className="rounded-lg px-1.5 py-2 text-[var(--ink-secondary)] transition-colors duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] active:scale-[0.97] sm:px-3"
            >
              아카이브
            </Link>
            <a
              href="/rss.xml"
              className="hidden items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13.5px] text-[var(--ink-muted)] transition-colors duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] sm:inline-flex"
            >
              <Rss className="h-4 w-4 text-sky-500/80 dark:text-sky-300/80" />
              <span className="font-mono max-md:sr-only">RSS</span>
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-1 sm:gap-3">
          {latestPublishedAt && (
            <div className="hidden items-center gap-2 text-[13px] text-[var(--ink-muted)] lg:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              <span className="font-mono text-[13px] tabular-nums">
                {formatKstShortTime(latestPublishedAt)} KST
              </span>
            </div>
          )}
          <Link
            href="/#subscribe"
            className="inline-flex h-9 items-center rounded-lg bg-[var(--ink-primary)] px-2.5 text-[13px] font-bold text-[var(--bg-void)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:opacity-88 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 sm:px-3.5 sm:text-[14px]"
          >
            구독
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
