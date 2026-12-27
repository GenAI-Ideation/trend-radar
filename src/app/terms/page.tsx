import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal-page-shell";
import { monetizeConfig } from "@/lib/monetize";

export const metadata: Metadata = {
  title: "이용약관",
  description:
    "TREND RADAR AI · 기술 트렌드 브리핑 서비스의 이용 조건, 콘텐츠 성격, 광고 및 면책 안내.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsPage() {
  const { app, compliance } = monetizeConfig;

  return (
    <LegalPageShell
      title="이용약관"
      subtitle="TREND RADAR 웹 및 모바일 앱 이용 조건, 브리핑 콘텐츠 안내, 광고 게재 및 금지 행위를 규정합니다."
      activePath="/terms"
    >
      <section
        id="ko"
        aria-label="이용약관 (한국어)"
        className="obs-panel editorial-prose rounded-3xl p-6 sm:p-9"
      >
        <h2 className="!mt-0">이용약관 (한국어)</h2>
        <p>
          본 약관은 <strong>{app.makerName}</strong>이 제공하는{" "}
          <strong>{app.name}</strong> 웹 서비스 및 모바일 앱의 이용 조건과
          절차를 규정합니다.
        </p>

        <h3>1. 서비스의 내용 및 변경</h3>
        <p>
          {app.name}은 GeekNews, Hacker News, Reddit, 아카라이브, X, Threads 등
          공개 기술 커뮤니티의 소식을 수집·요약해 한국어 브리핑, 실험실 리포트,
          RSS 및 이메일 뉴스레터 형태로 제공합니다. 운영자는 품질 개선을 위해
          기능이나 발행 주기를 수시로 조정할 수 있습니다.
        </p>

        <h3>2. 콘텐츠의 성격 및 저작권</h3>
        <ul>
          <li>
            각 시그널에 연결된 외부 원문 및 커뮤니티 토론의 저작권은 원작성자와
            해당 플랫폼에 있으며, 본 서비스는 요약·해설과 함께 출처 링크를
            명시합니다.
          </li>
          <li>
            브리핑과 실험실 분석은 정보 제공 및 기술 동향 파악 목적이며, 투자·법률·의료
            등 전문적 자문을 구성하지 않습니다.
          </li>
        </ul>

        <h3>3. 무료 제공 및 광고 게재</h3>
        <ul>
          <li>현재 모든 브리핑 및 핵심 열람 기능은 무료로 제공됩니다.</li>
          <li>
            서비스 운영을 위해 웹(Google AdSense) 및 모바일 앱(Google AdMob)
            화면에 광고가 표시될 수 있습니다.
          </li>
        </ul>

        <h3>4. 금지 행위</h3>
        <p>
          자동화 도구를 이용한 과도한 트래픽 유발, 광고 부정 클릭(무효 트래픽),
          허가되지 않은 API 오남용, 서비스 역공학 및 타인의 권리를 침해하는
          행위는 금지됩니다.
        </p>

        <h3>5. 면책 및 문의</h3>
        <p>
          천재지변, 외부 플랫폼 장애 또는 불가항력으로 인한 서비스 지연·중단에
          대해 운영자는 법령이 허용하는 범위 내에서 책임을 제한합니다. 약관 관련
          문의는 <a href={`mailto:${app.supportEmail}`}>{app.supportEmail}</a>{" "}
          또는 <Link href="/support">고객지원 페이지</Link>로 연락해 주세요.
        </p>
      </section>

      <section
        id="en"
        aria-label="Terms of Service (English)"
        className="obs-panel editorial-prose rounded-3xl p-6 sm:p-9"
      >
        <h2 className="!mt-0">Terms of Service (English)</h2>
        <p>
          These Terms govern your access to and use of{" "}
          <strong>{app.name}</strong> provided by{" "}
          <strong>{app.makerName}</strong> (effective{" "}
          {compliance.privacyEffectiveDate}).
        </p>

        <h3>1. Editorial Content &amp; Sources</h3>
        <p>
          {app.name} curates and summarizes public AI and technology discussions
          with direct links to original sources. Content is provided for
          informational purposes only and does not constitute financial, legal,
          or professional advice.
        </p>

        <h3>2. Free Access &amp; Advertising</h3>
        <ul>
          <li>Core briefings and lab reports are currently provided free of charge.</li>
          <li>
            The Service may display advertisements powered by Google AdSense
            (web) and Google AdMob (mobile apps) to support operations.
          </li>
        </ul>

        <h3>3. Acceptable Use</h3>
        <p>
          You agree not to generate invalid ad traffic or clicks, scrape or
          overload APIs abusively, reverse engineer protected components, or use
          the Service in violation of applicable laws.
        </p>

        <h3>4. Contact</h3>
        <p>
          For questions regarding these Terms, email{" "}
          <a href={`mailto:${app.supportEmail}`}>{app.supportEmail}</a>.
        </p>
      </section>
    </LegalPageShell>
  );
}
