import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ListOrdered,
  Sparkles,
} from "lucide-react";
import type { SourcePlatform } from "@/db/schema";
import {
  EDITION_SLOTS,
  SOURCE_META,
  formatKoreanDate,
  formatKstDateTime,
} from "@/lib/constants";
import { getPublishedBriefingBySlug } from "@/lib/queries";
import {
  CategoryBadge,
  CrossChannelBadge,
  EditionSlotBadge,
  ImportanceMeter,
  SignalBadge,
  SourceBadge,
} from "@/components/badges";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublishedBriefingBySlug(slug);
  if (!data) {
    return { title: "브리핑을 찾을 수 없습니다" };
  }
  return {
    title: data.briefing.title,
    description: data.briefing.subtitle,
  };
}

export default async function BriefingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPublishedBriefingBySlug(slug);

  if (!data) {
    notFound();
  }

  const { briefing, items, previousBriefing, nextBriefing } = data;

  const sourceCounts = items.reduce<Record<string, number>>((acc, item) => {
    acc[item.primarySource] = (acc[item.primarySource] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-10">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#525866] transition-colors hover:text-[#111318] dark:text-[#9AA0AC] dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          오늘의 브리핑으로 돌아가기
        </Link>
      </div>

      {/* Editorial Masthead */}
      <header className="rounded-3xl border border-[#E6E4DE] bg-white p-6 sm:p-9 dark:border-[#252A35] dark:bg-[#15181F]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <EditionSlotBadge slot={briefing.editionSlot} />
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#525866] dark:text-[#9AA0AC]">
              <Calendar className="h-3.5 w-3.5" />
              {formatKoreanDate(briefing.editionDate)}
            </span>
          </div>
          <span className="font-mono text-xs text-[#787E8C] dark:text-[#8B92A1]">
            발행 {formatKstDateTime(briefing.publishedAt)} KST
          </span>
        </div>

        <h1 className="mt-5 break-keep text-2xl font-bold leading-tight tracking-tight text-[#111318] sm:text-4xl dark:text-[#F3F2EE]">
          {briefing.title}
        </h1>
        <p className="mt-3 break-keep text-base font-medium leading-relaxed text-[#374151] dark:text-[#C5CAD6]">
          {briefing.subtitle}
        </p>

        <div className="mt-6 rounded-2xl border border-[#E6E4DE] bg-[#FAFAF8] p-5 dark:border-[#252A35] dark:bg-[#0E1014]">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0D7A5F] dark:text-emerald-400">
            Executive Summary
          </p>
          <p className="mt-2 break-keep whitespace-pre-line text-sm leading-7 text-[#374151] dark:text-[#C5CAD6]">
            {briefing.executiveSummary}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <h2 className="text-sm font-bold text-[#111318] dark:text-[#F3F2EE]">
              핵심 포인트
            </h2>
            <ul className="space-y-2.5">
              {briefing.keyTakeaways.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-[#374151] dark:text-[#C5CAD6]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D7A5F] dark:text-emerald-400" />
                  <span className="break-keep">{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E6E4DE] bg-[#FAFAF8] p-4 lg:col-span-4 dark:border-[#252A35] dark:bg-[#0E1014]">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#525866] dark:text-[#9AA0AC]">
              Source Coverage
            </h2>
            <div className="mt-3 space-y-2">
              {Object.entries(sourceCounts).map(([src, cnt]) => {
                const platform =
                  src in SOURCE_META ? (src as SourcePlatform) : "web";
                return (
                  <div
                    key={src}
                    className="flex items-center justify-between text-xs"
                  >
                    <SourceBadge source={platform} />
                    <span className="font-mono font-semibold text-[#111318] dark:text-[#F3F2EE]">
                      {cnt}건
                    </span>
                  </div>
                );
              })}
              <div className="border-t border-[#E6E4DE] pt-2 text-xs text-[#525866] dark:border-[#252A35] dark:text-[#9AA0AC]">
                총 <strong className="font-mono">{items.length}</strong>개 큐레이션 항목
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content + Quick Jump TOC */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-[#E6E4DE] bg-white p-5 dark:border-[#252A35] dark:bg-[#15181F]">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#525866] dark:text-[#9AA0AC]">
              <ListOrdered className="h-4 w-4 text-[#0D7A5F] dark:text-emerald-400" />
              <span>빠른 목차 ({items.length})</span>
            </div>
            <ol className="mt-4 space-y-2.5">
              {items.map((item, idx) => (
                <li key={item.id}>
                  <a
                    href={`#item-${item.slug}`}
                    className="group flex items-start gap-2.5 text-xs leading-snug text-[#525866] transition-colors hover:text-[#0D7A5F] dark:text-[#ADB3BF] dark:hover:text-emerald-400"
                  >
                    <span className="mt-0.5 font-mono text-[11px] font-semibold text-[#787E8C]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="break-keep font-medium">{item.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </aside>

        <section
          aria-label="브리핑 수록 트렌드 목록"
          className="space-y-5 lg:col-span-8"
        >
          {items.map((item, idx) => (
            <article
              key={item.id}
              id={`item-${item.slug}`}
              className="scroll-mt-24 rounded-2xl border border-[#E6E4DE] bg-white p-6 dark:border-[#252A35] dark:bg-[#15181F]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-[#0D7A5F] dark:text-emerald-400">
                    #{String(idx + 1).padStart(2, "0")}
                  </span>
                  <SignalBadge signal={item.signalStrength} />
                  <CategoryBadge category={item.category} />
                  <CrossChannelBadge count={item.crossSourceCount} />
                </div>
                <ImportanceMeter score={item.importanceScore} />
              </div>

              <h2 className="mt-3 break-keep text-xl font-bold leading-snug tracking-tight text-[#111318] dark:text-[#F3F2EE]">
                <Link
                  href={`/trends/${item.slug}`}
                  className="hover:text-[#0D7A5F] dark:hover:text-emerald-400"
                >
                  {item.title}
                </Link>
              </h2>

              {item.originalTitle && (
                <p className="mt-1 font-mono text-xs text-[#787E8C] dark:text-[#8B92A1]">
                  {item.originalTitle}
                </p>
              )}

              <p className="mt-3 break-keep text-sm leading-relaxed text-[#374151] dark:text-[#C5CAD6]">
                {item.oneLiner}
              </p>

              <div className="mt-4 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <p className="font-mono text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                  왜 주목해야 하나
                </p>
                <p className="mt-1 break-keep text-sm leading-relaxed text-[#1F2937] dark:text-[#D5DAE4]">
                  {item.whyItMatters}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EEE8] pt-4 dark:border-[#222733]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {item.sources.map((src, sIdx) => (
                    <SourceBadge
                      key={`${src.platform}-${sIdx}`}
                      source={src.platform}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-4 text-xs font-semibold">
                  <Link
                    href={`/trends/${item.slug}`}
                    className="inline-flex items-center gap-1 text-[#0D7A5F] hover:underline dark:text-emerald-400"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>심층 분석 읽기</span>
                  </Link>
                  <a
                    href={item.primaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[#525866] hover:text-[#111318] dark:text-[#9AA0AC] dark:hover:text-white"
                  >
                    <span>원문</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>

      {/* Previous / Next Edition Navigation */}
      <nav
        aria-label="이전 및 다음 에디션 이동"
        className="grid grid-cols-1 gap-4 border-t border-[#E6E4DE] pt-8 sm:grid-cols-2 dark:border-[#252A35]"
      >
        {previousBriefing ? (
          <Link
            href={`/briefings/${previousBriefing.slug}`}
            className="group rounded-2xl border border-[#E6E4DE] bg-white p-5 transition-colors hover:border-[#0D7A5F] dark:border-[#252A35] dark:bg-[#15181F] dark:hover:border-emerald-500/70"
          >
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#787E8C]">
              <ArrowLeft className="h-3.5 w-3.5" />
              이전 에디션 ({previousBriefing.editionDate} ·{" "}
              {EDITION_SLOTS[previousBriefing.editionSlot]?.shortLabel})
            </span>
            <p className="mt-1.5 break-keep text-sm font-bold text-[#111318] group-hover:text-[#0D7A5F] dark:text-[#F3F2EE] dark:group-hover:text-emerald-400">
              {previousBriefing.title}
            </p>
          </Link>
        ) : (
          <div />
        )}

        {nextBriefing ? (
          <Link
            href={`/briefings/${nextBriefing.slug}`}
            className="group rounded-2xl border border-[#E6E4DE] bg-white p-5 text-right transition-colors hover:border-[#0D7A5F] dark:border-[#252A35] dark:bg-[#15181F] dark:hover:border-emerald-500/70"
          >
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#787E8C]">
              다음 에디션 ({nextBriefing.editionDate} ·{" "}
              {EDITION_SLOTS[nextBriefing.editionSlot]?.shortLabel})
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
            <p className="mt-1.5 break-keep text-sm font-bold text-[#111318] group-hover:text-[#0D7A5F] dark:text-[#F3F2EE] dark:group-hover:text-emerald-400">
              {nextBriefing.title}
            </p>
          </Link>
        ) : (
          <div />
        )}
      </nav>
    </div>
  );
}
