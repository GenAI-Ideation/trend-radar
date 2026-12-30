import type { Metadata } from "next";
import Link from "next/link";
import { LabLinks } from "@/components/lab-links";
import { notFound } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  MessageCircle,
  Moon,
  NotebookPen,
  Sun,
} from "lucide-react";
import {
  CATEGORY_META,
  getEditionSlot,
  SIGNAL_META,
  SOURCE_META,
  formatKoreanDate,
  formatKstDateTime,
} from "@/lib/constants";
import { countComments } from "@/lib/briefing-flow";
import { getPublishedBriefingBySlug } from "@/lib/queries";
import { CrossChannelBadge, SourceBadge } from "@/components/badges";
import { BriefingIndex } from "@/components/briefing-index";
import { BriefingMap } from "@/components/briefing-map";
import {
  BriefingCardStrip,
  BriefingInlineCardButton,
} from "@/components/card-news/briefing-card-launcher";
import { AdSlot } from "@/components/monetize/ad-slot";
import { NativeShareButton } from "@/components/monetize/native-share-button";
import { ScrollProgressLaser } from "@/components/scroll-progress-laser";

export const revalidate = 3600;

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
    alternates: {
      canonical: `/briefings/${data.briefing.slug}`,
    },
    openGraph: {
      type: "article",
      title: data.briefing.title,
      description: data.briefing.subtitle,
      url: `/briefings/${data.briefing.slug}`,
    },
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

  const { briefing, items, cardDecks, previousBriefing, nextBriefing } = data;
  const briefingDecks = items
    .map((item) => cardDecks[item.slug])
    .filter((d): d is NonNullable<typeof d> => Boolean(d));
  const slot = getEditionSlot(briefing.editionSlot);
  const SlotIcon = /^(night|evening|h0[0-5]|h1[89]|h2[0-3])$/.test(briefing.editionSlot) ? Moon : Sun;
  const publishedTime =
    briefing.publishedAt &&
    new Date(briefing.publishedAt).toLocaleTimeString("ko-KR", {
      timeZone: "Asia/Seoul",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

  return (
    <div className="space-y-6 break-keep [overflow-wrap:anywhere] sm:space-y-8">
      <ScrollProgressLaser />

      <header>
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-secondary)]">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden items-center gap-1.5 hover:text-[var(--accent-cyan)] sm:inline-flex"
            >
              <ArrowLeft className="size-3.5" />
              오늘의 브리핑
            </Link>
            <span className="hidden h-3 w-px bg-[var(--border-hairline)] sm:block" />
            <span
              className="inline-flex items-center gap-1.5 font-semibold text-cyan-700 dark:text-cyan-300"
              title={slot.timeLabel}
            >
              <SlotIcon className="size-4" />
              {formatKoreanDate(briefing.editionDate)} · {slot.label}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            {publishedTime && (
              <time
                dateTime={briefing.publishedAt ?? undefined}
                className="font-mono"
                title={formatKstDateTime(briefing.publishedAt)}
              >
                {publishedTime} KST 발행
              </time>
            )}
            <NativeShareButton
              title={briefing.title}
              text={briefing.subtitle}
              path={`/briefings/${briefing.slug}`}
              screen="briefing_detail"
            />
          </div>
        </div>

        <h1 className="mt-4 text-[23px] font-bold leading-[1.3] tracking-[-0.035em] min-[365px]:text-[25px] sm:text-4xl sm:text-balance lg:text-[38px]">
          {briefing.title}
        </h1>
        <p className="mt-3 max-w-4xl text-sm leading-relaxed text-pretty text-[var(--ink-secondary)] sm:text-base">
          {briefing.subtitle}
        </p>
      </header>

      <BriefingCardStrip decks={briefingDecks} />

      <BriefingMap
        key={briefing.slug}
        items={items.map((item) => ({
          slug: item.slug,
          title: item.title,
          oneLiner: item.oneLiner,
          category: item.category,
          primarySource: item.primarySource,
          importanceScore: item.importanceScore,
          signalStrength: item.signalStrength,
          crossSourceCount: item.crossSourceCount,
          comments: countComments(item.sources),
        }))}
      />

      <section aria-label="브리핑 요약">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight">핵심 포인트</h2>
          {items.length > 0 && (
            <Link
              href="#signals"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 hover:underline dark:text-cyan-300"
            >
              전체 시그널 {items.length}건 <ArrowDown className="size-4" />
            </Link>
          )}
        </div>
        <ol className="mt-4 grid gap-x-10 md:grid-cols-2">
          {briefing.keyTakeaways.map((point, index) => (
            <li
              key={index}
              className="flex gap-4 border-t border-[var(--border-hairline)] py-5"
            >
              <span className="shrink-0 font-display text-xl font-bold leading-7 text-[var(--accent-cyan)]">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="text-[15px] leading-7">{point}</span>
            </li>
          ))}
        </ol>
        <details className="obs-panel group mt-2 rounded-2xl px-5 sm:px-7">
          <summary className="flex cursor-pointer list-none items-center gap-2 py-5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            <NotebookPen className="size-4 text-[var(--accent-cyan)]" />
            에디터 총평
            <ChevronDown className="ml-auto size-4 group-open:rotate-180" />
          </summary>
          <p className="max-w-3xl pb-6 text-[15px] leading-[1.9] whitespace-pre-line text-[var(--ink-secondary)]">
            {briefing.executiveSummary}
          </p>
        </details>
      </section>

      <LabLinks briefing={briefing.slug} />

      {items.length > 0 && (
        <div
          id="signals"
          className="grid scroll-mt-20 grid-cols-1 gap-4 lg:has-[nav]:grid-cols-[1fr_2.2fr] lg:gap-7"
        >
          {items.length > 1 && (
            <BriefingIndex chapters={items.map(({ slug, title }) => ({ slug, title }))} />
          )}
          <section aria-label="브리핑 수록 시그널" className="min-w-0 space-y-5">
            {items.map((item, index) => {
              const signal = SIGNAL_META[item.signalStrength];
              return (
                <article
                  key={item.id}
                  id={`item-${item.slug}`}
                  tabIndex={-1}
                  className="obs-panel scroll-mt-32 rounded-3xl p-5 target:border-[var(--border-glow)] sm:p-8 lg:scroll-mt-20"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold min-[365px]:gap-3">
                    <span className="font-mono text-[var(--ink-secondary)]">
                      #{String(index + 1).padStart(2, "0")}
                    </span>
                    <span>{CATEGORY_META[item.category].label}</span>
                    <span className={`rounded-md border px-2 py-0.5 ${signal.badgeClass}`}>
                      {signal.label}
                    </span>
                    <CrossChannelBadge count={item.crossSourceCount} />
                    <span
                      className="ml-auto inline-flex items-center gap-2"
                      aria-label={`중요도 ${item.importanceScore}점`}
                    >
                      <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-[var(--bg-subtle)] sm:block">
                        <span
                          className="block h-full rounded-full"
                          style={{
                            width: `${item.importanceScore}%`,
                            background: signal.color,
                          }}
                        />
                      </span>
                      <span className="font-mono text-sm">{item.importanceScore}</span>
                    </span>
                  </div>
                  <h2 className="mt-4 text-xl font-bold leading-snug tracking-tight sm:text-2xl">
                    <Link
                      href={`/trends/${item.slug}`}
                      className="hover:text-cyan-600 dark:hover:text-cyan-300"
                    >
                      {item.title}
                    </Link>
                  </h2>
                  <p className="mt-3 text-[15px] leading-7 text-[var(--ink-secondary)] sm:text-base">
                    {item.oneLiner}
                  </p>
                  <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
                    <h3 className="text-xs font-bold tracking-wide text-sky-700 dark:text-sky-300">
                      왜 중요한가
                    </h3>
                    <p className="mt-1.5 text-[15px] font-normal leading-7 whitespace-pre-line text-[var(--ink-primary)]">
                      {item.whyItMatters}
                    </p>
                  </div>

                  <details className="group mt-6 border-y border-[var(--border-hairline)]">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 py-4 text-[13px] font-semibold [&::-webkit-details-marker]:hidden">
                      <MessageCircle className="size-4 text-[var(--accent-cyan)]" />
                      {item.communityPulse ? "커뮤니티 반응과 출처" : "출처"}{" "}
                      {item.sources.length}건
                      <span className="hidden flex-wrap items-center gap-2 sm:flex">
                        {Array.from(new Set(item.sources.map((s) => s.platform))).map(
                          (source) => (
                            <SourceBadge key={source} source={source} />
                          )
                        )}
                      </span>
                      <ChevronDown className="ml-auto size-4 group-open:rotate-180" />
                    </summary>
                    {item.communityPulse && (
                      <p className="mb-4 text-[15px] leading-7 whitespace-pre-line text-[var(--ink-secondary)]">
                        {item.communityPulse}
                      </p>
                    )}
                    <ul className="mb-5 space-y-3">
                      {item.sources.map((source, i) => (
                        <li
                          key={i}
                          className="flex flex-wrap items-center gap-2 text-[13px] leading-relaxed"
                        >
                          <SourceBadge source={source.platform} compact />
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-w-40 flex-1 hover:underline"
                          >
                            {source.title ?? SOURCE_META[source.platform].label}{" "}
                            <ArrowUpRight className="inline size-3.5" />
                          </a>
                          {(source.discussionUrl || source.comments != null) && (
                            <a
                              href={source.discussionUrl || source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-cyan-700 hover:underline dark:text-cyan-300"
                            >
                              {source.comments == null
                                ? "토론 보기"
                                : `댓글 ${source.comments.toLocaleString("ko-KR")}개`}{" "}
                              <ArrowUpRight className="inline size-3.5" />
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </details>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm font-semibold">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/trends/${item.slug}`}
                        className="inline-flex items-center gap-1.5 text-cyan-700 hover:underline dark:text-cyan-300"
                      >
                        심층 분석 <ArrowRight className="size-4" />
                      </Link>
                      {cardDecks[item.slug] && (
                        <BriefingInlineCardButton deck={cardDecks[item.slug]} />
                      )}
                    </div>
                    <a
                      href={item.primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--ink-secondary)] hover:underline"
                    >
                      원문 보기 <ArrowUpRight className="size-4" />
                    </a>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      )}

      <AdSlot placement="briefing" format="horizontal" />

      {(previousBriefing || nextBriefing) && (
        <nav
          aria-label="이전 및 다음 에디션 이동"
          className="grid grid-cols-1 gap-4 border-t border-[var(--border-hairline)] pt-8 sm:grid-cols-2"
        >
          {previousBriefing ? (
            <Link
              href={`/briefings/${previousBriefing.slug}`}
              className="obs-panel group rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:border-cyan-400/50"
            >
              <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                <ArrowLeft className="h-3.5 w-3.5" />
                이전 에디션 · {formatKoreanDate(previousBriefing.editionDate)}
              </span>
              <p className="mt-1.5 break-keep text-sm font-bold text-[var(--ink-primary)] group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
                {previousBriefing.title}
              </p>
            </Link>
          ) : (
            <div />
          )}

          {nextBriefing ? (
            <Link
              href={`/briefings/${nextBriefing.slug}`}
              className="obs-panel group rounded-2xl p-5 text-right transition-all hover:-translate-y-0.5 hover:border-cyan-400/50"
            >
              <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                다음 에디션 · {formatKoreanDate(nextBriefing.editionDate)}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <p className="mt-1.5 break-keep text-sm font-bold text-[var(--ink-primary)] group-hover:text-cyan-600 dark:group-hover:text-cyan-300">
                {nextBriefing.title}
              </p>
            </Link>
          ) : (
            <div />
          )}
        </nav>
      )}
    </div>
  );
}
