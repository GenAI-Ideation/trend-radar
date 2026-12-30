"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, CheckCircle2, Mail, Rss, Send } from "lucide-react";
import type { SubscriberCadence } from "@/db/schema";
import { getNativeShell, trackMonetizeEvent } from "@/lib/monetize";
import { useToast } from "@/components/ui/toast-provider";

interface SubscribeResponse {
  ok: boolean;
  status?: string;
  message?: string;
  error?: string;
}

export function SubscribeBanner({
  telegramUrl,
}: {
  telegramUrl?: string | null;
}) {
  const [email, setEmail] = useState("");
  const [cadence, setCadence] = useState<SubscriberCadence>("daily_morning");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const { pushToast } = useToast();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    const trimmed = email.trim();
    if (!trimmed) {
      setFeedback({ kind: "error", text: "이메일 주소를 입력해 주세요." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmed,
          cadence,
          website,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as SubscribeResponse;
      if (!res.ok || !data.ok) {
        const msg =
          data.error ||
          "구독 신청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";
        setFeedback({ kind: "error", text: msg });
        pushToast({ title: msg, tone: "error" });
        return;
      }

      const msg =
        data.message || "구독 신청이 접수되었습니다. 메일함을 확인해 주세요.";
      setFeedback({ kind: "success", text: msg });
      pushToast({ title: "브리핑 구독 신청 완료", description: msg, tone: "success" });
      setEmail("");
      void getNativeShell().haptic("success");
      trackMonetizeEvent("core_action", {
        actionName: "newsletter_subscribe",
        screen: "home",
      });
    } catch {
      const msg = "네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.";
      setFeedback({ kind: "error", text: msg });
      pushToast({ title: msg, tone: "error" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="subscribe"
      aria-label="브리핑 자동 구독"
      className="relative scroll-mt-24 border-y border-[var(--border-hairline)] bg-[var(--bg-band)] px-4 py-8 sm:px-7 sm:py-10"
    >
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-center lg:gap-10">
        {/* Left Editorial Pitch */}
        <div className="space-y-3 lg:col-span-6">
          <p className="font-editorial text-[13.5px] font-semibold tracking-wide text-sky-700 sm:text-sm dark:text-sky-300">
            이메일 · 텔레그램 브리핑
          </p>

          <h2 className="break-keep font-display text-2xl font-extrabold leading-[1.2] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[30px]">
            매일 아침, 검증된 AI·기술 이슈만 받아보세요
          </h2>

          <p className="max-w-xl break-keep text-[15.5px] font-normal leading-[1.7] text-[var(--ink-secondary)] sm:text-[16.5px]">
            핵심 요약 3줄과 교차 검증된 대표 시그널만 보냅니다. 광고 없이 원클릭으로 언제든 해지할 수 있습니다.
          </p>

          <div className="flex flex-wrap items-center gap-5 pt-1 text-[13.5px] font-semibold sm:text-sm">
            {telegramUrl && (
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sky-700 transition-colors duration-150 hover:text-sky-600 hover:underline dark:text-sky-300 dark:hover:text-sky-200"
              >
                <Send className="h-4 w-4" />
                <span>텔레그램 채널</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            )}
            <a
              href="/rss.xml"
              className="inline-flex items-center gap-1.5 font-mono text-[var(--ink-muted)] transition-colors duration-150 hover:text-[var(--ink-primary)]"
            >
              <Rss className="h-4 w-4 text-sky-500/80 dark:text-sky-300/80" />
              <span>RSS 피드</span>
            </a>
          </div>
        </div>

        {/* Right Open Horizontal Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5 lg:col-span-6">
          {/* Segmented Cadence Control (No heavy boxed cards) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[var(--ink-muted)]">
              수신 주기
            </span>
            <div
              role="radiogroup"
              aria-label="수신 주기 선택"
              className="inline-flex items-center rounded-xl bg-[var(--bg-subtle)] p-1 text-[13.5px]"
            >
              <button
                type="button"
                role="radio"
                aria-checked={cadence === "daily_morning"}
                onClick={() => setCadence("daily_morning")}
                className={`rounded-lg px-3.5 py-2 font-semibold transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] ${
                  cadence === "daily_morning"
                    ? "bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-xs"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                }`}
              >
                매일 아침 1회
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={cadence === "every_edition"}
                onClick={() => setCadence("every_edition")}
                className={`rounded-lg px-3.5 py-2 font-semibold transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.97] ${
                  cadence === "every_edition"
                    ? "bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-xs"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                }`}
              >
                회차 발행마다
              </button>
            </div>
          </div>

          {/* Honeypot field for bots */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            aria-hidden="true"
            className="hidden"
          />

          {/* Single-row Email Input + Solid High-Contrast Submit */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Mail className="pointer-events-none absolute top-1/2 left-4 h-4.5 w-4.5 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="구독할 이메일 주소"
                className="h-12 w-full rounded-xl border border-[var(--border-hairline-strong)] bg-[var(--bg-elevated)] pr-4 pl-11 text-[15px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors duration-150 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/25"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-[var(--ink-primary)] px-6 text-[15px] font-bold text-[var(--bg-void)] transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:opacity-90 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "신청 중..." : "무료 구독"}
            </button>
          </div>

          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2 pt-1 text-[13.5px] leading-relaxed ${
                feedback.kind === "success"
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-rose-700 dark:text-rose-300"
              }`}
            >
              {feedback.kind === "success" && (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
