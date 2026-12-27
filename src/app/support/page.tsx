import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MessageSquareWarning, Rss, Trash2 } from "lucide-react";
import { LegalPageShell } from "@/components/legal-page-shell";
import { monetizeConfig } from "@/lib/monetize";

export const metadata: Metadata = {
  title: "고객지원 · 문의",
  description:
    "TREND RADAR 버그 제보, 뉴스레터 구독 문의, 앱 이용 도움말 및 개인정보·저작권 문의 창구.",
  alternates: {
    canonical: "/support",
  },
};

export default function SupportPage() {
  const { app, compliance } = monetizeConfig;

  return (
    <LegalPageShell
      title="고객지원 · 문의"
      subtitle="브리핑 내용 제보, 이메일 구독 문제, 앱 오류 신고, 저작권 또는 개인정보 관련 문의가 있으시면 언제든 연락해 주세요."
      activePath="/support"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <a
          href={`mailto:${app.supportEmail}?subject=${encodeURIComponent(`[${app.name}] 문의`)}`}
          className="obs-panel group flex flex-col justify-between rounded-2xl p-5 transition-colors hover:border-cyan-400/50"
        >
          <div className="flex items-center gap-2.5 text-sm font-bold text-[var(--ink-primary)]">
            <Mail className="h-4 w-4 text-cyan-500 dark:text-cyan-300" />
            <span>이메일 문의</span>
          </div>
          <p className="mt-2 font-mono text-xs text-cyan-600 group-hover:underline dark:text-cyan-300">
            {app.supportEmail}
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            영업일 기준 1~3일 이내 순차적으로 답변드립니다.
          </p>
        </a>

        <Link
          href={compliance.accountDeletePath}
          className="obs-panel group flex flex-col justify-between rounded-2xl p-5 transition-colors hover:border-cyan-400/50"
        >
          <div className="flex items-center gap-2.5 text-sm font-bold text-[var(--ink-primary)]">
            <Trash2 className="h-4 w-4 text-rose-500 dark:text-rose-400" />
            <span>구독 해지 · 데이터 삭제</span>
          </div>
          <p className="mt-2 text-xs text-[var(--ink-secondary)]">
            이메일 뉴스레터 수신거부 및 저장된 구독 데이터 영구 삭제 절차 안내
          </p>
          <p className="mt-1 text-xs font-semibold text-cyan-600 group-hover:underline dark:text-cyan-300">
            삭제 안내 바로가기 →
          </p>
        </Link>
      </div>

      <section
        id="ko"
        aria-label="고객지원 안내 (한국어)"
        className="obs-panel editorial-prose rounded-3xl p-6 sm:p-9"
      >
        <h2 className="!mt-0">자주 묻는 질문 및 문제 해결 (한국어)</h2>
        <ul>
          <li>
            <strong>이메일 구독 인증 메일이 보이지 않나요?</strong> 스팸함 또는
            프로모션함을 확인해 주시고, 그래도 도착하지 않았다면{" "}
            <Link href="/#subscribe">홈 구독 섹션</Link>에서 다시 신청하거나{" "}
            <a href={`mailto:${app.supportEmail}`}>{app.supportEmail}</a>로
            알려주세요.
          </li>
          <li>
            <strong>모바일 앱에서 화면이 로드되지 않나요?</strong> 네트워크
            연결 상태를 확인한 뒤 앱을 최신 버전으로 업데이트하고 다시 실행해
            주세요. 오프라인 상태에서 네트워크가 복구되면 화면이 자동으로
            갱신됩니다.
          </li>
          <li>
            <strong>RSS 리더로 구독하고 싶으신가요?</strong>{" "}
            <a href="/rss.xml">/rss.xml</a> 피드 주소를 RSS 리더에 등록하시면
            발행되는 시그널을 바로 받아보실 수 있습니다.
          </li>
          <li>
            <strong>출처 정정 및 저작권 문의:</strong> 원문 링크 수정이나 삭제
            요청은 해당 브리핑 URL과 함께{" "}
            <a href={`mailto:${app.supportEmail}`}>{app.supportEmail}</a>로
            보내주시면 신속히 반영합니다.
          </li>
        </ul>

        <div className="mt-6 flex flex-wrap gap-3 text-xs font-semibold">
          <a
            href="/rss.xml"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 !no-underline"
          >
            <Rss className="h-3.5 w-3.5 text-amber-500" />
            <span>RSS 피드</span>
          </a>
          <Link
            href="/privacy"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 !no-underline"
          >
            <MessageSquareWarning className="h-3.5 w-3.5 text-cyan-500" />
            <span>개인정보처리방침</span>
          </Link>
        </div>
      </section>

      <section
        id="en"
        aria-label="Support (English)"
        className="obs-panel editorial-prose rounded-3xl p-6 sm:p-9"
      >
        <h2 className="!mt-0">Support &amp; Contact (English)</h2>
        <p>
          Need help with <strong>{app.name}</strong>, want to report an app bug,
          correct a source link, or request data deletion? Reach out anytime.
        </p>
        <ul>
          <li>
            <strong>Support Email:</strong>{" "}
            <a href={`mailto:${app.supportEmail}`}>{app.supportEmail}</a>
          </li>
          <li>
            <strong>Operator:</strong> {app.makerName}
          </li>
          <li>
            <strong>Response Time:</strong> Typically within 1–3 business days.
          </li>
          <li>
            <strong>Data &amp; Unsubscribe:</strong> See our{" "}
            <Link href={compliance.accountDeletePath}>
              Unsubscribe &amp; Data Deletion Guide
            </Link>
            .
          </li>
        </ul>
      </section>
    </LegalPageShell>
  );
}
