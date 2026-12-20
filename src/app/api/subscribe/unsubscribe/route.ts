import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { metric } from "@vercel/functions";
import { getDb, isDatabaseConfigured } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { subscribers } from "@/db/schema";

async function unsubscribeByToken(token: string | null) {
  if (!token || !/^[a-f0-9]{32,128}$/i.test(token)) {
    return { ok: false, status: 400 as const, error: "유효하지 않은 수신거부 토큰입니다." };
  }
  if (!isDatabaseConfigured()) {
    return { ok: false, status: 503 as const, error: "데이터베이스가 설정되지 않았습니다." };
  }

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
    .where(eq(subscribers.unsubscribeToken, token))
    .returning({ id: subscribers.id, email: subscribers.email });

  if (updated.length === 0) {
    return { ok: false, status: 404 as const, error: "구독 정보를 찾을 수 없습니다." };
  }

  return { ok: true, status: 200 as const };
}

/** RFC 8058 One-Click Unsubscribe handler for Gmail / Apple Mail */
export async function POST(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  const result = await unsubscribeByToken(token);
  metric("subscribe.unsubscribe", 1, {
    method: "POST",
    outcome: result.ok ? "success" : "failed",
  });
  return NextResponse.json(
    result.ok ? { ok: true, unsubscribed: true } : { ok: false, error: result.error },
    { status: result.status }
  );
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  const url = new URL("/subscribe/unsubscribe", request.nextUrl.origin);
  if (token) {
    url.searchParams.set("token", token);
  }
  return NextResponse.redirect(url, 302);
}
