import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-[var(--border-hairline)] bg-[var(--bg-glass)] py-9 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22D3EE]" />
            <p className="font-display text-xs font-bold tracking-[0.18em] text-[var(--ink-primary)]">
              {SITE_NAME}
            </p>
          </div>
          <p className="text-xs text-[var(--ink-muted)]">
            GeekNews · Hacker News · Reddit · 아카라이브 · X · Threads · 매시 정각 조사
          </p>
        </div>

        <div className="flex flex-col items-start gap-2.5 sm:items-end">
          <div className="flex flex-wrap items-center gap-5 text-xs text-[var(--ink-secondary)]">
            <Link href="/" className="transition-colors hover:text-cyan-400">
              오늘의 브리핑
            </Link>
            <Link href="/lab" className="transition-colors hover:text-emerald-400">
              실험실
            </Link>
            <Link href="/archive" className="transition-colors hover:text-cyan-400">
              아카이브
            </Link>
            <Link href="/#subscribe" className="transition-colors hover:text-cyan-400">
              구독하기
            </Link>
            <a href="/rss.xml" className="font-mono transition-colors hover:text-amber-400">
              RSS
            </a>
            <a href="/api/trends" className="font-mono transition-colors hover:text-cyan-400">
              API
            </a>
          </div>

          <nav
            aria-label="정책 및 지원"
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[var(--ink-muted)]"
          >
            <Link href="/privacy" className="transition-colors hover:text-[var(--ink-primary)]">
              개인정보처리방침
            </Link>
            <Link href="/terms" className="transition-colors hover:text-[var(--ink-primary)]">
              이용약관
            </Link>
            <Link href="/support" className="transition-colors hover:text-[var(--ink-primary)]">
              고객지원
            </Link>
            <Link href="/account-delete" className="transition-colors hover:text-[var(--ink-primary)]">
              구독 해지 · 데이터 삭제
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
