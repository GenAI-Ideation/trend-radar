import Link from "next/link";
import { Radio, Rss } from "lucide-react";
import { EDITION_SLOTS, SITE_NAME, formatKstShortTime } from "@/lib/constants";
import { getHomePageData } from "@/lib/queries";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const data = await getHomePageData();
  const latest = data.latestBriefing;
  const latestSlot = latest
    ? EDITION_SLOTS[latest.editionSlot]?.timeLabel ?? latest.editionSlot
    : null;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E4DE] bg-[#FAFAF8]/90 backdrop-blur-md dark:border-[#252A35] dark:bg-[#0E1014]/90">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="group flex items-center gap-2.5 text-[#111318] dark:text-[#F3F2EE]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#111318] text-[#FAFAF8] transition-transform group-hover:scale-105 dark:bg-[#F3F2EE] dark:text-[#111318]">
              <Radio className="h-4 w-4" />
            </span>
            <div className="flex flex-col">
              <span className="font-mono text-sm font-bold tracking-[0.14em]">
                {SITE_NAME}
              </span>
              <span className="hidden text-[11px] text-[#525866] sm:block dark:text-[#9AA0AC]">
                AI · Tech Editorial Radar
              </span>
            </div>
          </Link>

          <nav
            aria-label="주요 메뉴"
            className="flex items-center gap-1 text-sm font-medium"
          >
            <Link
              href="/"
              className="rounded-md px-3 py-1.5 text-[#111318] transition-colors hover:bg-[#F3F1EC] dark:text-[#F3F2EE] dark:hover:bg-[#1C2029]"
            >
              오늘의 브리핑
            </Link>
            <Link
              href="/archive"
              className="rounded-md px-3 py-1.5 text-[#525866] transition-colors hover:bg-[#F3F1EC] hover:text-[#111318] dark:text-[#ADB3BF] dark:hover:bg-[#1C2029] dark:hover:text-[#F3F2EE]"
            >
              아카이브
            </Link>
            <a
              href="/rss.xml"
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[#525866] transition-colors hover:bg-[#F3F1EC] hover:text-[#111318] dark:text-[#ADB3BF] dark:hover:bg-[#1C2029] dark:hover:text-[#F3F2EE]"
            >
              <Rss className="h-3.5 w-3.5" />
              <span>RSS</span>
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-[#E6E4DE] bg-white px-3 py-1 text-xs md:flex dark:border-[#252A35] dark:bg-[#15181F]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
            </span>
            {latest ? (
              <span className="font-mono text-[11px] text-[#525866] dark:text-[#ADB3BF]">
                최근 발행 {formatKstShortTime(latest.publishedAt)} ({latestSlot})
                <span className="mx-1.5 opacity-40">|</span>
                GeekNews · HN · X · Threads
              </span>
            ) : (
              <span className="font-mono text-[11px] text-[#525866] dark:text-[#ADB3BF]">
                GeekNews · HN · X · Threads
              </span>
            )}
          </div>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
