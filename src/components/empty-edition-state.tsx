import { Clock, Cpu, Globe, Layers, Radio } from "lucide-react";

const SCHEDULE_SLOTS = [
  { time: "08:00", name: "모닝 에디션", desc: "밤사이 글로벌 AI·HN 핵심 정리" },
  { time: "12:00", name: "미드데이 에디션", desc: "오전 GeekNews·커뮤니티 화제 포착" },
  { time: "18:00", name: "이브닝 에디션", desc: "퇴근 전 읽는 실무·오픈소스 신호" },
  { time: "22:00", name: "나이트 에디션", desc: "오늘의 교차 채널 심층 리캡" },
];

export function EmptyEditionState({ dbConfigured }: { dbConfigured: boolean }) {
  return (
    <section className="mx-auto max-w-4xl space-y-8 py-6">
      <div className="relative overflow-hidden rounded-3xl border border-[#E6E4DE] bg-white p-8 shadow-[0_12px_40px_-20px_rgba(17,19,24,0.16)] sm:p-10 dark:border-[#252A35] dark:bg-[#15181F]">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
          <Radio className="h-3.5 w-3.5 animate-pulse" />
          <span>STANDBY · LOCAL AGENT PIPELINE</span>
        </div>

        <h1 className="mt-5 break-keep text-2xl font-bold tracking-tight text-[#111318] sm:text-3xl dark:text-[#F3F2EE]">
          첫 번째 로컬 에이전트 브리핑 대기 중
        </h1>

        <p className="mt-3 max-w-2xl break-keep text-base leading-relaxed text-[#525866] dark:text-[#ADB3BF]">
          Trend Radar는 외부 유료 API 없이 로컬 Mac mini 에이전트가{" "}
          <strong className="font-semibold text-[#111318] dark:text-[#F3F2EE]">
            GeekNews, Hacker News, X, Threads
          </strong>
          의 원문과 댓글 토론을 직접 읽고 한국어로 큐레이션해 발행하는 기술 트렌드
          브리핑 서비스입니다.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SCHEDULE_SLOTS.map((slot) => (
            <div
              key={slot.time}
              className="rounded-2xl border border-[#E6E4DE] bg-[#FAFAF8] p-4 dark:border-[#252A35] dark:bg-[#0E1014]"
            >
              <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#0D7A5F] dark:text-emerald-400">
                <Clock className="h-3.5 w-3.5" />
                <span>{slot.time} KST</span>
                <span className="text-[#787E8C]">·</span>
                <span className="font-sans text-[#111318] dark:text-[#F3F2EE]">
                  {slot.name}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#525866] dark:text-[#9AA0AC]">
                {slot.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[#F0EEE8] pt-6 sm:grid-cols-3 dark:border-[#222733]">
          <div className="flex items-start gap-2.5">
            <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#0D7A5F] dark:text-emerald-400" />
            <div>
              <p className="text-xs font-semibold text-[#111318] dark:text-[#F3F2EE]">
                4대 테크 채널 교차 수집
              </p>
              <p className="mt-0.5 text-xs text-[#525866] dark:text-[#9AA0AC]">
                2개 이상 채널에서 동시 화제인 신호를 우선 하이라이트
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-[#0D7A5F] dark:text-emerald-400" />
            <div>
              <p className="text-xs font-semibold text-[#111318] dark:text-[#F3F2EE]">
                원문·댓글 직접 열람
              </p>
              <p className="mt-0.5 text-xs text-[#525866] dark:text-[#9AA0AC]">
                단순 제목 번역이 아닌 기술 맥락과 커뮤니티 논쟁까지 정리
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#0D7A5F] dark:text-emerald-400" />
            <div>
              <p className="text-xs font-semibold text-[#111318] dark:text-[#F3F2EE]">
                무재배포 즉시 발행
              </p>
              <p className="mt-0.5 text-xs text-[#525866] dark:text-[#9AA0AC]">
                Neon DB 업서트 + On-Demand Revalidation으로 즉시 반영
              </p>
            </div>
          </div>
        </div>

        {!dbConfigured && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 font-mono text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
            DATABASE_URL이 아직 설정되지 않아 대기 상태로 렌더링되었습니다.
            환경 변수 연결 후 첫 에디션이 발행되면 자동으로 전환됩니다.
          </div>
        )}
      </div>
    </section>
  );
}
