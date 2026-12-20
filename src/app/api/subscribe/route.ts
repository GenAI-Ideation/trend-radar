import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { subscribers } from "@/db/schema";
import {
  cadenceLabel,
  sendVerificationEmail,
} from "@/lib/notifications";

const subscribeSchema = z.object({
  email: z.string().trim().toLowerCase().email("올바른 이메일 주소를 입력해 주세요.").max(254),
  cadence: z.enum(["daily_morning", "every_edition"]).default("daily_morning"),
  website: z.string().max(200).optional(),
});

function generateToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

export async function POST(request: NextRequest) {
  const startedAt = performance.now();
  let outcome = "error";

  try {
    if (!isDatabaseConfigured()) {
      outcome = "db_unconfigured";
      return NextResponse.json(
        { ok: false, error: "데이터베이스가 아직 설정되지 않았습니다." },
        { status: 503 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      outcome = "invalid_json";
      return NextResponse.json(
        { ok: false, error: "요청 형식이 올바르지 않습니다." },
        { status: 400 }
      );
    }

    const parsed = subscribeSchema.safeParse(rawBody);
    if (!parsed.success) {
      outcome = "validation_error";
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message || "이메일 형식을 확인해 주세요.",
        },
        { status: 400 }
      );
    }

    // Silent honeypot for automated form spam
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      outcome = "honeypot";
      return NextResponse.json({
        ok: true,
        status: "verification_sent",
        message: "인증 메일을 보냈습니다. 메일함을 확인해 주세요.",
      });
    }

    const { email, cadence } = parsed.data;
    await ensureSchema();
    const db = getDb();
    const now = new Date();

    const [existing] = await db
      .select()
      .from(subscribers)
      .where(eq(subscribers.email, email))
      .limit(1);

    if (existing?.status === "active") {
      if (existing.cadence !== cadence) {
        await db
          .update(subscribers)
          .set({ cadence, updatedAt: now })
          .where(eq(subscribers.id, existing.id));
        outcome = "cadence_updated";
        return NextResponse.json({
          ok: true,
          status: "updated",
          message: `구독 수신 주기를 "${cadenceLabel(cadence)}"(으)로 변경했습니다.`,
        });
      }

      outcome = "already_active";
      return NextResponse.json({
        ok: true,
        status: "already_active",
        message: `이미 "${cadenceLabel(existing.cadence)}" 기준으로 구독 중입니다.`,
      });
    }

    const verifyToken = generateToken();
    const unsubscribeToken = existing?.unsubscribeToken || generateToken();

    if (existing) {
      await db
        .update(subscribers)
        .set({
          status: "pending",
          cadence,
          verifyToken,
          unsubscribedAt: null,
          updatedAt: now,
        })
        .where(eq(subscribers.id, existing.id));
    } else {
      await db.insert(subscribers).values({
        email,
        status: "pending",
        cadence,
        verifyToken,
        unsubscribeToken,
        createdAt: now,
        updatedAt: now,
      });
    }

    const origin = request.nextUrl.origin;
    const mailResult = await sendVerificationEmail({
      email,
      cadence,
      verifyToken,
      origin,
    });

    if (mailResult.sent) {
      outcome = "verification_sent";
      return NextResponse.json({
        ok: true,
        status: "verification_sent",
        message:
          "인증 메일을 보냈습니다. 메일함에서 인증 링크를 누르면 구독이 완료됩니다.",
      });
    }

    if (mailResult.reason === "not_configured") {
      outcome = "queued_unconfigured";
      return NextResponse.json({
        ok: true,
        status: "queued_unconfigured",
        message:
          "이메일 신청이 저장되었습니다. 발송 서버(Resend) 키가 연결되면 인증 메일이 발송됩니다.",
      });
    }

    outcome = "mail_failed";
    return NextResponse.json(
      {
        ok: false,
        error:
          "인증 메일 발송에 실패했습니다. 잠시 후 다시 시도하거나 발신 도메인 설정을 확인해 주세요.",
      },
      { status: 502 }
    );
  } catch (error) {
    outcome = "error";
    console.error("[POST /api/subscribe] unexpected error:", error);
    return NextResponse.json(
      { ok: false, error: "구독 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  } finally {
    metric("subscribe.request", 1, { outcome });
    metric("subscribe.duration_ms", Math.round(performance.now() - startedAt), {
      outcome,
    });
  }
}
