import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { getDb, isDatabaseConfigured } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { subscribers } from "@/db/schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "이메일 수신거부",
};

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const cleanToken = typeof token === "string" ? token.trim() : "";

  let done = false;
  let message = "유효하지 않은 수신거부 링크입니다.";
  let detail = "이미 해지되었거나 링크가 손상되었을 수 있습니다.";

  if (cleanToken && /^[a-f0-9]{32,128}$/i.test(cleanToken) && isDatabaseConfigured()) {
    try {
      await ensureSchema();
      const db = getDb();
      const now = new Date();
      const updated = await db
        .update(subscribers)
        .set({
          status: "unsubscribed",
          unsubscribedAt: now,
          updatedAt: now,
        })
        .where(eq(subscribers.unsubscribeToken, cleanToken))
        .returning({ email: subscribers.email });

      if (updated.length > 0) {
        done = true;
        message = "수신거부가 완료되었습니다.";
        detail = `${updated[0].email} 주소로 더 이상 브리핑 메일을 보내지 않습니다. 다시 받고 싶으시면 언제든 홈에서 재구독할 수 있습니다.`;
      }
    } catch (error) {
      console.error("[/subscribe/unsubscribe] error:", error);
      message = "수신거부 처리 중 오류가 발생했습니다.";
      detail = "잠시 후 다시 시도해 주세요.";
    }
  }

  return (
    <div className="mx-auto max-w-lg py-12">
      <div className="obs-panel-strong space-y-5 rounded-3xl p-8 text-center">
        <div
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border ${
            done
              ? "border-cyan-500/35 bg-cyan-500/12 text-cyan-500"
              : "border-rose-500/35 bg-rose-500/12 text-rose-500"
          }`}
        >
          {done ? (
            <CheckCircle2 className="h-6 w-6" />
          ) : (
            <AlertCircle className="h-6 w-6" />
          )}
        </div>

        <h1 className="break-keep text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          {message}
        </h1>
        <p className="break-keep text-sm leading-relaxed text-[var(--ink-secondary)]">
          {detail}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-transform hover:scale-[1.01]"
          >
            <span>홈으로 돌아가기</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/#subscribe"
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            다시 구독하기
          </Link>
        </div>
      </div>
    </div>
  );
}
