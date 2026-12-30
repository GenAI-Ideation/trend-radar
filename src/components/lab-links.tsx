import Link from "next/link";
import { ArrowUpRight, FlaskConical } from "lucide-react";
import { getExperiments } from "@/lib/queries";
import type { Experiment } from "@/lib/ingest-schema";

export const labLabels = {
  completed: "결과 공개",
  running: "실험 중",
  idea: "아이디어",
  blocked: "보류",
} satisfies Record<Experiment["status"], string>;

export async function LabLinks({ trend, briefing }: { trend?: string; briefing?: string }) {
  const { experiments } = await getExperiments({ trend, briefing, limit: briefing ? 40 : 1 });
  if (!experiments.length) return null;

  return (
    <aside
      aria-label="관련 실험"
      className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]"
    >
      {experiments.map(({ trendSlug, experiment }) => (
        <Link
          href={`/lab?trend=${trendSlug}`}
          key={trendSlug}
          className="group grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1.5 py-4 text-[15px] transition-colors duration-150 sm:grid-cols-[auto_1fr_auto] sm:text-base"
        >
          <span className="inline-flex items-center gap-2 text-[13px] font-bold text-emerald-700 dark:text-emerald-300">
            <FlaskConical className="size-4" /> 실험실 · {labLabels[experiment.status]}
          </span>
          <span className="break-keep font-semibold text-[var(--ink-primary)] group-hover:underline">
            {experiment.title}
          </span>
          <ArrowUpRight className="col-start-2 row-start-1 row-end-3 size-4 text-[var(--ink-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--ink-primary)] sm:col-start-3 sm:row-end-2" />
        </Link>
      ))}
    </aside>
  );
}
