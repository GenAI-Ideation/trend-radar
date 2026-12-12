import Link from "next/link";
import { ArrowLeft, Radio } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-20 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E6E4DE] bg-white text-[#111318] dark:border-[#252A35] dark:bg-[#15181F] dark:text-[#F3F2EE]">
        <Radio className="h-5 w-5" />
      </span>
      <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#0D7A5F] dark:text-emerald-400">
        404 · Not Found
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111318] dark:text-[#F3F2EE]">
        요청하신 브리핑이나 트렌드를 찾을 수 없습니다
      </h1>
      <p className="mt-2 break-keep text-sm text-[#525866] dark:text-[#9AA0AC]">
        아직 발행되지 않은 초안이거나 주소가 변경되었을 수 있습니다.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#111318] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#F3F2EE] dark:text-[#111318]"
      >
        <ArrowLeft className="h-4 w-4" />
        오늘의 브리핑으로 이동
      </Link>
    </div>
  );
}
