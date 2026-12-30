import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-[var(--border-hairline)] bg-[var(--bg-glass)] py-10">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            <p className="font-display text-sm font-extrabold tracking-[0.16em] text-[var(--ink-primary)]">
              {SITE_NAME}
            </p>
          </div>
          <p className="text-[13.5px] leading-relaxed text-[var(--ink-muted)] sm:text-sm">
            AI · 기술 카드뉴스 허브 · GeekNews · Hacker News · Reddit · 아카라이브 · X · Threads 매시 정각 검증
          </p>
        </div>

        <div className="flex flex-col items-start gap-3 sm:items-end">
          <div className="flex flex-wrap items-center gap-5 text-sm font-medium text-[var(--ink-secondary)]">
            <Link href="/" className="transition-colors hover:text-sky-400">
              카드뉴스 허브
            </Link>
            <Link href="/lab" className="transition-colors hover:text-emerald-400">
              실험실
            </Link>
            <Link href="/archive" className="transition-colors hover:text-sky-400">
              아카이브
            </Link>
            <Link href="/#subscribe" className="transition-colors hover:text-sky-400">
              구독하기
            </Link>
            <a href="/rss.xml" className="font-mono transition-colors hover:text-sky-400">
              RSS
            </a>
            <a href="/api/trends" className="font-mono transition-colors hover:text-sky-400">
              API
            </a>
          </div>

          <nav
            aria-label="정책 및 지원"
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[var(--ink-muted)]"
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
