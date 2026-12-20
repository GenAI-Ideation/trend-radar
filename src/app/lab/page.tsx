import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, FlaskConical, Microscope } from "lucide-react";
import { labLabels } from "@/components/lab-links";
import { formatKstDateTime } from "@/lib/constants";
import { labQuerySchema, type Experiment } from "@/lib/ingest-schema";
import { getExperiments, type LabEntry } from "@/lib/queries";

export const metadata: Metadata = {
  title: "브레인스토밍 랩",
  description: "기술 브리핑에서 출발한 가설과 실험 방법, 직접 측정한 결과와 한계를 공개합니다.",
};

const verdicts = { supported: "가설 지지", refuted: "가설 기각", inconclusive: "판단 유보" };
const statusColors = {
  completed: "text-emerald-700 dark:text-emerald-300",
  idea: "text-amber-700 dark:text-amber-300",
  running: "text-cyan-700 dark:text-cyan-300",
  blocked: "text-[var(--ink-secondary)]",
};

function Comparison({ experiment }: { experiment: Extract<Experiment, { status: "completed" }> }) {
  const data = experiment.comparison;
  if (!data) return null;
  const max = Math.max(data.baseline.value, data.variant.value);
  const change = data.variant.value / data.baseline.value - 1;
  return (
    <figure className="mt-5 space-y-3 rounded-2xl bg-[var(--bg-subtle)] p-4">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        {data.metric}
        {Number.isFinite(change) && (
          <span className="font-display text-xl tabular-nums text-cyan-700 dark:text-cyan-300">
            {change.toLocaleString("ko-KR", { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 1 })}
          </span>
        )}
      </figcaption>
      {[data.baseline, data.variant].map(({ label, value }, index) => (
        <div key={index}>
          <div className="mb-1.5 flex flex-wrap justify-between gap-1.5 text-xs">
            <span className="text-[var(--ink-secondary)]">{label}</span>
            <strong className="font-mono">{value.toLocaleString("ko-KR", { maximumSignificantDigits: 12 })} {data.unit}</strong>
          </div>
          <div aria-hidden="true" className="h-2 rounded bg-[var(--border-hairline)]">
            <div
              className={`h-full rounded ${index ? "bg-emerald-500 dark:bg-emerald-400" : "bg-slate-500 dark:bg-slate-400"}`}
              style={{ width: `${max ? (value / max) * 100 : 0}%` }}
            />
          </div>
        </div>
      ))}
    </figure>
  );
}

function LabCard({ entry }: { entry: LabEntry }) {
  const { experiment, updatedAt, trendSlug, trendTitle, briefingSlug } = entry;
  return (
    <article className="obs-panel-strong rounded-3xl p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={`inline-flex items-center gap-2 font-bold ${statusColors[experiment.status]}`}>
          <span className="size-2 rounded-full bg-current" />
          {labLabels[experiment.status]}
        </span>
        <time dateTime={updatedAt} className="font-mono text-[11px] text-[var(--ink-secondary)]">
          {formatKstDateTime(updatedAt)} KST
        </time>
      </div>
      <div className="mt-4 grid gap-6 md:grid-cols-2 md:gap-10">
        <div>
          <h2 className="text-xl font-bold leading-snug tracking-tight text-balance sm:text-2xl">
            <Link className="hover:underline" href={`/lab?trend=${trendSlug}`}>{experiment.title}</Link>
          </h2>
          <p className="mt-4 text-[15px] leading-7 text-[var(--ink-secondary)]">
            <strong className="mr-2 text-[var(--ink-primary)]">가설</strong>{experiment.hypothesis}
          </p>
          {experiment.status === "completed" ? (
            <Comparison experiment={experiment} />
          ) : (
            <p className="mt-4 rounded-xl bg-[var(--bg-subtle)] px-4 py-3 text-sm leading-6">
              <strong className="mr-2">{experiment.status === "idea" ? "판정 기준" : "진행 상황"}</strong>
              {experiment.status === "idea" ? experiment.criterion : experiment.progress}
            </p>
          )}
        </div>
        <div className="text-sm leading-7">
          {experiment.status === "completed" && (
            <>
              <h3 className="font-bold">실험 결과 · {verdicts[experiment.verdict]}</h3>
              <p className="mt-1.5 whitespace-pre-line">{experiment.result}</p>
              <p className="mt-3 text-[var(--ink-secondary)]">
                <strong className="mr-2">한계</strong>{experiment.limitations}
              </p>
            </>
          )}
          <details open={experiment.status !== "completed"} className="group mt-4 border-t border-[var(--border-hairline)] pt-3 first:mt-0 first:border-0 first:pt-0">
            <summary className="flex cursor-pointer list-none items-center gap-2 font-bold [&::-webkit-details-marker]:hidden">
              <Microscope className="size-4 text-[var(--accent-cyan)]" />
              실험 방법{experiment.status !== "idea" && "과 판정 기준"}
              <ChevronDown className="ml-auto size-4 group-open:rotate-180" />
            </summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-[var(--ink-secondary)] marker:font-mono marker:text-xs">
              {experiment.method.map((step, index) => <li key={index}>{step}</li>)}
            </ol>
            {experiment.status !== "idea" && (
              <p className="mt-2"><strong className="mr-2">판정 기준</strong>{experiment.criterion}</p>
            )}
            {experiment.status === "completed" && experiment.codeUrl && (
              <a className="mt-2 inline-flex items-center gap-1 font-bold text-cyan-700 hover:underline dark:text-cyan-300" href={experiment.codeUrl} target="_blank" rel="noreferrer">
                실험 코드 보기 <ArrowUpRight className="size-4" />
              </a>
            )}
          </details>
        </div>
      </div>
      <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4 text-xs leading-5">
        <Link className="min-w-0 flex-1 basis-64 text-[var(--ink-secondary)] hover:underline" href={`/trends/${trendSlug}`}>
          <strong className="mr-2 text-[var(--ink-primary)]">관련 기사</strong>{trendTitle}
        </Link>
        <Link className="inline-flex items-center gap-1 font-semibold text-cyan-700 hover:underline dark:text-cyan-300" href={`/briefings/${briefingSlug}#item-${trendSlug}`}>
          브리핑 보기 <ArrowRight className="size-3.5" />
        </Link>
      </footer>
    </article>
  );
}

