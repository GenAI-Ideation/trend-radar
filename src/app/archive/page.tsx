import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import { EDITION_SLOTS, formatKoreanDate } from "@/lib/constants";
import { getArchiveData, type PublishedBriefing } from "@/lib/queries";
import { ArchiveTelemetry } from "@/components/archive-telemetry";
import { EditionSlotBadge } from "@/components/badges";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "아카이브 · 시그널 타임라인",
  description:
    "발행된 모든 AI · 기술 트렌드 브리핑 타임라인과 채널·카테고리별 통계.",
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

  return (
    <div className="space-y-12">
      <header className="space-y-2">
        <h1 className="bg-gradient-to-br from-[var(--ink-primary)] to-cyan-600 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl dark:to-cyan-200">
          브리핑 타임라인 & 아카이브
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          누적 발행 에디션과 채널·분야별 시그널 분포를 한눈에 확인합니다.
        </p>
      </header>

      <ArchiveTelemetry stats={data.stats} />

      <section aria-label="날짜별 에디션 타임라인" className="space-y-6">
        <h2 className="text-xl font-bold tracking-tight text-[var(--ink-primary)]">
          발행 이력
        </h2>

        {sortedDates.length === 0 ? (
          <div className="obs-panel rounded-3xl border-dashed p-12 text-center">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              아직 기록된 브리핑이 없습니다.
            </p>
          </div>
        ) : (
          <div className="relative space-y-10 pl-6 sm:pl-8">
            <div
              aria-hidden="true"
              className="absolute top-2 bottom-2 left-2 w-px bg-gradient-to-b from-cyan-400 via-amber-400/70 to-emerald-400/20 sm:left-3"
            />

            {sortedDates.map((dateStr) => (
              <div key={dateStr} className="relative space-y-4">
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 -left-[22px] flex h-3.5 w-3.5 items-center justify-center rounded-full border border-cyan-400 bg-[var(--bg-void)] shadow-[0_0_12px_rgba(34,211,238,0.85)] sm:-left-[26px]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                </span>

                <div className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 text-cyan-500 dark:text-cyan-400" />
                  <h3 className="text-base font-bold text-[var(--ink-primary)]">
                    {formatKoreanDate(dateStr)}
                  </h3>
                  <span className="font-mono text-xs text-[var(--ink-muted)]">
                    {groupedByDate[dateStr].length}개 에디션
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {groupedByDate[dateStr].map((briefing) => {
                    const slotMeta =
                      EDITION_SLOTS[briefing.editionSlot] ??
                      EDITION_SLOTS.special;
                    return (
                      <Link
                        key={briefing.id}
                        href={`/briefings/${briefing.slug}`}
                        className="obs-panel group flex flex-col justify-between rounded-2xl p-6 transition-all hover:-translate-y-0.5 hover:border-cyan-400/55"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <EditionSlotBadge slot={briefing.editionSlot} />
                            <span className="font-mono text-xs text-[var(--ink-muted)]">
                              {briefing.itemCount}건
                            </span>
                          </div>
                          <h4 className="mt-3.5 break-keep text-base font-bold leading-snug text-[var(--ink-primary)] transition-colors group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
                            {briefing.title}
                          </h4>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                            {briefing.subtitle}
                          </p>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3 text-xs">
                          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                            {slotMeta.timeLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-cyan-600 dark:text-cyan-300">
                            브리핑 보기 <ArrowRight className="h-3.5 w-3.5" />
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
