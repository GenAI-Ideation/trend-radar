import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Flame,
  Layers,
  Newspaper,
} from "lucide-react";
import {
  EDITION_SLOTS,
  SOURCE_META,
  formatKoreanDate,
  formatKstDateTime,
} from "@/lib/constants";
import type { SourcePlatform } from "@/db/schema";
import { getHomePageData } from "@/lib/queries";
import {
  EditionSlotBadge,
  SourceBadge,
} from "@/components/badges";
import { EmptyEditionState } from "@/components/empty-edition-state";
import { TrendCard } from "@/components/trend-card";
import { TrendExplorer } from "@/components/trend-explorer";

export const revalidate = 300;

export default async function HomePage() {
  const data = await getHomePageData();

  if (!data.latestBriefing) {
    return <EmptyEditionState dbConfigured={data.dbConfigured} />;
  }

  const { latestBriefing, latestItems, radarItems, recentBriefings } = data;
  const crossChannelItems = latestItems
    .filter((item) => item.crossSourceCount >= 2)
    .slice(0, 4);

  return (
    <div className="space-y-14">
      {/* Hero Briefing Card */}
      <section aria-label="최신 브리핑">
        <div className="relative overflow-hidden rounded-3xl border border-[#E6E4DE] bg-white p-6 shadow-[0_14px_40px_-24px_rgba(17,19,24,0.18)] sm:p-9 dark:border-[#252A35] dark:bg-[#15181F]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <EditionSlotBadge slot={latestBriefing.editionSlot} />
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#525866] dark:text-[#9AA0AC]">
                <Calendar className="h-3.5 w-3.5" />
                {formatKoreanDate(latestBriefing.editionDate)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {latestBriefing.sourcesCovered.map((src) => {
                const known = src in SOURCE_META ? (src as SourcePlatform) : "web";
                return <SourceBadge key={src} source={known} compact />;
              })}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h1 className="break-keep text-2xl font-bold leading-tight tracking-tight text-[#111318] sm:text-4xl dark:text-[#F3F2EE]">
                {latestBriefing.title}
              </h1>

              <p className="break-keep text-base font-medium leading-relaxed text-[#374151] dark:text-[#C5CAD6]">
                {latestBriefing.subtitle}
              </p>

              <p className="break-keep whitespace-pre-line text-sm leading-7 text-[#525866] dark:text-[#ADB3BF]">
                {latestBriefing.executiveSummary}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={`/briefings/${latestBriefing.slug}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#111318] px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#262B36] dark:bg-[#F3F2EE] dark:text-[#111318] dark:hover:bg-white"
                >
                  <Newspaper className="h-4 w-4" />
                  <span>브리핑 전문 보기 ({latestBriefing.itemCount}건)</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <span className="font-mono text-xs text-[#787E8C] dark:text-[#8B92A1]">
                  발행: {formatKstDateTime(latestBriefing.publishedAt)} KST
                </span>
              </div>
            </div>

            {/* Key Takeaways Panel */}
            <div className="rounded-2xl border border-[#E6E4DE] bg-[#FAFAF8] p-5 lg:col-span-5 dark:border-[#252A35] dark:bg-[#0E1014]">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0D7A5F] dark:text-emerald-400">
                Key Takeaways
              </p>
              <h2 className="mt-1 text-sm font-bold text-[#111318] dark:text-[#F3F2EE]">
                이번 에디션 핵심 요약
              </h2>

              <ul className="mt-4 space-y-3">
                {latestBriefing.keyTakeaways.map((takeaway, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-[#374151] dark:text-[#C5CAD6]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D7A5F] dark:text-emerald-400" />
                    <span className="break-keep">{takeaway}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Cross-Channel Signal Spotlight */}
      {crossChannelItems.length > 0 && (
        <section aria-label="교차 채널 동시 화제" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
                <Flame className="h-3.5 w-3.5" />
                <span>Cross-Channel Spotlight</span>
              </div>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-[#111318] dark:text-[#F3F2EE]">
                2개 이상 채널 동시 화제
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 font-mono text-xs font-medium text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200">
              <Layers className="h-3.5 w-3.5" />
              다중 플랫폼 교차 검증 신호
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {crossChannelItems.map((item, idx) => (
              <TrendCard key={item.id} item={item} rank={idx + 1} />
            ))}
          </div>
        </section>
      )}

      {/* Interactive Trend Explorer */}
      <TrendExplorer initialItems={radarItems} />

      {/* Recent Editions Strip */}
      {recentBriefings.length > 0 && (
        <section aria-label="최근 발행 에디션" className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0D7A5F] dark:text-emerald-400">
                Recent Editions
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-[#111318] dark:text-[#F3F2EE]">
                최근 발행 브리핑
              </h2>
            </div>
            <Link
              href="/archive"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A5F] hover:underline dark:text-emerald-400"
            >
              <span>전체 아카이브</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {recentBriefings.map((edition) => {
              const slotMeta =
                EDITION_SLOTS[edition.editionSlot] ?? EDITION_SLOTS.special;
              return (
                <Link
                  key={edition.id}
                  href={`/briefings/${edition.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-[#E6E4DE] bg-white p-4 transition-all hover:border-[#0D7A5F] dark:border-[#252A35] dark:bg-[#15181F] dark:hover:border-emerald-500/70"
                >
                  <div>
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#787E8C] dark:text-[#8B92A1]">
                      <span>
                        {edition.editionDate} · {slotMeta.timeLabel}
                      </span>
                      <span>{edition.itemCount}건</span>
                    </div>
                    <h3 className="mt-2 break-keep text-sm font-bold leading-snug text-[#111318] transition-colors group-hover:text-[#0D7A5F] dark:text-[#F3F2EE] dark:group-hover:text-emerald-400">
                      {edition.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#525866] dark:text-[#9AA0AC]">
                      {edition.subtitle}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