export default async function LabPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const parsed = labQuerySchema.safeParse(await searchParams);
  if (!parsed.success) notFound();
  const { status, trend, page } = parsed.data;
  const { experiments, hasMore } = await getExperiments(parsed.data);
  if (trend && !experiments.length) notFound();
  const pageLink = (n: number) => `/lab?page=${n}${status ? "&status=" + status : ""}`;

  return (
    <div className="space-y-7 break-keep [overflow-wrap:anywhere]">
      <header>
        <div className="mb-3 flex items-center gap-2 font-mono text-xs font-semibold tracking-widest text-emerald-700 dark:text-emerald-300">
          <FlaskConical className="size-5" /> RADAR LAB
        </div>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">브레인스토밍 랩</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--ink-secondary)]">
          브리핑에서 찾은 질문을 직접 실험합니다. 결과가 나오는 대로 방법과 한계까지 공개합니다.
        </p>
      </header>
      <nav aria-label="실험 상태" className="flex flex-wrap gap-1 text-xs font-semibold sm:gap-1.5 sm:text-sm">
        {trend ? (
          <Link href="/lab" className="inline-flex items-center gap-2 hover:underline"><ArrowLeft className="size-4" /> 모든 실험</Link>
        ) : Object.entries({ all: "전체", ...labLabels }).map(([key, label]) => (
          <Link
            key={key}
            aria-current={(status ?? "all") === key ? "page" : undefined}
            className="rounded-xl px-1.5 py-2.5 sm:px-3 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] aria-[current=page]:bg-[var(--ink-primary)] aria-[current=page]:text-[var(--bg-void)]"
            href={key === "all" ? "/lab" : `/lab?status=${key}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      {experiments.map((entry) => <LabCard key={entry.trendSlug} entry={entry} />)}
      {!experiments.length && (
        <p className="obs-panel rounded-3xl px-5 py-12 text-center text-sm text-[var(--ink-secondary)]">
          {status || page > 1 ? "이 목록에 표시할 실험이 없습니다." : "첫 실험을 준비하고 있습니다."}
        </p>
      )}
      {(page > 1 || hasMore) && (
        <nav aria-label="실험 목록 페이지" className="flex justify-between gap-6 text-sm font-semibold">
          {page > 1 && <Link href={pageLink(page - 1)}>← 이전 페이지</Link>}
          {hasMore && <Link className="ml-auto" href={pageLink(page + 1)}>다음 페이지 →</Link>}
        </nav>
      )}
    </div>
  );
}
