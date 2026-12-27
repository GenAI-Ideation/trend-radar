import type { Metadata } from "next";
import Link from "next/link";
import { LabLinks } from "@/components/lab-links";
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
  getEditionSlot,
  formatKoreanDate,
  formatKstDateTime,
} from "@/lib/constants";
import { discussionChannel } from "@/lib/communities.mjs";
import { getPublishedTrendBySlug } from "@/lib/queries";
import {
  CategoryBadge,
  CrossChannelBadge,
  SignalBadge,
  SourceBadge,
} from "@/components/badges";
import { MarkdownArticle } from "@/components/markdown-article";
import { AdSlot } from "@/components/monetize/ad-slot";
import { NativeShareButton } from "@/components/monetize/native-share-button";
import { ScrollProgressLaser } from "@/components/scroll-progress-laser";
import { SignalArtwork } from "@/components/signal-artwork";
import { SignalIntensityRing } from "@/components/signal-intensity-ring";
import { TrendCard } from "@/components/trend-card";

export const revalidate = 3600;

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
    alternates: {
      canonical: `/trends/${data.item.slug}`,
    },
    openGraph: {
      type: "article",
      title: data.item.title,
      description: data.item.oneLiner,
      url: `/trends/${data.item.slug}`,
    },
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
  const slotMeta = getEditionSlot(briefing.editionSlot);

  return (
    <div className="mx-auto max-w-3xl space-y-12">
      <ScrollProgressLaser />

      {/* Clean Back Navigation */}
      <nav aria-label="경로" className="flex items-center justify-between gap-3">
        <Link
          href={`/briefings/${briefing.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>
            {formatKoreanDate(briefing.editionDate)} {slotMeta.label}
          </span>
        </Link>
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-xs text-[var(--ink-muted)]">
            {formatKstDateTime(item.publishedAt)} KST
          </span>
          <NativeShareButton
            title={item.title}
            text={item.oneLiner}
            path={`/trends/${item.slug}`}
            screen="trend_detail"
          />
        </div>
      </nav>

      <LabLinks trend={item.slug} />

      {/* Focused High-Readability Deep-Dive Article */}
      <article className="obs-panel-strong relative overflow-hidden rounded-3xl">
        {/* Full-Bleed Generative SVG Hero Cover */}
        <SignalArtwork
          slug={item.slug}
          category={item.category}
          signalStrength={item.signalStrength}
          importanceScore={item.importanceScore}
          crossSourceCount={item.crossSourceCount}
          variant="hero"
          className="h-44 w-full sm:h-56"
        />

        <div className="p-7 pt-6 sm:p-11 sm:pt-8">
        <header className="flex flex-col gap-6 border-b border-[var(--border-hairline)] pb-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <SignalBadge signal={item.signalStrength} />
              <CategoryBadge category={item.category} />
              <CrossChannelBadge count={item.crossSourceCount} />
            </div>

            <h1 className="break-keep text-2xl font-bold leading-[1.3] tracking-tight text-[var(--ink-primary)] sm:text-[32px]">
              {item.title}
            </h1>

            {item.originalTitle && (
              <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                {item.originalTitle}
              </p>
            )}

            <p className="break-keep text-[15.5px] leading-relaxed text-[var(--ink-secondary)]">
              {item.oneLiner}
            </p>
          </div>

          <div className="flex shrink-0 flex-row items-center gap-4 sm:flex-col">
            <SignalIntensityRing score={item.importanceScore} />
            <a
              href={item.primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition-transform hover:scale-[1.02]"
            >
              <span>원문 보기</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        {/* Key Implication Callout */}
        <section
          aria-label="왜 주목해야 하나"
          className="mt-8 rounded-2xl border border-cyan-500/25 bg-cyan-500/7 p-5 sm:p-6"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-700 dark:text-cyan-300">
            <Lightbulb className="h-4 w-4 text-amber-500 dark:text-amber-400" />
            <span>왜 주목해야 하나</span>
          </div>
          <p className="mt-2.5 break-keep text-[15px] leading-[1.85] text-[var(--ink-primary)]">
            {item.whyItMatters}
          </p>
        </section>

        {/* Long-Form Markdown Prose */}
        <section aria-label="심층 분석" className="mt-10">
          <MarkdownArticle content={item.deepDive} />
        </section>

        {/* Community Pulse */}
        {item.communityPulse && (
          <section
            aria-label="커뮤니티 반응"
            className="mt-10 rounded-2xl border border-amber-500/25 bg-amber-500/6 p-5 sm:p-6"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
              <MessageCircle className="h-4 w-4" />
              <span>커뮤니티 반응</span>
            </div>
            <p className="mt-2.5 break-keep whitespace-pre-line text-[14.5px] leading-[1.85] text-[var(--ink-primary)]">
              {item.communityPulse}
            </p>
          </section>
        )}

        {/* Tags + Linked Sources */}
        <section
          aria-label="출처 및 토론"
          className="mt-10 space-y-5 border-t border-[var(--border-hairline)] pt-8"
        >
          {item.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--ink-muted)]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">
              출처 및 토론 ({item.sources.length})
            </h2>
            <a
              href={item.primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-300"
            >
              <span>대표 원문</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {item.sources.map((src, idx) => (
              <div
                key={`${src.platform}-${idx}`}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 transition-colors hover:border-cyan-400/45"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <SourceBadge source={src.platform} />
                      <span className="text-xs text-[var(--ink-secondary)]">
                        {discussionChannel(src.platform, src.discussionUrl ?? src.url)?.path}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 font-mono text-[11px] text-[var(--ink-muted)]">
                      {typeof src.points === "number" && (
                        <span className="inline-flex items-center gap-0.5">
                          <TrendingUp className="h-3 w-3 text-amber-500 dark:text-amber-400" />
                          {src.points}
                        </span>
                      )}
                      {typeof src.comments === "number" && (
                        <span className="inline-flex items-center gap-0.5">
                          <MessageSquare className="h-3 w-3 text-cyan-500 dark:text-cyan-400" />
                          {src.comments}
                        </span>
                      )}
                    </div>
                  </div>

                  {src.title && (
                    <p className="mt-2.5 line-clamp-2 text-xs font-semibold leading-snug text-[var(--ink-primary)]">
                      {src.title}
                    </p>
                  )}
                </div>

                <div className="mt-3.5 flex items-center gap-4 text-xs font-semibold">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-cyan-600 hover:underline dark:text-cyan-300"
                  >
                    <span>원문</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  {src.discussionUrl && src.discussionUrl !== src.url && (
                    <a
                      href={src.discussionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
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
        </div>
      </article>

      <AdSlot placement="trend" format="horizontal" />

      {/* Related Signals */}
      {relatedItems.length > 0 && (
        <section aria-label="관련 트렌드" className="space-y-4">
          <h2 className="text-lg font-bold tracking-tight text-[var(--ink-primary)]">
            함께 읽을 시그널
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
