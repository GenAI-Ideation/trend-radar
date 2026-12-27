import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { monetizeConfig } from "@/lib/monetize";

interface LegalPageShellProps {
  title: string;
  subtitle: string;
  activePath: "/privacy" | "/terms" | "/support" | "/account-delete";
  children: React.ReactNode;
}

const LEGAL_LINKS: Array<{
  href: "/privacy" | "/terms" | "/support" | "/account-delete";
  label: string;
}> = [
  { href: "/privacy", label: "개인정보처리방침" },
  { href: "/terms", label: "이용약관" },
  { href: "/support", label: "고객지원" },
  { href: "/account-delete", label: "구독 해지 · 데이터 삭제" },
];

export function LegalPageShell({
  title,
  subtitle,
  activePath,
  children,
}: LegalPageShellProps) {
  const { app, compliance } = monetizeConfig;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <nav aria-label="경로" className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 hover:underline dark:text-cyan-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>오늘의 브리핑으로 돌아가기</span>
        </Link>
        <div className="flex items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
          <a href="#ko" className="hover:text-cyan-500">
            한국어
          </a>
          <span>·</span>
          <a href="#en" className="hover:text-cyan-500">
            English
          </a>
        </div>
      </nav>

      <header className="obs-panel-strong relative overflow-hidden rounded-3xl p-6 sm:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-emerald-400/60"
        />
        <div className="space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>시행일 {compliance.privacyEffectiveDate}</span>
          </div>
          <h1 className="break-keep text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
            {title}
          </h1>
          <p className="break-keep text-sm leading-relaxed text-[var(--ink-secondary)]">
            {subtitle}
          </p>
          <p className="font-mono text-xs text-[var(--ink-muted)]">
            {app.name} · {app.makerName} ·{" "}
            <a
              href={`mailto:${app.supportEmail}`}
              className="text-cyan-600 hover:underline dark:text-cyan-300"
            >
              {app.supportEmail}
            </a>
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-t border-[var(--border-hairline)] pt-5">
          {LEGAL_LINKS.map((item) => {
            const active = item.href === activePath;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-cyan-400/60 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300"
                    : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:border-cyan-400/40 hover:text-[var(--ink-primary)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </header>

      <div className="space-y-6">{children}</div>
    </div>
  );
}
