import Link from "next/link";
import { ArrowLeft, Orbit } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-20 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/40 bg-cyan-500/10 text-cyan-500 shadow-[0_0_28px_-6px_rgba(34,211,238,0.65)] dark:text-cyan-300">
        <Orbit className="h-6 w-6" />
      </span>
      <p className="mt-5 font-mono text-xs font-bold uppercase tracking-[0.18em] text-cyan-600 dark:text-cyan-400">
        SIGNAL LOST // 404
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
        요청하신 브리핑이나 시그널 좌표를 찾을 수 없습니다
      </h1>
      <p className="mt-2 break-keep text-sm text-[var(--ink-secondary)]">
        아직 발행되지 않은 초안이거나 경로가 이동되었을 수 있습니다.
      </p>
      <Link
        href="/"
        className="mt-7 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-transform hover:scale-[1.02]"
      >
        <ArrowLeft className="h-4 w-4" />
        관측소 홈으로 복귀
      </Link>
    </div>
  );
}
