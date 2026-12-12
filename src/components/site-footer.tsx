import Link from "next/link";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-[#E6E4DE] bg-white/70 py-10 dark:border-[#252A35] dark:bg-[#15181F]/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1.5">
          <p className="font-mono text-xs font-bold tracking-[0.14em] text-[#111318] dark:text-[#F3F2EE]">
            {SITE_NAME}
          </p>
          <p className="text-sm text-[#525866] dark:text-[#9AA0AC]">
            {SITE_TAGLINE}
          </p>
          <p className="font-mono text-[11px] text-[#787E8C] dark:text-[#7E8594]">
            하루 4회 (08:00 · 12:00 · 18:00 · 22:00 KST) 로컬 에이전트 파이프라인으로 자동 발행
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#525866] dark:text-[#ADB3BF]">
          <Link href="/" className="hover:text-[#111318] dark:hover:text-white">
            오늘의 브리핑
          </Link>
          <Link
            href="/archive"
            className="hover:text-[#111318] dark:hover:text-white"
          >
            아카이브
          </Link>
          <a
            href="/rss.xml"
            className="hover:text-[#111318] dark:hover:text-white"
          >
            RSS 피드
          </a>
          <a
            href="/api/trends"
            className="font-mono hover:text-[#111318] dark:hover:text-white"
          >
            JSON API
          </a>
          <a
            href="/api/health"
            className="font-mono hover:text-[#111318] dark:hover:text-white"
          >
            Status
          </a>
        </div>
      </div>
    </footer>
  );
}
