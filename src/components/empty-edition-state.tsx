import { Clock, Cpu, Globe, Layers, Orbit } from "lucide-react";

const SCHEDULE_SLOTS = [
  { time: "08:00", name: "모닝 에디션", desc: "밤사이 글로벌 AI · HN 특이점 신호 정리" },
  { time: "12:00", name: "미드데이 에디션", desc: "오전 GeekNews · 커뮤니티 급상승 포착" },
  { time: "18:00", name: "이브닝 에디션", desc: "실무 · 오픈소스 · 에이전트 핵심 브리핑" },
  { time: "22:00", name: "나이트 에디션", desc: "오늘의 다중 채널 교차 수렴 심층 리캡" },
];

export function EmptyEditionState({ dbConfigured }: { dbConfigured: boolean }) {
  return (
    <section className="mx-auto max-w-4xl space-y-8 py-6">
      <div className="obs-panel-strong relative overflow-hidden rounded-3xl p-8 shadow-[0_24px_80px_-32px_rgba(34,211,238,0.28)] sm:p-11">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-amber-400"
        />

        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-3.5 py-1 font-mono text-xs font-semibold tracking-wider text-cyan-700 dark:border-cyan-400/35 dark:text-cyan-300">
          <Orbit className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: "8s" }} />
          <span>OBSERVATORY STANDBY · AWAITING FIRST TRANSMISSION</span>
        </div>

        <h1 className="mt-5 break-keep bg-gradient-to-br from-[var(--ink-primary)] to-cyan-600 bg-clip-text text-2xl font-bold tracking-tight text-transparent sm:text-4xl dark:to-cyan-200">
          첫 번째 로컬 에이전트 브리핑 수신 대기 중
        </h1>

        <p className="mt-3 max-w-2xl break-keep text-base leading-relaxed text-[var(--ink-secondary)]">
          Trend Radar는 로컬 Mac mini 에이전트가{" "}
          <strong className="font-semibold text-[var(--ink-primary)]">
            GeekNews, Hacker News, X, Threads
          </strong>
          의 원문과 댓글 논쟁을 직접 읽고 지능 폭발의 핵심 신호를 실시간 한국어로
          전송하는 Intelligence Explosion Observatory입니다.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SCHEDULE_SLOTS.map((slot) => (
            <div
              key={slot.time}
              className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4"
            >
              <div className="flex items-center gap-2 font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-300">
                <Clock className="h-3.5 w-3.5" />
                <span>{slot.time} KST</span>
                <span className="opacity-40">/</span>
                <span className="font-sans text-[var(--ink-primary)]">
                  {slot.name}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
                {slot.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-3">
          <div className="flex items-start gap-2.5">
            <Globe className="mt-0.5 h-4 w-4 shrink-0 text-cyan-500 dark:text-cyan-400" />
            <div>
              <p className="text-xs font-semibold text-[var(--ink-primary)]">
                4대 테크 채널 교차 관측
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                2개 이상 채널 동시 수렴 시그널을 초신성 우선 추적
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400" />
            <div>
              <p className="text-xs font-semibold text-[var(--ink-primary)]">
                원문 · 커뮤니티 직접 열람
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                제목 번역이 아닌 기술적 함의와 댓글 논쟁까지 입체 분석
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Layers className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500 dark:text-emerald-400" />
            <div>
              <p className="text-xs font-semibold text-[var(--ink-primary)]">
                무재배포 즉시 동기화
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Neon Postgres 업서트 + On-Demand Revalidation 즉시 반영
              </p>
            </div>
          </div>
        </div>

        {!dbConfigured && (
          <div className="mt-6 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 font-mono text-xs text-amber-700 dark:text-amber-300">
            DATABASE_URL 미연결 대기 모드입니다. Neon DB 연결 후 첫 에디션이
            발행되면 자동으로 라이브 관측소 화면으로 전환됩니다.
          </div>
        )}
      </div>
    </section>
  );
}
