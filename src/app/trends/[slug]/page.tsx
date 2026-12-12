import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Lightbulb,
  MessageCircle,
  MessageSquare,
  TrendingUp,
} from "lucide-react";
import {
  EDITION_SLOTS,
  formatKoreanDate,
  formatKstDateTime,
} from "@/lib/constants";
import { getPublishedTrendBySlug } from "@/lib/queries";
import {
  CategoryBadge,
  CrossChannelBadge,
  ImportanceMeter,
  SignalBadge,
  SourceBadge,
} from "@/components/badges";
import { MarkdownArticle } from "@/components/markdown-article";
import { TrendCard } from "@/components/trend-card";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublishedTrendBySlug(slug);
  if (!data) {
    return { title: "트렌드 분석을 찾을 수 없습니다" };
  }
  return {
    title: data.item.title,
    description: data.item.oneLiner,
  };
}

export default async function TrendDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPublishedTrendBySlug(slug);

  if (!data) {
    notFound();
  }

  const { item, briefing, relatedItems } = data;
  const slotMeta = EDITION_SLOTS[briefing.editionSlot] ?? EDITION_SLOTS.special;

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      {/* Breadcrumb */}
      <nav
        aria-label="경로"
        className="flex flex-wrap items-center gap-2 text-xs text-[#525866] dark:text-[#9AA0AC]"
      >
        <Link
          href={`/briefings/${briefing.slug}`}
          className="inline-flex items-center gap-1.5 font-semibold hover:text-[#0D7A5F] dark:hover:text-emerald-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>
            {formatKoreanDate(briefing.editionDate)} {slotMeta.label}
          </span>
        </Link>
        <span className="opacity-40">/</span>
        <span className="truncate font-mono text-[11px]">{briefing.slug}</span>
      </nav>

      {/* Main Article */}
      <article className="rounded-3xl border border-[#E6E4DE] bg-white p-6 sm:p-10 dark:border-[#252A35] dark:bg-[#15181F]">
        <header className="space-y-4 border-b border-[#F0EEE8] pb-6 dark:border-[#222733]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <SignalBadge signal={item.signalStrength} />
              <CategoryBadge category={item.category} />
              <CrossChannelBadge count={item.crossSourceCount} />
            </div>
            <ImportanceMeter score={item.importanceScore} />
          </div>

          <h1 className="break-keep text-2xl font-bold leading-tight tracking-tight text-[#111318] sm:text-3xl dark:text-[#F3F2EE]">
            {item.title}
          </h1>

          {item.originalTitle && (
            <p className="font-mono text-xs text-[#787E8C] dark:text-[#8B92A1]">
              원제: {item.originalTitle}
            </p>
          )}

          <p className="break-keep text-base leading-relaxed text-[#374151] dark:text-[#C5CAD6]">
            {item.oneLiner}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap gap-1.5">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-[#F3F1EC] px-2 py-0.5 font-mono text-[11px] text-[#525866] dark:bg-[#1C2029] dark:text-[#ADB3BF]"
                >
                  #{tag}
                </span>
              ))}
            </div>

            <span className="font-mono text-xs text-[#787E8C] dark:text-[#8B92A1]">
              발행 {formatKstDateTime(item.publishedAt)} KST
            </span>
          </div>
        </header>

        {/* Why It Matters Callout */}
        <section
          aria-label="왜 주목해야 하나"
          className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-900/70 dark:bg-emerald-950/35"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-300">
            <Lightbulb className="h-4 w-4" />
            <span>왜 주목해야 하나</span>
          </div>
          <p className="mt-2 break-keep text-sm leading-7 text-[#111318] dark:text-[#E5E7EB]">
            {item.whyItMatters}
          </p>
        </section>

        {/* Deep Dive Markdown */}
        <section aria-label="심층 분석" className="mt-8">
          <MarkdownArticle content={item.deepDive} />
        </section>

        {/* Community Pulse */}
        {item.communityPulse && (
          <section
            aria-label="커뮤니티 반응"
            className="mt-8 rounded-2xl border border-[#E6E4DE] bg-[#FAFAF8] p-5 dark:border-[#252A35] dark:bg-[#0E1014]"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#111318] dark:text-[#F3F2EE]">
              <MessageCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span>커뮤니티 반응 (Community Pulse)</span>
            </div>
            <p className="mt-2.5 break-keep whitespace-pre-line text-sm leading-7 text-[#374151] dark:text-[#C5CAD6]">
              {item.communityPulse}
            </p>
          </section>
        )}

        {/* Linked Sources & Discussions */}
        <section
          aria-label="출처 및 토론 링크"
          className="mt-8 border-t border-[#F0EEE8] pt-6 dark:border-[#222733]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#111318] dark:text-[#F3F2EE]">
              출처 및 커뮤니티 토론 ({item.sources.length})
            </h2>
            <a
              href={item.primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-[#111318] px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#F3F2EE] dark:text-[#111318]"
            >
              <span>대표 원문 열기</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {item.sources.map((src, idx) => (
              <div
                key={`${src.platform}-${idx}`}
                className="flex flex-col justify-between rounded-2xl border border-[#E6E4DE] bg-[#FAFAF8] p-4 dark:border-[#252A35] dark:bg-[#0E1014]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <SourceBadge source={src.platform} />
                    <div className="flex items-center gap-2 font-mono text-[11px] text-[#787E8C]">
                      {typeof src.points === "number" && (
                        <span className="inline-flex items-center gap-0.5">
                          <TrendingUp className="h-3 w-3" />
                          {src.points}
                        </span>
                      )}
                      {typeof src.comments === "number" && (
                        <span className="inline-flex items-center gap-0.5">
                          <MessageSquare className="h-3 w-3" />
                          {src.comments}
                        </span>
                      )}
                    </div>
                  </div>

                  {src.title && (
                    <p className="mt-2 text-xs font-semibold leading-snug text-[#111318] dark:text-[#F3F2EE]">
                      {src.title}
                    </p>
                  )}

                  {src.author && (
                    <p className="mt-1 font-mono text-[11px] text-[#787E8C]">
                      by {src.author}
                    </p>
                  )}

                  {src.excerpt && (
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#525866] dark:text-[#9AA0AC]">
                      {src.excerpt}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3 pt-2 text-xs font-semibold">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[#0D7A5F] hover:underline dark:text-emerald-400"
                  >
                    <span>원문 링크</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  {src.discussionUrl && src.discussionUrl !== src.url && (
                    <a
                      href={src.discussionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-[#525866] hover:text-[#111318] dark:text-[#ADB3BF] dark:hover:text-white"
                    >
                      <span>토론 스레드</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </article>

      {/* Related Items */}
      {relatedItems.length > 0 && (
        <section aria-label="관련 트렌드" className="space-y-4">
          <h2 className="text-lg font-bold tracking-tight text-[#111318] dark:text-[#F3F2EE]">
            함께 읽으면 좋은 트렌드
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {relatedItems.map((rel) => (
              <TrendCard key={rel.id} item={rel} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
