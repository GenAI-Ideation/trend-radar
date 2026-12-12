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
  SignalBadge,
  SourceBadge,
} from "@/components/badges";
import { MarkdownArticle } from "@/components/markdown-article";
import { ScrollProgressLaser } from "@/components/scroll-progress-laser";
import { SignalIntensityRing } from "@/components/signal-intensity-ring";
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
      <ScrollProgressLaser />

      {/* Breadcrumb Coordinate */}
      <nav
        aria-label="경로"
        className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--ink-secondary)]"
      >
        <Link
          href={`/briefings/${briefing.slug}`}
          className="inline-flex items-center gap-1.5 font-sans font-semibold text-cyan-600 hover:underline dark:text-cyan-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>
            {formatKoreanDate(briefing.editionDate)} {slotMeta.label}
          </span>
        </Link>
        <span className="opacity-40">/</span>
        <span className="truncate text-[11px] text-[var(--ink-muted)]">
          {briefing.slug}
        </span>
      </nav>

      {/* Main Deep-Dive Presentation Article */}
      <article className="obs-panel-strong relative overflow-hidden rounded-3xl p-6 shadow-[0_24px_80px_-36px_rgba(34,211,238,0.28)] sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-cyan-400 via-amber-400 to-rose-500"
        />

        {/* Full-Bleed Atmospheric Hero Header with Signal Intensity Ring */}
        <header className="flex flex-col gap-6 border-b border-[var(--border-hairline)] pb-7 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <SignalBadge signal={item.signalStrength} />
              <CategoryBadge category={item.category} />
              <CrossChannelBadge count={item.crossSourceCount} />
            </div>

            <h1 className="break-keep text-2xl font-bold leading-tight tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              {item.title}
            </h1>

            {item.originalTitle && (
              <p className="font-mono text-xs text-[var(--ink-muted)]">
                ORIGINAL // {item.originalTitle}
              </p>
            )}

            <p className="break-keep text-base leading-relaxed text-[var(--ink-secondary)]">
              {item.oneLiner}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]"
                >
                  #{tag}
                </span>
              ))}
              <span className="ml-auto font-mono text-[11px] text-[var(--ink-muted)]">
                {formatKstDateTime(item.publishedAt)} KST
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-row items-center gap-4 sm:flex-col">
            <SignalIntensityRing score={item.importanceScore} />
            <a
              href={item.primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition-transform hover:scale-[1.02]"
            >
              <span>원문 열기</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        {/* Glowing "Why It Matters" Signal Implication Callout */}
        <section
          aria-label="왜 주목해야 하나"
          className="relative mt-7 overflow-hidden rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-cyan-500/12 via-sky-500/6 to-amber-500/8 p-5 sm:p-6 dark:border-cyan-400/30"
        >
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-cyan-700 dark:text-cyan-300">
            <Lightbulb className="h-4 w-4 text-amber-500 dark:text-amber-400" />
            <span>SIGNAL IMPLICATION // 왜 주목해야 하나</span>
          </div>
          <p className="mt-2.5 break-keep text-sm leading-7 text-[var(--ink-primary)] sm:text-[15px]">
            {item.whyItMatters}
          </p>
        </section>

        {/* Deep Dive Markdown */}
        <section aria-label="심층 분석" className="mt-9">
          <MarkdownArticle content={item.deepDive} />
        </section>

        {/* Community Pulse */}
        {item.communityPulse && (
          <section
            aria-label="커뮤니티 반응"
            className="mt-9 rounded-2xl border border-amber-500/30 bg-amber-500/6 p-5 sm:p-6 dark:border-amber-400/25"
          >
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300">
              <MessageCircle className="h-4 w-4" />
              <span>COMMUNITY PULSE // 커뮤니티 반응</span>
            </div>
            <p className="mt-3 break-keep whitespace-pre-line text-sm leading-7 text-[var(--ink-primary)]">
              {item.communityPulse}
            </p>
          </section>
        )}

        {/* Glowing Source Portals Grid */}
        <section
          aria-label="출처 및 토론 포털"
          className="mt-9 border-t border-[var(--border-hairline)] pt-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-400">
                Source Portals
              </p>
              <h2 className="mt-0.5 text-base font-bold text-[var(--ink-primary)]">
                출처 및 커뮤니티 토론 ({item.sources.length})
              </h2>
            </div>
            <a
              href={item.primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-1.5 font-mono text-xs font-semibold text-cyan-700 transition-colors hover:bg-cyan-500/20 dark:text-cyan-300"
            >
              <span>대표 원문</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {item.sources.map((src, idx) => (
              <div
                key={`${src.platform}-${idx}`}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 transition-colors hover:border-cyan-400/45"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <SourceBadge source={src.platform} />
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
                    <p className="mt-2.5 text-xs font-semibold leading-snug text-[var(--ink-primary)]">
                      {src.title}
                    </p>
                  )}

                  {src.author && (
                    <p className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
                      by {src.author}
                    </p>
                  )}

                  {src.excerpt && (
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {src.excerpt}
                    </p>
                  )}
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-4 border-t border-[var(--border-hairline)] pt-2.5 text-xs font-semibold">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-cyan-600 hover:underline dark:text-cyan-300"
                  >
                    <span>원문 링크</span>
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
      </article>

      {/* Related Signals */}
      {relatedItems.length > 0 && (
        <section aria-label="관련 시그널" className="space-y-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-600 dark:text-cyan-400">
              Adjacent Signals
            </p>
            <h2 className="mt-0.5 text-xl font-bold tracking-tight text-[var(--ink-primary)]">
              함께 관측할 연관 트렌드
            </h2>
          </div>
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
