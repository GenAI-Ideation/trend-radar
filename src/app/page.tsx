import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import { formatKoreanDate, formatKstShortTime, getEditionSlot } from "@/lib/constants";
import { getPublicTelegramUrl } from "@/lib/notifications";
import { getHomePageData } from "@/lib/queries";
import { CardNewsHubShell } from "@/components/card-news/card-news-hub-shell";
import { EmptyEditionState } from "@/components/empty-edition-state";
import { LabLinks } from "@/components/lab-links";
import { stripInlineBackticks } from "@/lib/card-news";

export const revalidate = 3600;

export default async function HomePage() {
  const data = await getHomePageData();

  if (!data.latestBriefing || !data.featuredDeck) {
    return <EmptyEditionState dbConfigured={data.dbConfigured} />;
  }

  const {
    latestBriefing,
    featuredDeck,
    cardDecks,
    recentBriefings,
    totalPublishedTrends,
  } = data;

  const slotMeta = getEditionSlot(latestBriefing.editionSlot);
  const previousEditions = recentBriefings.filter(
    (b) => b.slug !== latestBriefing.slug
  );

  return (
    <div className="space-y-14 sm:space-y-18">
      {/* Open Editorial Dateline Strip (Zero boxed pill-container nesting) */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-[var(--border-hairline)] pb-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-2 font-medium text-[var(--ink-primary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            <span className="tabular-nums">
              {formatKoreanDate(latestBriefing.editionDate)} · {slotMeta.label}
            </span>
          </span>
          {latestBriefing.publishedAt && (
            <span className="hidden font-mono text-[11px] text-[var(--ink-muted)] tabular-nums sm:inline">
              {formatKstShortTime(latestBriefing.publishedAt)} KST 발행
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 text-xs">
          <span className="font-mono text-[11.5px] text-[var(--ink-muted)] tabular-nums">
            카드뉴스 {cardDecks.length}개 · 누적 {totalPublishedTrends}건
          </span>
          <Link
            href={`/briefings/${latestBriefing.slug}`}
            className="inline-flex items-center gap-1 font-semibold text-sky-700 transition-colors duration-150 hover:text-sky-600 hover:underline dark:text-sky-300 dark:hover:text-sky-200"
          >
            <span>브리핑 원문</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Open Hero Deck + Editorial Subscribe Band + Asymmetric Magazine Mix Gallery */}
      <CardNewsHubShell
        featuredDeck={featuredDeck}
        decks={cardDecks}
        telegramUrl={getPublicTelegramUrl()}
      />

      {/* Radar Lab Verification Links */}
      <LabLinks />

      {/* Open Editorial Digest: Latest Briefing Takeaways + Previous Editions */}
      <section
        aria-label="최신 브리핑 요약 및 이전 에디션"
        className="space-y-12 border-t border-[var(--border-hairline)] pt-10 sm:pt-12"
      >
        <div className="space-y-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] font-medium text-sky-700 tabular-nums dark:text-sky-300">
                이번 에디션 핵심 요약 · {formatKoreanDate(latestBriefing.editionDate)} {slotMeta.shortLabel}
              </p>
              <h2 className="break-keep font-display text-xl font-extrabold leading-[1.2] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-2xl">
                {stripInlineBackticks(latestBriefing.title)}
              </h2>
            </div>
            <Link
              href={`/briefings/${latestBriefing.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 transition-colors duration-150 hover:text-sky-600 hover:underline dark:text-sky-300 dark:hover:text-sky-200"
            >
              <span>전체 브리핑 ({latestBriefing.itemCount}건)</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <ol className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[var(--border-hairline)]">
            {latestBriefing.keyTakeaways.slice(0, 3).map((point, idx) => (
              <li
                key={idx}
                className="flex flex-col gap-2.5 md:px-6 md:first:pl-0 md:last:pr-0"
              >
                <span className="font-editorial text-lg font-bold tracking-tight text-sky-700 tabular-nums dark:text-sky-300">
                  0{idx + 1}
                </span>
                <p className="break-keep text-[14px] font-normal leading-[1.72] text-[var(--ink-secondary)]">
                  {stripInlineBackticks(point)}
                </p>
              </li>
            ))}
          </ol>
        </div>

        {previousEditions.length > 0 && (
          <div className="space-y-5 border-t border-[var(--border-hairline)] pt-9">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-extrabold tracking-[-0.025em] text-[var(--ink-primary)] sm:text-xl">
                이전 브리핑 에디션
              </h2>
              <Link
                href="/archive"
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 transition-colors duration-150 hover:text-sky-600 hover:underline dark:text-sky-300"
              >
                <span>전체 아카이브</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 divide-y divide-[var(--border-hairline)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {previousEditions.slice(0, 3).map((edition) => {
                const edSlot = getEditionSlot(edition.editionSlot);
                return (
                  <Link
                    key={edition.id}
                    href={`/briefings/${edition.slug}`}
                    className="group flex flex-col justify-between gap-3 py-4 transition-colors duration-150 sm:px-5 sm:py-2 sm:first:pl-0 sm:last:pr-0"
                  >
                    <div className="flex items-center justify-between text-[11.5px] text-[var(--ink-muted)]">
                      <span className="inline-flex items-center gap-1.5 font-mono text-sky-700 tabular-nums dark:text-sky-300">
                        <Calendar className="h-3 w-3" />
                        {formatKoreanDate(edition.editionDate)} · {edSlot.shortLabel}
                      </span>
                      <span className="font-mono tabular-nums">{edition.itemCount}건</span>
                    </div>
                    <h3 className="line-clamp-2 break-keep text-[14.5px] font-bold leading-snug text-[var(--ink-primary)] transition-colors duration-150 group-hover:text-sky-600 dark:group-hover:text-sky-300">
                      {stripInlineBackticks(edition.title)}
                    </h3>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
