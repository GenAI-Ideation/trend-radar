import type { Metadata } from "next";
import Link from "next/link";
import { MailMinus, Smartphone, ShieldAlert } from "lucide-react";
import { LegalPageShell } from "@/components/legal-page-shell";
import { monetizeConfig } from "@/lib/monetize";

export const metadata: Metadata = {
  title: "구독 해지 · 데이터 삭제 안내",
  description:
    "TREND RADAR 이메일 뉴스레터 구독 해지, 이메일 데이터 영구 삭제 및 모바일 앱 로컬 데이터 제거 방법 안내.",
  alternates: {
    canonical: "/account-delete",
  },
};

export default function AccountDeletePage() {
  const { app } = monetizeConfig;

  return (
    <LegalPageShell
      title="구독 해지 · 데이터 삭제 안내"
      subtitle="TREND RADAR는 별도의 회원 계정을 생성하지 않습니다. 이메일 뉴스레터 구독 해지 및 모든 데이터 삭제 절차를 아래에서 안내합니다."
      activePath="/account-delete"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="obs-panel rounded-2xl p-5">
          <MailMinus className="h-5 w-5 text-cyan-500 dark:text-cyan-300" />
          <h2 className="mt-3 text-sm font-bold text-[var(--ink-primary)]">
            원클릭 수신거부
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            수신한 브리핑 이메일 하단의 &ldquo;수신거부&rdquo; 링크를 누르면
            즉시 발송이 중단됩니다.
          </p>
        </div>

        <div className="obs-panel rounded-2xl p-5">
          <ShieldAlert className="h-5 w-5 text-amber-500 dark:text-amber-400" />
          <h2 className="mt-3 text-sm font-bold text-[var(--ink-primary)]">
            이메일 영구 삭제
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            DB에서 이메일 주소 자체의 완전 삭제를 원하시면 메일로 요청 시 7일
            이내 영구 파기합니다.
          </p>
        </div>

        <div className="obs-panel rounded-2xl p-5">
          <Smartphone className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />
          <h2 className="mt-3 text-sm font-bold text-[var(--ink-primary)]">
            앱 로컬 데이터
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            별도 회원 계정이 없어 앱을 삭제하면 기기 내 로컬 설정 데이터가 즉시
            모두 제거됩니다.
          </p>
        </div>
      </div>

      <section
        id="ko"
        aria-label="구독 해지 및 데이터 삭제 안내 (한국어)"
        className="obs-panel editorial-prose rounded-3xl p-6 sm:p-9"
      >
        <h2 className="!mt-0">계정 · 이메일 구독 해지 및 데이터 삭제 (한국어)</h2>
        <p>
          <strong>{app.name}</strong>은 별도의 회원 계정(아이디·비밀번호)을
          생성하거나 저장하지 않는 공개 브리핑 서비스입니다. 이용자가 직접
          신청한 이메일 뉴스레터 구독 정보와 기기 로컬 설정은 아래 방법으로
          언제든 삭제할 수 있습니다.
        </p>

        <h3>1. 이메일 뉴스레터 즉시 수신거부</h3>
        <ol>
          <li>
            수신하신 {app.name} 브리핑 이메일 하단의{" "}
            <strong>수신거부(Unsubscribe)</strong> 링크를 클릭합니다.
          </li>
          <li>
            전용 수신거부 페이지에서 즉시 해지가 처리되며 이후 브리핑 메일이
            발송되지 않습니다.
          </li>
        </ol>

        <h3>2. 저장된 이메일 데이터 영구 삭제 요청</h3>
        <ol>
          <li>
            수신거부 처리뿐 아니라 데이터베이스에서 이메일 주소 레코드 자체의
            영구 삭제를 원하시는 경우, 구독한 이메일 주소로{" "}
            <a
              href={`mailto:${app.supportEmail}?subject=${encodeURIComponent(`[${app.name}] 이메일 데이터 영구 삭제 요청`)}`}
            >
              {app.supportEmail}
            </a>
            에 삭제를 요청해 주세요.
          </li>
          <li>
            본인 확인 후 <strong>최대 7일 이내</strong>에 해당 이메일 주소,
            수신 주기 설정, 토큰 등 모든 구독 관련 데이터를 영구 삭제하고 회신해
            드립니다.
          </li>
        </ol>

        <h3>3. 웹 브라우저 · 모바일 앱 로컬 데이터 및 광고 식별자</h3>
        <ul>
          <li>
            <strong>웹 브라우저:</strong> 브라우저 사이트 데이터(localStorage)를
            삭제하면 테마 설정(<code>trend-radar-theme</code>)이 즉시
            초기화됩니다.
          </li>
          <li>
            <strong>iOS / Android 앱:</strong> 기기에서 앱을 삭제하면 모든
            로컬 캐시와 설정이 즉시 제거됩니다.
          </li>
          <li>
            <strong>광고 식별자 관리:</strong> iOS 설정 &gt; 개인정보 보호 및
            보안 &gt; 추적 또는 Android 설정 &gt; Google &gt; 광고 메뉴에서 광고
            ID를 재설정하거나 삭제할 수 있습니다.
          </li>
        </ul>

        <p>
          추가 문의 사항은{" "}
          <Link href="/support">고객지원 페이지</Link> 또는{" "}
          <a href={`mailto:${app.supportEmail}`}>{app.supportEmail}</a>로
          연락해 주세요.
        </p>
      </section>

      <section
        id="en"
        aria-label="Account & Data Deletion (English)"
        className="obs-panel editorial-prose rounded-3xl p-6 sm:p-9"
      >
        <h2 className="!mt-0">Account, Subscription &amp; Data Deletion (English)</h2>
        <p>
          <strong>{app.name}</strong> does not create or require user accounts.
          All core briefings are accessible without sign-in.
        </p>

        <h3>1. Newsletter Unsubscribe &amp; Permanent Email Deletion</h3>
        <ol>
          <li>
            Click the one-click <strong>Unsubscribe</strong> link at the bottom
            of any {app.name} briefing email to stop delivery immediately.
          </li>
          <li>
            To permanently erase your email address record from our database,
            send a request from your subscribed email address to{" "}
            <a
              href={`mailto:${app.supportEmail}?subject=${encodeURIComponent(`[${app.name}] Data Deletion Request`)}`}
            >
              {app.supportEmail}
            </a>
            . Verified requests are completed within <strong>7 days</strong>.
          </li>
        </ol>

        <h3>2. App &amp; Device Data</h3>
        <ul>
          <li>
            Local UI preferences are stored only on your device and removed
            immediately when you clear browser storage or uninstall the mobile
            app.
          </li>
          <li>
            You can reset or limit mobile advertising identifiers (IDFA/AAID) at
            any time via iOS Privacy &amp; Security settings or Android Google
            Ads settings.
          </li>
        </ul>
      </section>
    </LegalPageShell>
  );
}
