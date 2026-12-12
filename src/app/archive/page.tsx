import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BarChart3, Calendar, Layers, Newspaper } from "lucide-react";
import type { SourcePlatform, TrendCategory } from "@/db/schema";
import {
  CATEGORY_META,
  EDITION_SLOTS,
  SOURCE_META,
  formatKoreanDate,
} from "@/lib/constants";
import { getArchiveData, type PublishedBriefing } from "@/lib/queries";
import { EditionSlotBadge, SourceBadge } from "@/components/badges";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "아카이브 · 레이더 통계",
  description:
    "발행된 모든 AI · 기술 트렌드 브리핑 에디션과 채널·카테고리별 분포 통계.",
};

export default async function ArchivePage() {
  const data = await getArchiveData();

  const groupedByDate = data.briefings.reduce<
    Record<string, PublishedBriefing[]>
  >((acc, briefing) => {
    const list = acc[briefing.editionDate] ?? [];
    list.push(briefing);
    acc[briefing.editionDate] = list;
    return acc;
  }, {});

  const sortedDates = Object.keys(groupedByDate).sort((a, b) =>
    b.localeCompare(a)
  );

  const sourceEntries = Object.entries(data.stats.sourceBreakdown).sort(
    (a, b) => b[1] - a[1]
  );
  const categoryEntries = Object.entries(data.stats.categoryBreakdown).sort(
    (a, b) => b[1] - a[1]
  );

  return (
    <div className="space-y-12">
      <header className="space-y-2">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#0D7A5F] dark:text-emerald-400">
          Archive & Radar Telemetry
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#111318] sm:text-3xl dark:text-[#F3F2EE]">
          브리핑 아카이브 & 레이더 통계
        </h1>
        <p className="text-sm text-[#525866] dark:text-[#9AA0AC]">
          날짜별 발행 에디션 기록과 채널·분야별 큐레이션 분포를 한눈에 확인합니다.
        </p>
      </header>

      {/* Top KPI Cards */}
      <section
        aria-label="요약 통계"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        <div className="rounded-2xl border border-[#E6E4DE] bg-white p-5 dark:border-[#252A35] dark:bg-[#15181F]">
          <div className="flex items-center gap-2 text-xs font-medium text-[#525866] dark:text-[#9AA0AC]">
            <Newspaper className="h-4 w-4 text-[#0D7A5F] dark:text-emerald-400" />
            <span>누적 발행 브리핑</span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-[#111318] dark:text-[#F3F2EE]">
            {data.stats.totalBriefings}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E4DE] bg-white p-5 dark:border-[#252A35] dark:bg-[#15181F]">
          <div className="flex items-center gap-2 text-xs font-medium text-[#525866] dark:text-[#9AA0AC]">
            <BarChart3 className="h-4 w-4 text-[#0D7A5F] dark:text-emerald-400" />
            <span>누적 큐레이션 트렌드</span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-[#111318] dark:text-[#F3F2EE]">
            {data.stats.totalTrends}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E4DE] bg-white p-5 dark:border-[#252A35] dark:bg-[#15181F]">
          <div className="flex items-center gap-2 text-xs font-medium text-[#525866] dark:text-[#9AA0AC]">
            <Layers className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>2개+ 채널 교차 화제</span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-[#111318] dark:text-[#F3F2EE]">
            {data.stats.crossChannelTrends}
          </p>
        </div>
      </section>

      {/* Breakdown Bars */}
      {data.stats.totalTrends > 0 && (
        <section
          aria-label="채널 및 카테고리 분포"
          className="grid grid-cols-1 gap-6 md:grid-cols-2"
        >
          <div className="rounded-2xl border border-[#E6E4DE] bg-white p-5 dark:border-[#252A35] dark:bg-[#15181F]">
            <h2 className="text-sm font-bold text-[#111318] dark:text-[#F3F2EE]">
              대표 채널 분포
            </h2>
            <div className="mt-4 space-y-3">
              {sourceEntries.map(([src, cnt]) => {
                const platform =
                  src in SOURCE_META ? (src as SourcePlatform) : "web";
                const pct = Math.round((cnt / data.stats.totalTrends) * 100);
                return (
                  <div key={src} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <SourceBadge source={platform} />
                      <span className="font-mono text-[#525866] dark:text-[#9AA0AC]">
                        {cnt}건 ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F0EEE8] dark:bg-[#222733]">
                      <div
                        className="h-full rounded-full bg-[#0D7A5F] dark:bg-emerald-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E6E4DE] bg-white p-5 dark:border-[#252A35] dark:bg-[#15181F]">
            <h2 className="text-sm font-bold text-[#111318] dark:text-[#F3F2EE]">
              분야별 분포
            </h2>
            <div className="mt-4 space-y-3">
              {categoryEntries.map(([cat, cnt]) => {
                const label =
                  CATEGORY_META[cat as TrendCategory]?.label ?? cat;
                const pct = Math.round((cnt / data.stats.totalTrends) * 100);
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#111318] dark:text-[#F3F2EE]">
                        {label}
                      </span>
                      <span className="font-mono text-[#525866] dark:text-[#9AA0AC]">
                        {cnt}건 ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F0EEE8] dark:bg-[#222733]">
                      <div
                        className="h-full rounded-full bg-[#111318] dark:bg-[#F3F2EE]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Chronological Editions List */}
      <section aria-label="날짜별 에디션 목록" className="space-y-6">
        <h2 className="text-lg font-bold tracking-tight text-[#111318] dark:text-[#F3F2EE]">
          발행 이력
        </h2>

        {sortedDates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6D3CB] bg-white/70 p-12 text-center dark:border-[#2A303D] dark:bg-[#15181F]/60">
            <p className="text-sm font-semibold text-[#111318] dark:text-[#F3F2EE]">
              아직 발행된 브리핑이 없습니다.
            </p>
            <p className="mt-1 text-xs text-[#525866] dark:text-[#9AA0AC]">
              로컬 에이전트가 첫 에디션을 발행하면 이곳에 날짜별로 자동 정리됩니다.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {sortedDates.map((dateStr) => (
              <div key={dateStr} className="space-y-3">
                <div className="flex items-center gap-2 border-b border-[#E6E4DE] pb-2 dark:border-[#252A35]">
                  <Calendar className="h-4 w-4 text-[#0D7A5F] dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-[#111318] dark:text-[#F3F2EE]">
                    {formatKoreanDate(dateStr)}
                  </h3>
                  <span className="font-mono text-xs text-[#787E8C]">
                    ({groupedByDate[dateStr].length}개 에디션)
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {groupedByDate[dateStr].map((briefing) => {
                    const slotMeta =
                      EDITION_SLOTS[briefing.editionSlot] ??
                      EDITION_SLOTS.special;
                    return (
                      <Link
                        key={briefing.id}
                        href={`/briefings/${briefing.slug}`}
                        className="group flex flex-col justify-between rounded-2xl border border-[#E6E4DE] bg-white p-5 transition-all hover:border-[#0D7A5F] dark:border-[#252A35] dark:bg-[#15181F] dark:hover:border-emerald-500/70"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <EditionSlotBadge slot={briefing.editionSlot} />
                            <span className="font-mono text-xs text-[#787E8C]">
                              {briefing.itemCount}건
                            </span>
                          </div>
                          <h4 className="mt-3 break-keep text-base font-bold leading-snug text-[#111318] transition-colors group-hover:text-[#0D7A5F] dark:text-[#F3F2EE] dark:group-hover:text-emerald-400">
                            {briefing.title}
                          </h4>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#525866] dark:text-[#9AA0AC]">
                            {briefing.subtitle}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-[#F0EEE8] pt-3 text-xs dark:border-[#222733]">
                          <span className="font-mono text-[11px] text-[#787E8C]">
                            {slotMeta.timeLabel} KST
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0D7A5F] dark:text-emerald-400">
                            읽기 <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
