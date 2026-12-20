import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { getDb, isDatabaseConfigured } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { subscribers } from "@/db/schema";
import { cadenceLabel } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "이메일 구독 인증",
};

export default async function VerifySubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const cleanToken = typeof token === "string" ? token.trim() : "";

  let verified = false;
  let message = "유효하지 않거나 만료된 인증 링크입니다.";
  let detail = "홈 화면에서 다시 구독 신청을 진행해 주세요.";

  if (cleanToken && /^[a-f0-9]{32,128}$/i.test(cleanToken) && isDatabaseConfigured()) {
    try {
      await ensureSchema();
      const db = getDb();
      const [existing] = await db
        .select()
        .from(subscribers)
        .where(eq(subscribers.verifyToken, cleanToken))
        .limit(1);

      if (existing) {
        const now = new Date();
        if (existing.status !== "active") {
          await db
            .update(subscribers)
            .set({
              status: "active",
              verifiedAt: now,
              unsubscribedAt: null,
              updatedAt: now,
            })
            .where(eq(subscribers.id, existing.id));
        }
        verified = true;
        message = "이메일 구독이 활성화되었습니다.";
        detail = `앞으로 ${existing.email} 주소로 "${cadenceLabel(existing.cadence)}" 기준 최신 AI · 기술 브리핑을 보내드립니다.`;
      }
    } catch (error) {
      console.error("[/subscribe/verify] error:", error);
      message = "인증 처리 중 일시적인 오류가 발생했습니다.";
      detail = "잠시 후 같은 링크를 다시 열어 시도해 주세요.";
    }
  }

  return (
    <div className="mx-auto max-w-lg py-12">
      <div className="obs-panel-strong space-y-5 rounded-3xl p-8 text-center">
        <div
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border ${
            verified
              ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-500"
              : "border-rose-500/35 bg-rose-500/12 text-rose-500"
          }`}
        >
          {verified ? (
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

        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-transform hover:scale-[1.01]"
          >
            <span>오늘의 브리핑 보러 가기</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
