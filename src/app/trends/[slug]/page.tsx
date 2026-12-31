import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  HelpCircle,
  Lightbulb,
  MessageCircle,
  MessageSquare,
  Scale,
  TrendingUp,
} from "lucide-react";
import {
  SITE_NAME,
  formatKoreanDate,
  formatKstDateTime,
  getEditionSlot,
  getSiteUrl,
} from "@/lib/constants";
import {
  assignGridCardStyles,
  isCardNewsThemeId,
  stripInlineBackticks,
} from "@/lib/card-news";
import { discussionChannel } from "@/lib/communities.mjs";
import { getPublishedTrendBySlug } from "@/lib/queries";
import {
  CategoryBadge,
  CrossChannelBadge,
  SignalBadge,
  SourceBadge,
} from "@/components/badges";
import { CardNewsCoverCard } from "@/components/card-news/card-news-cover-card";
import { CardNewsDeckViewer } from "@/components/card-news/card-news-deck-viewer";
import { LabLinks } from "@/components/lab-links";
import { MarkdownArticle } from "@/components/markdown-article";
import { AdSlot } from "@/components/monetize/ad-slot";
import { NativeShareButton } from "@/components/monetize/native-share-button";
import { ScrollProgressLaser } from "@/components/scroll-progress-laser";
import { SignalIntensityRing } from "@/components/signal-intensity-ring";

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
  const cleanTitle = stripInlineBackticks(data.item.title);
  const cleanOneLiner = stripInlineBackticks(data.item.oneLiner);
  return {
    title: cleanTitle,
    description: cleanOneLiner,
    alternates: {
      canonical: `/trends/${data.item.slug}`,
    },
    openGraph: {
      type: "article",
      title: cleanTitle,
      description: cleanOneLiner,
      url: `/trends/${data.item.slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title: cleanTitle,
      description: cleanOneLiner,
    },
  };
}

export default async function TrendDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ theme?: string | string[] }>;
}) {
  const { slug } = await params;
  const resolvedSearch = searchParams ? await searchParams : undefined;
  const rawTheme = Array.isArray(resolvedSearch?.theme)
    ? resolvedSearch?.theme[0]
    : resolvedSearch?.theme;
  const requestedTheme =
    rawTheme && isCardNewsThemeId(rawTheme) ? rawTheme : undefined;
  const data = await getPublishedTrendBySlug(slug);

  if (!data) {
    notFound();
  }

  const { item, briefing, deck, relatedDecks } = data;
  const cleanTitle = stripInlineBackticks(item.title);
  const cleanOneLiner = stripInlineBackticks(item.oneLiner);
  const cleanWhy = stripInlineBackticks(item.whyItMatters);
  const cleanPulse = item.communityPulse ? stripInlineBackticks(item.communityPulse) : null;
  const relatedSlice = relatedDecks.slice(0, 3);
  const relatedAssignments = assignGridCardStyles(relatedSlice, "mix");
  const slotMeta = getEditionSlot(briefing.editionSlot);
  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/trends/${item.slug}`;

  const newsArticleJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: cleanTitle,
    description: cleanOneLiner,
    datePublished: item.publishedAt ?? item.createdAt,
    dateModified: item.updatedAt,
    mainEntityOfPage: canonicalUrl,
    image: [`${canonicalUrl}/opengraph-image`],
    author: {
      "@type": "Organization",
      name: SITE_NAME,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
    },
    keywords: item.tags.join(", "),
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: deck.seo.faq.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: entry.answer,
      },
    })),
  };

  return (
    <div className="space-y-10 sm:space-y-12">
      <ScrollProgressLaser />

      {/* Structured Data for Search & AdSense Content Verification */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(newsArticleJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Clean Back Navigation */}
      <nav aria-label="경로" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-[13.5px] font-semibold sm:text-sm">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)] hover:text-sky-500 dark:hover:text-sky-300"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>카드뉴스 허브</span>
          </Link>
          <span className="h-3.5 w-px bg-[var(--border-hairline)]" />
          <Link
            href={`/briefings/${briefing.slug}`}
            className="text-sky-600 hover:underline dark:text-sky-300"
          >
            {formatKoreanDate(briefing.editionDate)} {slotMeta.label}
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[13px] text-[var(--ink-muted)] tabular-nums">
            {formatKstDateTime(item.publishedAt)} KST
          </span>
          <NativeShareButton
            title={cleanTitle}
            text={cleanOneLiner}
            path={`/trends/${item.slug}`}
            screen="trend_detail_header"
          />
        </div>
      </nav>

      {/* Above-the-Fold Interactive 6-Slide Fluted-Glass / Glass-Chrome Deck */}
      <CardNewsDeckViewer
        deck={deck}
        initialTheme={requestedTheme}
        mode="detail"
        screen="trend_detail_deck"
      />

      <LabLinks trend={item.slug} />

      {/* Policy-Safe AdSlot Separator (strictly outside swipeable deck & buttons) */}
      <AdSlot placement="trend" format="horizontal" />

      {/* Always-Rendered SSR Editorial Deep-Dive Reading View (AdSense & SEO Core) */}
      <article
        id="editorial-deep-dive"
        className="obs-panel-strong mx-auto max-w-4xl scroll-mt-24 overflow-hidden rounded-3xl p-6 sm:p-10"
      >
        <header className="flex flex-col gap-6 border-b border-[var(--border-hairline)] pb-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <SignalBadge signal={item.signalStrength} />
              <CategoryBadge category={item.category} />
              <CrossChannelBadge count={item.crossSourceCount} />
            </div>

            <h1 className="break-keep font-display text-2xl font-extrabold leading-[1.24] tracking-[-0.025em] text-[var(--ink-primary)] sm:text-[36px]">
              {cleanTitle}
            </h1>

            {item.originalTitle && (
              <p className="text-[13.5px] leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                {stripInlineBackticks(item.originalTitle)}
              </p>
            )}

            <p className="break-keep text-[16.5px] leading-[1.72] text-[var(--ink-secondary)] sm:text-[17.5px]">
              {cleanOneLiner}
            </p>
          </div>

          <div className="flex shrink-0 flex-row items-center gap-4 sm:flex-col">
            <SignalIntensityRing score={item.importanceScore} />
            <a
              href={item.primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-300 px-4 py-2.5 text-[14px] font-bold text-slate-950 transition-transform hover:scale-[1.02] hover:bg-sky-200"
            >
              <span>원문 보기</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </header>

        {/* Key Implication Callout */}
        <section
          aria-label="왜 주목해야 하나"
          className="mt-8 rounded-2xl border border-sky-400/25 bg-sky-400/8 p-5 sm:p-7"
        >
          <div className="flex items-center gap-2 text-[14px] font-bold text-sky-700 dark:text-sky-300">
            <Lightbulb className="h-4.5 w-4.5 text-sky-500 dark:text-sky-300" />
            <span>왜 주목해야 하나</span>
          </div>
          <p className="mt-3 break-keep text-[16px] leading-[1.82] text-[var(--ink-primary)] sm:text-[17px]">
            {cleanWhy}
          </p>
        </section>

        {/* Long-Form Markdown Prose */}
        <section aria-label="심층 분석" className="mt-10">
          <MarkdownArticle content={item.deepDive} />
        </section>

        {/* Deterministic Structured Comparison Table */}
        {deck.seo.comparisonRows.length > 0 && (
          <section
            aria-label="실무 판단 대조표"
            className="mt-12 space-y-5 border-t border-[var(--border-hairline)] pt-9"
          >
            <div className="flex items-center gap-2.5 font-display text-lg font-extrabold text-[var(--ink-primary)] sm:text-xl">
              <Scale className="h-5 w-5 text-sky-500 dark:text-sky-300" />
              <h2>표면 보도 vs 교차 검증 비교표</h2>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[var(--border-hairline)]">
              <table className="w-full border-collapse text-left text-[14.5px] leading-[1.6] sm:text-[15.5px]">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]">
                    <th className="px-5 py-3.5 font-bold">검토 항목</th>
                    <th className="px-5 py-3.5 font-bold text-[var(--ink-muted)]">
                      기존 표면 해석
                    </th>
                    <th className="px-5 py-3.5 font-bold text-sky-700 dark:text-sky-300">
                      TREND RADAR 교차 검증
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {deck.seo.comparisonRows.map((row) => (
                    <tr key={row.criteria}>
                      <td className="px-5 py-4 font-bold text-[var(--ink-primary)]">
                        {row.criteria}
                      </td>
                      <td className="px-5 py-4 text-[var(--ink-secondary)]">
                        {row.legacy}
                      </td>
                      <td className="px-5 py-4 font-medium text-[var(--ink-primary)]">
                        {row.modern}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Community Pulse */}
        {cleanPulse && (
          <section
            aria-label="커뮤니티 반응"
            className="mt-10 rounded-2xl border border-sky-400/20 bg-[var(--bg-subtle)] p-5 sm:p-7"
          >
            <div className="flex items-center gap-2 text-[14px] font-bold text-sky-700 dark:text-sky-300">
              <MessageCircle className="h-4.5 w-4.5" />
              <span>커뮤니티 반응</span>
            </div>
            <p className="mt-3 break-keep whitespace-pre-line text-[16px] leading-[1.82] text-[var(--ink-primary)] sm:text-[16.5px]">
              {cleanPulse}
            </p>
          </section>
        )}

        {/* 3-Item Deterministic Practical FAQ */}
        {deck.seo.faq.length > 0 && (
          <section
            aria-label="자주 묻는 실무 질문"
            className="mt-12 space-y-5 border-t border-[var(--border-hairline)] pt-9"
          >
            <div className="flex items-center gap-2.5 font-display text-lg font-extrabold text-[var(--ink-primary)] sm:text-xl">
              <HelpCircle className="h-5 w-5 text-sky-500 dark:text-sky-300" />
              <h2>실무 적용 핵심 Q&amp;A</h2>
            </div>

            <div className="space-y-4">
              {deck.seo.faq.map((entry, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-5 sm:p-6"
                >
                  <h3 className="break-keep text-[16px] font-bold leading-snug text-[var(--ink-primary)] sm:text-[17px]">
                    Q. {entry.question}
                  </h3>
                  <p className="mt-2.5 break-keep text-[15px] leading-[1.78] text-[var(--ink-secondary)] sm:text-[16px]">
                    {entry.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tags + Linked Sources */}
        <section
          aria-label="출처 및 토론"
          className="mt-12 space-y-6 border-t border-[var(--border-hairline)] pt-9"
        >
          {item.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1 font-mono text-[13px] text-[var(--ink-muted)]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-extrabold text-[var(--ink-primary)] sm:text-lg">
              출처 및 토론 ({item.sources.length})
            </h2>
            <a
              href={item.primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[14px] font-semibold text-sky-600 hover:underline dark:text-sky-300"
            >
              <span>대표 원문</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {item.sources.map((src, idx) => (
              <div
                key={`${src.platform}-${idx}`}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4.5 transition-colors hover:border-sky-400/45"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <SourceBadge source={src.platform} />
                      <span className="text-[13px] text-[var(--ink-secondary)]">
                        {discussionChannel(src.platform, src.discussionUrl ?? src.url)?.path}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 font-mono text-[12.5px] text-[var(--ink-muted)]">
                      {typeof src.points === "number" && (
                        <span className="inline-flex items-center gap-1">
                          <TrendingUp className="h-3.5 w-3.5 text-sky-500 dark:text-sky-300" />
                          {src.points}
                        </span>
                      )}
                      {typeof src.comments === "number" && (
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3.5 w-3.5 text-sky-500 dark:text-sky-300" />
                          {src.comments}
                        </span>
                      )}
                    </div>
                  </div>

                  {src.title && (
                    <p className="mt-3 line-clamp-2 text-[14.5px] font-semibold leading-snug text-[var(--ink-primary)]">
                      {stripInlineBackticks(src.title)}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-4 text-[13.5px] font-semibold">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-sky-600 hover:underline dark:text-sky-300"
                  >
                    <span>원문</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                  {src.discussionUrl && src.discussionUrl !== src.url && (
                    <a
                      href={src.discussionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    >
                      <span>토론 스레드</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </article>

      {/* Related 4:5 Card News Covers */}
      {relatedDecks.length > 0 && (
        <section aria-label="관련 카드뉴스" className="space-y-5">
          <h2 className="font-display text-xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
            함께 읽을 카드뉴스
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedSlice.map((relDeck, idx) => {
              const assignment = relatedAssignments[idx];
              return (
                <CardNewsCoverCard
                  key={relDeck.slug}
                  deck={relDeck}
                  themeId={assignment?.themeId}
                  templateId={assignment?.templateId}
                  pattern={assignment?.pattern}
                />
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
