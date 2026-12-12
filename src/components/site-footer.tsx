import Link from "next/link";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-[var(--border-hairline)] bg-[var(--bg-glass)] py-10 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#22D3EE]" />
            <p className="font-display text-xs font-bold tracking-[0.2em] text-[var(--ink-primary)]">
              {`${SITE_NAME} // INTELLIGENCE EXPLOSION OBSERVATORY`}
            </p>
          </div>
          <p className="text-sm text-[var(--ink-secondary)]">{SITE_TAGLINE}</p>
          <p className="font-mono text-[11px] text-[var(--ink-muted)]">
            4X DAILY AUTONOMOUS CURATION (08:00 · 12:00 · 18:00 · 22:00 KST) · ZERO-REDEPLOY NEON SYNC
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-[var(--ink-secondary)]">
          <Link href="/" className="transition-colors hover:text-cyan-400">
            관측소
          </Link>
          <Link href="/archive" className="transition-colors hover:text-cyan-400">
            아카이브
          </Link>
          <a href="/rss.xml" className="transition-colors hover:text-amber-400">
            RSS
          </a>
          <a href="/api/trends" className="transition-colors hover:text-cyan-400">
            /api/trends
          </a>
          <a href="/api/health" className="transition-colors hover:text-emerald-400">
            /api/health
          </a>
        </div>
      </div>
    </footer>
  );
}
