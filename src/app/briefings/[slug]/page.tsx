import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ListOrdered,
} from "lucide-react";
import type { SourcePlatform } from "@/db/schema";
import {
  CATEGORY_META,
  SIGNAL_META,
  SOURCE_META,
  formatKoreanDate,
  formatKstDateTime,
} from "@/lib/constants";
import { getPublishedBriefingBySlug } from "@/lib/queries";
import { EditionSlotBadge, SourceBadge } from "@/components/badges";
import { ScrollProgressLaser } from "@/components/scroll-progress-laser";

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
  const totalItems = Math.max(1, items.length);

  return (
    <div className="space-y-12">
      <ScrollProgressLaser />

      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          오늘의 브리핑으로 돌아가기
        </Link>
      </div>

      {/* Edition Presentation Masthead */}
      <header className="obs-panel-strong relative overflow-hidden rounded-3xl p-7 sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-cyan-400 via-amber-400 to-emerald-400"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <EditionSlotBadge slot={briefing.editionSlot} />
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--ink-secondary)]">
              <Calendar className="h-3.5 w-3.5 text-cyan-500 dark:text-cyan-400" />
              {formatKoreanDate(briefing.editionDate)}
            </span>
          </div>
          <span className="font-mono text-xs text-[var(--ink-muted)]">
            {formatKstDateTime(briefing.publishedAt)} KST
          </span>
        </div>

        <h1 className="mt-5 break-keep bg-gradient-to-br from-[var(--ink-primary)] to-cyan-600 bg-clip-text text-2xl font-bold leading-[1.28] tracking-tight text-transparent sm:text-4xl dark:to-cyan-200">
          {briefing.title}
        </h1>
        <p className="mt-3 break-keep text-base leading-relaxed text-[var(--ink-secondary)]">
          {briefing.subtitle}
        </p>

        <div className="mt-7 grid grid-cols-1 gap-8 border-t border-[var(--border-hairline)] pt-7 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <p className="break-keep whitespace-pre-line text-[15px] leading-[1.85] text-[var(--ink-secondary)]">
              {briefing.executiveSummary}
            </p>

            <ul className="space-y-2.5">
              {briefing.keyTakeaways.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-sm leading-relaxed text-[var(--ink-primary)]"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-cyan-500/35 bg-cyan-500/10 font-mono text-[10px] font-bold text-cyan-600 dark:text-cyan-300">
                    {idx + 1}
                  </span>
                  <span className="break-keep">{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-5 lg:col-span-4">
            <h2 className="text-xs font-bold text-[var(--ink-primary)]">
              채널별 비중 ({items.length}건)
            </h2>
            <div className="mt-4 space-y-3">
              {Object.entries(sourceCounts)
                .sort((a, b) => b[1] - a[1])
                .map(([src, cnt]) => {
                  const platform =
                    src in SOURCE_META ? (src as SourcePlatform) : "web";
                  const pct = Math.round((cnt / totalItems) * 100);
                  return (
                    <div key={src} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <SourceBadge source={platform} />
                        <span className="font-mono text-[var(--ink-secondary)]">
                          {cnt}건 ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: SOURCE_META[platform].color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content + Sticky Chapter Rail */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-4">
          <div className="obs-panel sticky top-24 rounded-3xl p-5">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink-primary)]">
              <ListOrdered className="h-4 w-4 text-cyan-500 dark:text-cyan-400" />
              <span>빠른 목차 ({items.length})</span>
            </div>
            <ol className="mt-4 space-y-2">
              {items.map((item, idx) => (
                <li key={item.id}>
                  <a
                    href={`#item-${item.slug}`}
                    className="group flex items-start gap-2.5 rounded-xl px-2 py-1.5 text-xs leading-snug text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                  >
                    <span className="mt-0.5 font-mono text-[11px] font-bold text-cyan-600 dark:text-cyan-400">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="line-clamp-2 break-keep font-medium">
                      {item.title}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </aside>

        <section
          aria-label="브리핑 수록 시그널"
          className="space-y-5 lg:col-span-8"
        >
          {items.map((item, idx) => {
            const sig = SIGNAL_META[item.signalStrength] ?? SIGNAL_META.notable;
            const cat = CATEGORY_META[item.category];
            return (
              <article
                key={item.id}
                id={`item-${item.slug}`}
                className="obs-panel scroll-mt-24 rounded-3xl p-6 transition-colors hover:border-cyan-400/45 sm:p-7"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-[var(--ink-muted)]">
                      #{String(idx + 1).padStart(2, "0")}
                    </span>
                    <span
                      className="inline-flex h-6 min-w-[30px] items-center justify-center rounded-md font-mono text-xs font-bold text-slate-950"
                      style={{ backgroundColor: sig.color }}
                    >
                      {item.importanceScore}
                    </span>
                    <span className="text-xs font-medium text-[var(--ink-secondary)]">
                      {cat?.label}
                    </span>
                  </div>

                  {item.crossSourceCount >= 2 && (
                    <span className="rounded-full bg-amber-500/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      {item.crossSourceCount}개 채널
                    </span>
                  )}
                </div>

                <h2 className="mt-3.5 break-keep text-xl font-bold leading-snug tracking-tight text-[var(--ink-primary)]">
                  <Link
                    href={`/trends/${item.slug}`}
                    className="transition-colors hover:text-cyan-600 dark:hover:text-cyan-300"
                  >
                    {item.title}
                  </Link>
                </h2>

                <p className="mt-2.5 break-keep text-[14.5px] leading-relaxed text-[var(--ink-secondary)]">
                  {item.oneLiner}
                </p>

                <div className="mt-4 border-l-2 border-cyan-400/70 pl-4">
                  <p className="break-keep text-xs leading-relaxed text-[var(--ink-primary)] sm:text-[13.5px]">
                    <strong className="mr-1.5 font-semibold text-cyan-700 dark:text-cyan-300">
                      핵심 의미
                    </strong>
                    {item.whyItMatters}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4 text-xs font-semibold">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--ink-muted)]">
                    {Array.from(
                      new Set(item.sources.map((s) => s.platform))
                    ).map((p) => (
                      <span key={p}>{SOURCE_META[p]?.label ?? p}</span>
                    ))}
                  </div>

                  <div className="flex items-center gap-4">
                    <Link
                      href={`/trends/${item.slug}`}
                      className="inline-flex items-center gap-1 text-cyan-600 hover:underline dark:text-cyan-300"
                    >
                      <span>심층 분석</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <a
                      href={item.primaryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    >
                      <span>원문</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </div>

      {/* Previous / Next Edition Navigation */}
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
    </div>
  );
}
