import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal-page-shell";
import { monetizeConfig } from "@/lib/monetize";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description:
    "TREND RADAR의 개인정보 처리, 이메일 뉴스레터 구독, Google AdSense·AdMob 광고, Apple ATT 및 Google UMP 동의 정책 안내.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  const { app, compliance } = monetizeConfig;

  return (
    <LegalPageShell
      title="개인정보처리방침"
      subtitle="TREND RADAR 웹 서비스 및 모바일 앱에서 수집·처리하는 정보, 이메일 뉴스레터, 광고(AdSense·AdMob) 및 이용자 권리를 투명하게 안내합니다."
      activePath="/privacy"
    >
      <section
        id="ko"
        aria-label="개인정보처리방침 (한국어)"
        className="obs-panel editorial-prose rounded-3xl p-6 sm:p-9"
      >
        <h2 className="!mt-0">개인정보처리방침 (한국어)</h2>
        <p>
          <strong>{app.makerName}</strong>(이하 &ldquo;운영자&rdquo;)은{" "}
          <strong>{app.name}</strong> 웹 서비스 및 모바일 앱(이하
          &ldquo;서비스&rdquo;) 이용자의 개인정보를 중요하게 생각하며,
          개인정보 보호법 및 Apple App Store · Google Play 정책을 준수합니다.
        </p>

        <h3>1. 수집하는 정보 및 이용 목적</h3>
        <p>
          본 서비스는 별도의 회원가입이나 로그인 없이 모든 AI · 기술 트렌드
          브리핑과 실험실 리포트를 무료로 열람할 수 있습니다. 다만 아래 기능을
          이용하는 경우 최소한의 정보가 처리됩니다.
        </p>
        <ul>
          <li>
            <strong>이메일 뉴스레터 구독:</strong> 이용자가 직접 입력한
            이메일 주소, 수신 주기 설정(매일 아침 1회 / 새 회차 발행마다),
            인증·수신거부 토큰 및 발송 상태. 수집된 이메일은 브리핑 발송(Resend
            이메일 발송 인프라 이용) 및 구독 관리 목적에만 사용됩니다.
          </li>
          <li>
            <strong>외부 채널(텔레그램 · RSS):</strong> 텔레그램 채널 링크를
            통해 구독하는 경우 텔레그램의 개인정보처리방침이 적용되며, 운영자는
            이용자의 텔레그램 개인 식별 정보를 별도 저장하지 않습니다.
          </li>
          <li>
            <strong>로컬 환경설정:</strong> 다크/라이트 테마 선택값 등 UI
            환경설정은 이용자 기기의 브라우저 저장소(localStorage)에만
            보관됩니다.
          </li>
          <li>
            <strong>서비스 안정성 및 익명 분석:</strong> 선택적으로 활성화된
            Google Analytics 4(GA4) 또는 호스팅 런타임 지표를 통해 익명화된
            화면 조회, 핵심 기능 사용 이벤트, 오류 진단 정보가 수집될 수
            있습니다.
          </li>
        </ul>

        <h3>2. 광고 게재 (Google AdSense · Google AdMob), Apple ATT 및 Google UMP</h3>
        <p>
          무료 브리핑 서비스의 지속적인 운영을 위해 웹에서는{" "}
          <strong>Google AdSense</strong>, iOS/Android 앱에서는{" "}
          <strong>Google AdMob</strong> 광고가 제공될 수 있습니다. 광고 제공·부정
          클릭 방지·성과 측정을 위해 Google 및 제휴 광고 파트너는 쿠키, 기기
          광고 식별자(IDFA/AAID), IP 주소 기반 대략적 위치, 광고 노출 및 클릭
          진단 데이터를 처리할 수 있습니다.
        </p>
        <ul>
          <li>
            <strong>Apple App Tracking Transparency (ATT):</strong> iOS 앱에서는
            맞춤형 광고 제공을 위해 광고 식별자(IDFA) 접근 전 시스템 권한
            팝업으로 사전 동의를 요청합니다. 추적을 거부하더라도 모든 브리핑과
            기능을 제한 없이 이용할 수 있으며 비맞춤형 광고가 표시됩니다.
          </li>
          <li>
            <strong>Google UMP (GDPR / EEA · 영국 동의):</strong> 유럽경제지역(EEA)
            및 영국 등 관련 법령 적용 지역 이용자에게는 Google User Messaging
            Platform(UMP) 동의 화면을 제공하며, 이용자는 언제든 맞춤형 광고
            동의를 변경하거나 철회할 수 있습니다.
          </li>
          <li>
            <strong>광고 설정 관리:</strong> 웹 브라우저 쿠키 설정 또는{" "}
            <a
              href="https://adssettings.google.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google 광고 설정
            </a>
            , 기기 OS의 광고 개인화 제한 메뉴에서 맞춤형 광고를 끌 수 있습니다.
          </li>
        </ul>

        <h3>3. 보유 기간 및 구독 해지 · 데이터 삭제</h3>
        <ul>
          <li>
            이메일 구독 정보는 수신거부 또는 삭제 요청 시 즉시 발송 대상에서
            제외되며, 요청 접수 후 지체 없이(최대 7일 이내) 영구 파기됩니다.
          </li>
          <li>
            자세한 구독 해지 및 데이터 삭제 방법은{" "}
            <Link href={compliance.accountDeletePath}>
              구독 해지 · 데이터 삭제 안내
            </Link>{" "}
            페이지에서 확인하실 수 있습니다.
          </li>
        </ul>

        <h3>4. 개인정보 보호 문의처 및 시행일</h3>
        <ul>
          <li>
            운영자: <strong>{app.makerName}</strong>
          </li>
          <li>
            문의 이메일:{" "}
            <a href={`mailto:${app.supportEmail}`}>{app.supportEmail}</a>
          </li>
          <li>시행일: {compliance.privacyEffectiveDate}</li>
        </ul>
      </section>

      <section
        id="en"
        aria-label="Privacy Policy (English)"
        className="obs-panel editorial-prose rounded-3xl p-6 sm:p-9"
      >
        <h2 className="!mt-0">Privacy Policy (English)</h2>
        <p>
          <strong>{app.makerName}</strong> (&ldquo;we&rdquo;, &ldquo;our&rdquo;)
          respects your privacy when you use the <strong>{app.name}</strong> web
          service and mobile apps (the &ldquo;Service&rdquo;).
        </p>

        <h3>1. Information We Collect</h3>
        <ul>
          <li>
            <strong>No Account Required:</strong> You can browse all AI &amp;
            tech briefings and lab reports without creating a user account.
          </li>
          <li>
            <strong>Email Newsletter Subscription (Optional):</strong> If you
            subscribe, we store your email address, delivery cadence preference,
            and verification/unsubscribe tokens solely to send briefings via
            Resend and honor one-click unsubscribe requests.
          </li>
          <li>
            <strong>Local Preferences &amp; Diagnostics:</strong> UI preferences
            (such as light/dark theme) stay in local device storage. Optional
            anonymized usage analytics (Google Analytics 4) and crash/performance
            diagnostics may be processed to keep the Service reliable.
          </li>
        </ul>

        <h3>2. Advertising (Google AdSense &amp; Google AdMob), ATT &amp; UMP</h3>
        <p>
          To keep briefings free, we may display ads powered by{" "}
          <strong>Google AdSense</strong> on the web and{" "}
          <strong>Google AdMob</strong> in our iOS/Android mobile apps. Google
          and its partners may process cookies, device advertising identifiers
          (IDFA/AAID), coarse IP-based location, and ad interaction diagnostics.
        </p>
        <ul>
          <li>
            <strong>Apple App Tracking Transparency (ATT):</strong> On iOS, we
            request permission before accessing IDFA for personalized ads.
            Declining ATT still gives you full access to all briefings with
            non-personalized ads.
          </li>
          <li>
            <strong>Google UMP (EEA / UK GDPR Consent):</strong> Where required
            by law, we display Google&rsquo;s User Messaging Platform (UMP)
            consent dialog so you can manage or withdraw ad personalization
            consent at any time.
          </li>
        </ul>

        <h3>3. Your Rights &amp; Data Deletion</h3>
        <p>
          You may unsubscribe with one click from any newsletter email or
          request permanent deletion of your stored email data at any time.
          Please visit our{" "}
          <Link href={compliance.accountDeletePath}>
            Unsubscribe &amp; Data Deletion Guide
          </Link>{" "}
          or contact{" "}
          <a href={`mailto:${app.supportEmail}`}>{app.supportEmail}</a>.
        </p>

        <h3>4. Effective Date</h3>
        <p>This policy is effective as of {compliance.privacyEffectiveDate}.</p>
      </section>
    </LegalPageShell>
  );
}
