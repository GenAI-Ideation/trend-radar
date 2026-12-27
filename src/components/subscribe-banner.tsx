"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Mail,
  Rss,
  Send,
  Sparkles,
} from "lucide-react";
import type { SubscriberCadence } from "@/db/schema";
import { getNativeShell, trackMonetizeEvent } from "@/lib/monetize";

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
        setFeedback({
          kind: "error",
          text: data.error || "구독 신청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        });
        return;
      }

      setFeedback({
        kind: "success",
        text: data.message || "구독 신청이 접수되었습니다. 메일함을 확인해 주세요.",
      });
      setEmail("");
      void getNativeShell().haptic("success");
      trackMonetizeEvent("core_action", {
        actionName: "newsletter_subscribe",
        screen: "home",
      });
    } catch {
      setFeedback({
        kind: "error",
        text: "네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="subscribe"
      aria-label="브리핑 자동 구독"
      className="obs-panel-strong relative scroll-mt-24 overflow-hidden rounded-3xl p-6 sm:p-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-emerald-400/60"
      />

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-center">
        {/* Left Copy */}
        <div className="space-y-3 lg:col-span-5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
            <Sparkles className="h-3 w-3" />
            <span>자동 브리핑 구독</span>
          </div>

          <h2 className="break-keep text-xl font-bold leading-snug tracking-tight text-[var(--ink-primary)] sm:text-2xl">
            새 AI · 기술 브리핑을 메일과 텔레그램으로 바로 받아보세요
          </h2>

          <p className="break-keep text-sm leading-relaxed text-[var(--ink-secondary)]">
            핵심 포인트 3줄과 TOP 시그널만 간결하게 정리해 보냅니다. 원클릭으로 언제든 수신거부할 수 있습니다.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {telegramUrl && (
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3.5 py-2 text-xs font-semibold text-sky-700 transition-colors hover:border-sky-400 hover:bg-sky-500/15 dark:text-sky-300"
              >
                <Send className="h-3.5 w-3.5" />
                <span>텔레그램 채널 구독</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
            <a
              href="/rss.xml"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 font-mono text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-amber-400/50 hover:text-[var(--ink-primary)]"
            >
              <Rss className="h-3.5 w-3.5 text-amber-500" />
              <span>RSS 피드</span>
            </a>
          </div>
        </div>

        {/* Right Interactive Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5 lg:col-span-7">
          {/* Cadence selector */}
          <div
            role="radiogroup"
            aria-label="수신 주기 선택"
            className="grid grid-cols-1 gap-2 sm:grid-cols-2"
          >
            <button
              type="button"
              role="radio"
              aria-checked={cadence === "daily_morning"}
              onClick={() => setCadence("daily_morning")}
              className={`rounded-2xl border px-4 py-3 text-left transition-all ${
                cadence === "daily_morning"
                  ? "border-cyan-400/60 bg-cyan-500/12 text-[var(--ink-primary)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:border-cyan-400/35"
              }`}
            >
              <p className="text-xs font-bold">매일 아침 1회 (추천)</p>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                오전 첫 브리핑만 하루 1통으로 요약 수신
              </p>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={cadence === "every_edition"}
              onClick={() => setCadence("every_edition")}
              className={`rounded-2xl border px-4 py-3 text-left transition-all ${
                cadence === "every_edition"
                  ? "border-cyan-400/60 bg-cyan-500/12 text-[var(--ink-primary)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:border-cyan-400/35"
              }`}
            >
              <p className="text-xs font-bold">새 회차 발행마다</p>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                새 브리핑이 발행될 때마다 실시간 알림
              </p>
            </button>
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

          {/* Email input + submit */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="구독할 이메일 주소"
                className="h-11 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] pr-4 pl-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 px-5 text-sm font-bold text-slate-950 shadow-[0_10px_28px_-12px_rgba(34,211,238,0.7)] transition-all hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>{submitting ? "신청 중..." : "이메일 구독"}</span>
            </button>
          </div>

          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                feedback.kind === "success"
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300"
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
