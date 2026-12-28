import Link from "next/link";
import { ArrowRight, Calendar, Layers } from "lucide-react";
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
    <div className="space-y-12 sm:space-y-14">
      {/* Compact Live Signal Status Bar */}
      <div className="obs-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5 text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-sky-600 dark:text-sky-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            <span>LIVE</span>
          </span>
          <span className="font-mono text-[var(--ink-primary)]">
            {formatKoreanDate(latestBriefing.editionDate)} · {slotMeta.label}
          </span>
          {latestBriefing.publishedAt && (
            <span className="hidden font-mono text-[var(--ink-muted)] sm:inline">
              ({formatKstShortTime(latestBriefing.publishedAt)} KST)
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-mono text-[var(--ink-muted)]">
            <Layers className="h-3.5 w-3.5 text-sky-400" />
            <span>{cardDecks.length}개 카드뉴스 · 최근 {totalPublishedTrends}건</span>
          </span>
          <Link
            href={`/briefings/${latestBriefing.slug}`}
            className="inline-flex items-center gap-1 font-semibold text-sky-600 hover:underline dark:text-sky-300"
          >
            <span>브리핑 원문</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Hero Top-1 6-Slide Deck + Subscribe Strip + 4:5 Card News Grid & In-Feed AdSlot */}
      <CardNewsHubShell
        featuredDeck={featuredDeck}
        decks={cardDecks}
        telegramUrl={getPublicTelegramUrl()}
      />

      {/* Radar Lab Verification Links */}
      <LabLinks />

      {/* Latest Briefing Editorial Takeaways + Previous Editions Strip */}
      <section aria-label="최신 브리핑 요약 및 이전 에디션" className="space-y-6">
        <div className="obs-panel rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-semibold text-sky-600 dark:text-sky-300">
                LATEST BRIEFING · {formatKoreanDate(latestBriefing.editionDate)} · {slotMeta.label}
              </p>
              <h2 className="break-keep text-lg font-bold tracking-tight text-[var(--ink-primary)] sm:text-xl">
                {stripInlineBackticks(latestBriefing.title)}
              </h2>
            </div>
            <Link
              href={`/briefings/${latestBriefing.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-400/12 px-3.5 py-2 text-xs font-bold text-sky-700 transition-colors hover:bg-sky-400/20 dark:text-sky-200"
            >
              <span>전체 브리핑 ({latestBriefing.itemCount}건)</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <ul className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {latestBriefing.keyTakeaways.slice(0, 3).map((point, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 text-sm leading-relaxed text-[var(--ink-secondary)]"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-sky-400/40 bg-sky-400/15 font-mono text-[10px] font-bold text-sky-600 dark:text-sky-300">
                  {idx + 1}
                </span>
                <span className="break-keep">{stripInlineBackticks(point)}</span>
              </li>
            ))}
          </ul>
        </div>

        {previousEditions.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold tracking-tight text-[var(--ink-primary)] sm:text-xl">
                이전 브리핑 에디션
              </h2>
              <Link
                href="/archive"
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline dark:text-sky-300"
              >
                <span>전체 아카이브</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {previousEditions.slice(0, 3).map((edition) => {
                const edSlot = getEditionSlot(edition.editionSlot);
                return (
                  <Link
                    key={edition.id}
                    href={`/briefings/${edition.slug}`}
                    className="obs-panel group flex flex-col justify-between rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:border-sky-400/50"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                        <span className="inline-flex items-center gap-1.5 font-mono text-sky-600 dark:text-sky-300">
                          <Calendar className="h-3 w-3" />
                          {formatKoreanDate(edition.editionDate)} · {edSlot.shortLabel}
                        </span>
                        <span className="font-mono">{edition.itemCount}건</span>
                      </div>
                      <h3 className="line-clamp-2 break-keep text-sm font-bold leading-snug text-[var(--ink-primary)] transition-colors group-hover:text-sky-600 dark:group-hover:text-sky-300">
                        {stripInlineBackticks(edition.title)}
                      </h3>
                    </div>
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
