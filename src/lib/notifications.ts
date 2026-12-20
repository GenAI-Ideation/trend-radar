import { and, desc, eq, inArray } from "drizzle-orm";
import { metric } from "@vercel/functions";
import { getDb, isDatabaseConfigured } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import {
  briefings,
  deliveryLogs,
  subscribers,
  trendItems,
  type EditionSlot,
  type SubscriberCadence,
  type TrendCategory,
} from "@/db/schema";
import {
  CATEGORY_META,
  SITE_NAME,
  formatKoreanDate,
  getEditionSlot,
  getSiteUrl,
} from "@/lib/constants";

const RESEND_API_BASE = "https://api.resend.com";
const TELEGRAM_API_BASE = "https://api.telegram.org";
const RESEND_BATCH_SIZE = 100;

export interface NotificationBriefingPayload {
  id: string;
  slug: string;
  editionDate: string;
  editionSlot: EditionSlot;
  title: string;
  subtitle: string;
  executiveSummary: string;
  keyTakeaways: string[];
  itemCount: number;
  items: Array<{
    slug: string;
    title: string;
    oneLiner: string;
    category: TrendCategory;
    importanceScore: number;
    crossSourceCount: number;
  }>;
}

export interface DispatchResult {
  briefingSlug: string;
  email: {
    configured: boolean;
    eligible: number;
    sent: number;
    failed: number;
    skippedReason?: string;
  };
  telegram: {
    configured: boolean;
    sent: boolean;
    skippedReason?: string;
    error?: string;
  };
}

export function isEmailDeliveryConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export function getEmailFrom(): string {
  return process.env.EMAIL_FROM?.trim() || `${SITE_NAME} <onboarding@resend.dev>`;
}

export function isTelegramDeliveryConfigured(): boolean {
  return Boolean(
    process.env.TELEGRAM_BOT_TOKEN?.trim() &&
      process.env.TELEGRAM_CHANNEL_ID?.trim()
  );
}

export function getPublicTelegramUrl(): string | null {
  const explicit = process.env.NEXT_PUBLIC_TELEGRAM_URL?.trim();
  if (explicit && /^https:\/\/t\.me\/.+/.test(explicit)) {
    return explicit;
  }
  const channelId = process.env.TELEGRAM_CHANNEL_ID?.trim();
  if (channelId && channelId.startsWith("@") && channelId.length > 2) {
    return `https://t.me/${channelId.slice(1)}`;
  }
  return null;
}

export function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Matches classic `morning` slot or morning-window hourly slots (`h07`..`h12`).
 * Combined with `lastSentEditionDate !== editionDate`, `daily_morning` subscribers
 * receive at most 1 email per day even if the 08:00 run is delayed to 09:00 or 10:00.
 */
export function isMorningDeliverySlot(slot: EditionSlot): boolean {
  if (slot === "morning") return true;
  const match = /^h(\d{2})$/.exec(slot);
  if (!match) return false;
  const hour = Number(match[1]);
  return hour >= 7 && hour <= 12;
}

export function cadenceLabel(cadence: SubscriberCadence): string {
  return cadence === "every_edition" ? "새 회차 발행마다" : "매일 아침 1회";
}

export async function sendVerificationEmail(params: {
  email: string;
  cadence: SubscriberCadence;
  verifyToken: string;
  origin?: string;
}): Promise<{ sent: boolean; reason?: string; messageId?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, reason: "not_configured" };
  }

  const baseUrl = (params.origin || getSiteUrl()).replace(/\/+$/, "");
  const verifyUrl = `${baseUrl}/subscribe/verify?token=${encodeURIComponent(params.verifyToken)}`;
  const cadenceText = cadenceLabel(params.cadence);

  const html = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${SITE_NAME} 구독 인증</title>
  </head>
  <body style="margin:0;padding:0;background-color:#0b1120;color:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0b1120;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#111827;border:1px solid #1f2937;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:28px 28px 20px;border-bottom:1px solid #1f2937;">
                <div style="font-size:12px;font-weight:700;letter-spacing:0.16em;color:#22d3ee;">${SITE_NAME}</div>
                <h1 style="margin:12px 0 0;font-size:22px;line-height:1.35;color:#f8fafc;">구독 신청을 완료해 주세요</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px;">
                <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#cbd5e1;">
                  AI · 기술 트렌드 브리핑 구독 신청을 접수했습니다.<br />
                  아래 버튼을 누르면 <strong>${escapeHtml(cadenceText)}</strong> 기준으로 최신 브리핑을 받아보실 수 있습니다.
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                  <tr>
                    <td style="border-radius:10px;background-color:#22d3ee;">
                      <a href="${escapeHtml(verifyUrl)}" style="display:inline-block;padding:13px 24px;font-size:14px;font-weight:700;color:#0f172a;text-decoration:none;">
                        이메일 인증하고 구독 시작하기 →
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;">
                  본인이 신청하지 않으셨다면 이 메일을 무시하셔도 됩니다. 인증하지 않으면 메일이 발송되지 않습니다.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `${SITE_NAME} 구독 인증`,
    "",
    `선택한 수신 주기: ${cadenceText}`,
    `아래 링크를 눌러 이메일 구독을 활성화해 주세요:`,
    verifyUrl,
    "",
    "본인이 신청하지 않으셨다면 이 메일을 무시해 주세요.",
  ].join("\n");

  const res = await fetch(`${RESEND_API_BASE}/emails`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: getEmailFrom(),
      to: [params.email],
      subject: `[${SITE_NAME}] 이메일 구독을 인증해 주세요`,
      html,
      text,
    }),
    signal: AbortSignal.timeout(12_000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("[notifications] Resend verification error:", res.status, errText);
    return { sent: false, reason: `resend_http_${res.status}` };
  }

  const body = (await res.json().catch(() => ({}))) as { id?: string };
  return { sent: true, messageId: body.id };
}

export function renderBriefingEmailHtml(params: {
  briefing: NotificationBriefingPayload;
  unsubscribeToken: string;
  baseUrl: string;
}): string {
  const { briefing, unsubscribeToken, baseUrl } = params;
  const slot = getEditionSlot(briefing.editionSlot);
  const dateLabel = formatKoreanDate(briefing.editionDate);
  const briefingUrl = `${baseUrl}/briefings/${briefing.slug}`;
  const unsubscribeUrl = `${baseUrl}/subscribe/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;

  const topItems = [...briefing.items]
    .sort((a, b) => b.importanceScore - a.importanceScore)
    .slice(0, 5);

  const takeawaysHtml = briefing.keyTakeaways
    .slice(0, 3)
    .map(
      (point, idx) => `
      <tr>
        <td style="padding:0 0 10px;vertical-align:top;width:28px;font-size:13px;font-weight:700;color:#22d3ee;">0${idx + 1}</td>
        <td style="padding:0 0 10px;font-size:14px;line-height:1.65;color:#e2e8f0;">${escapeHtml(point)}</td>
      </tr>`
    )
    .join("");

  const itemsHtml = topItems
    .map((item) => {
      const catLabel = CATEGORY_META[item.category]?.label ?? item.category;
      const itemUrl = `${baseUrl}/trends/${item.slug}`;
      const crossBadge =
        item.crossSourceCount >= 2
          ? ` · <span style="color:#fbbf24;">${item.crossSourceCount}개 채널 수렴</span>`
          : "";
      return `
      <tr>
        <td style="padding:14px 0;border-top:1px solid #1f2937;">
          <div style="font-size:11px;font-weight:700;color:#94a3b8;margin-bottom:6px;">
            <span style="display:inline-block;padding:2px 7px;border-radius:6px;background-color:#164e63;color:#67e8f9;margin-right:6px;">${item.importanceScore}점</span>
            ${escapeHtml(catLabel)}${crossBadge}
          </div>
          <a href="${escapeHtml(itemUrl)}" style="display:block;font-size:16px;font-weight:700;line-height:1.4;color:#f8fafc;text-decoration:none;margin-bottom:6px;">
            ${escapeHtml(item.title)}
          </a>
          <p style="margin:0;font-size:13.5px;line-height:1.6;color:#cbd5e1;">
            ${escapeHtml(item.oneLiner)}
          </p>
        </td>
      </tr>`;
    })
    .join("");

  return `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(briefing.title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#0b1120;color:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0b1120;padding:28px 14px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background-color:#111827;border:1px solid #1f2937;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:26px 28px 22px;border-bottom:1px solid #1f2937;">
                <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;color:#22d3ee;">
                  ${SITE_NAME} · ${escapeHtml(dateLabel)} · ${escapeHtml(slot.label)}
                </div>
                <h1 style="margin:12px 0 10px;font-size:23px;line-height:1.35;color:#f8fafc;">
                  ${escapeHtml(briefing.title)}
                </h1>
                <p style="margin:0;font-size:14.5px;line-height:1.65;color:#cbd5e1;">
                  ${escapeHtml(briefing.subtitle)}
                </p>
              </td>
            </tr>

            ${
              takeawaysHtml
                ? `<tr>
              <td style="padding:22px 28px 12px;background-color:#0f172a;">
                <div style="font-size:12px;font-weight:700;color:#38bdf8;margin-bottom:12px;">핵심 포인트</div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  ${takeawaysHtml}
                </table>
              </td>
            </tr>`
                : ""
            }

            <tr>
              <td style="padding:20px 28px 8px;">
                <div style="font-size:12px;font-weight:700;color:#fbbf24;margin-bottom:8px;">주요 시그널 TOP ${topItems.length}</div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  ${itemsHtml}
                </table>
              </td>
            </tr>

            <tr>
              <td style="padding:20px 28px 28px;">
                <table role="presentation" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="border-radius:10px;background-color:#22d3ee;">
                      <a href="${escapeHtml(briefingUrl)}" style="display:inline-block;padding:13px 22px;font-size:14px;font-weight:700;color:#0f172a;text-decoration:none;">
                        전체 브리핑 읽기 (${briefing.itemCount}건) →
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td style="padding:18px 28px;border-top:1px solid #1f2937;background-color:#0b1120;font-size:12px;line-height:1.6;color:#64748b;">
                이 메일은 ${SITE_NAME} 이메일 구독을 신청하신 분들께 자동 발송됩니다.<br />
                <a href="${escapeHtml(baseUrl)}" style="color:#38bdf8;text-decoration:none;">웹에서 보기</a>
                &nbsp;·&nbsp;
                <a href="${escapeHtml(unsubscribeUrl)}" style="color:#94a3b8;text-decoration:underline;">수신거부</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function renderBriefingEmailText(params: {
  briefing: NotificationBriefingPayload;
  unsubscribeToken: string;
  baseUrl: string;
}): string {
  const { briefing, unsubscribeToken, baseUrl } = params;
  const slot = getEditionSlot(briefing.editionSlot);
  const briefingUrl = `${baseUrl}/briefings/${briefing.slug}`;
  const unsubscribeUrl = `${baseUrl}/subscribe/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
  const topItems = [...briefing.items]
    .sort((a, b) => b.importanceScore - a.importanceScore)
    .slice(0, 5);

  const lines = [
    `[${SITE_NAME}] ${formatKoreanDate(briefing.editionDate)} · ${slot.label}`,
    briefing.title,
    "",
    briefing.subtitle,
    "",
    "== 핵심 포인트 ==",
    ...briefing.keyTakeaways.slice(0, 3).map((t, i) => `${i + 1}. ${t}`),
    "",
    `== 주요 시그널 TOP ${topItems.length} ==`,
    ...topItems.flatMap((item) => [
      `[${item.importanceScore}점] ${item.title}`,
      `${item.oneLiner}`,
      `${baseUrl}/trends/${item.slug}`,
      "",
    ]),
    `전체 브리핑 (${briefing.itemCount}건): ${briefingUrl}`,
    `수신거부: ${unsubscribeUrl}`,
  ];
  return lines.join("\n");
}

export function renderTelegramBriefingHtml(
  briefing: NotificationBriefingPayload,
  baseUrl: string
): string {
  const slot = getEditionSlot(briefing.editionSlot);
  const briefingUrl = `${baseUrl}/briefings/${briefing.slug}`;
  const topItems = [...briefing.items]
    .sort((a, b) => b.importanceScore - a.importanceScore)
    .slice(0, 5);

  const takeaways = briefing.keyTakeaways
    .slice(0, 3)
    .map((point, idx) => `${idx + 1}. ${escapeHtml(point)}`)
    .join("\n");

  const signals = topItems
    .map(
      (item) =>
        `• <b>[${item.importanceScore}]</b> <a href="${escapeHtml(`${baseUrl}/trends/${item.slug}`)}">${escapeHtml(item.title)}</a>`
    )
    .join("\n");

  const message = [
    `📡 <b>${SITE_NAME} · ${escapeHtml(briefing.editionDate)} ${escapeHtml(slot.shortLabel)}</b>`,
    "",
    `<b>${escapeHtml(briefing.title)}</b>`,
    "",
    takeaways ? `<b>핵심 포인트</b>\n${takeaways}\n` : "",
    `<b>주요 시그널</b>\n${signals}`,
    "",
    `👉 <a href="${escapeHtml(briefingUrl)}">전체 브리핑 읽기 (${briefing.itemCount}건)</a>`,
  ]
    .filter(Boolean)
    .join("\n");

  return message.length > 3900 ? `${message.slice(0, 3890)}…` : message;
}

export async function dispatchBriefingNotifications(
  briefing: NotificationBriefingPayload,
  options?: { baseUrl?: string; ignoreCadence?: boolean }
): Promise<DispatchResult> {
  const baseUrl = (options?.baseUrl || getSiteUrl()).replace(/\/+$/, "");
  const result: DispatchResult = {
    briefingSlug: briefing.slug,
    email: {
      configured: isEmailDeliveryConfigured(),
      eligible: 0,
      sent: 0,
      failed: 0,
    },
    telegram: {
      configured: isTelegramDeliveryConfigured(),
      sent: false,
    },
  };

  if (!isDatabaseConfigured()) {
    result.email.skippedReason = "db_unconfigured";
    result.telegram.skippedReason = "db_unconfigured";
    return result;
  }

  await ensureSchema();
  const db = getDb();

  // 1) Telegram channel broadcast (idempotent per briefing + channel)
  if (result.telegram.configured) {
    const botToken = process.env.TELEGRAM_BOT_TOKEN!.trim();
    const channelId = process.env.TELEGRAM_CHANNEL_ID!.trim();

    const [alreadySentTg] = await db
      .select({ status: deliveryLogs.status })
      .from(deliveryLogs)
      .where(
        and(
          eq(deliveryLogs.briefingId, briefing.id),
          eq(deliveryLogs.channel, "telegram"),
          eq(deliveryLogs.recipientKey, channelId)
        )
      )
      .limit(1);

    if (alreadySentTg?.status === "sent") {
      result.telegram.skippedReason = "already_sent";
    } else {
      try {
        const text = renderTelegramBriefingHtml(briefing, baseUrl);
        const tgRes = await fetch(`${TELEGRAM_API_BASE}/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: channelId,
            text,
            parse_mode: "HTML",
            disable_web_page_preview: false,
          }),
          signal: AbortSignal.timeout(12_000),
        });

        const tgBody = (await tgRes.json().catch(() => ({}))) as {
          ok?: boolean;
          result?: { message_id?: number };
          description?: string;
        };

        if (tgRes.ok && tgBody.ok) {
          result.telegram.sent = true;
          await db
            .insert(deliveryLogs)
            .values({
              briefingId: briefing.id,
              channel: "telegram",
              recipientKey: channelId,
              status: "sent",
              providerMessageId: tgBody.result?.message_id
                ? String(tgBody.result.message_id)
                : null,
            })
            .onConflictDoUpdate({
              target: [
                deliveryLogs.briefingId,
                deliveryLogs.channel,
                deliveryLogs.recipientKey,
              ],
              set: {
                status: "sent",
                providerMessageId: tgBody.result?.message_id
                  ? String(tgBody.result.message_id)
                  : null,
                errorMessage: null,
              },
            });
          metric("notifications.dispatch", 1, {
            channel: "telegram",
            outcome: "sent",
          });
        } else {
          const errMsg = tgBody.description || `HTTP ${tgRes.status}`;
          result.telegram.error = errMsg;
          await db
            .insert(deliveryLogs)
            .values({
              briefingId: briefing.id,
              channel: "telegram",
              recipientKey: channelId,
              status: "failed",
              errorMessage: errMsg.slice(0, 500),
            })
            .onConflictDoUpdate({
              target: [
                deliveryLogs.briefingId,
                deliveryLogs.channel,
                deliveryLogs.recipientKey,
              ],
              set: {
                status: "failed",
                errorMessage: errMsg.slice(0, 500),
              },
            });
          metric("notifications.dispatch", 1, {
            channel: "telegram",
            outcome: "failed",
          });
        }
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        result.telegram.error = errMsg;
        metric("notifications.dispatch", 1, {
          channel: "telegram",
          outcome: "error",
        });
      }
    }
  } else {
    result.telegram.skippedReason = "not_configured";
  }

  // 2) Resend email dispatch (batched, cadence-aware, idempotent)
  if (!result.email.configured) {
    result.email.skippedReason = "not_configured";
    return result;
  }

  const resendApiKey = process.env.RESEND_API_KEY!.trim();
  const activeSubscribers = await db
    .select()
    .from(subscribers)
    .where(eq(subscribers.status, "active"));

  if (activeSubscribers.length === 0) {
    result.email.skippedReason = "no_active_subscribers";
    return result;
  }

  const existingEmailLogs = await db
    .select({
      recipientKey: deliveryLogs.recipientKey,
      status: deliveryLogs.status,
    })
    .from(deliveryLogs)
    .where(
      and(
        eq(deliveryLogs.briefingId, briefing.id),
        eq(deliveryLogs.channel, "email")
      )
    );

  const alreadySentIds = new Set(
    existingEmailLogs
      .filter((row) => row.status === "sent")
      .map((row) => row.recipientKey)
  );

  const morningSlot = isMorningDeliverySlot(briefing.editionSlot);
  const eligible = activeSubscribers.filter((sub) => {
    if (alreadySentIds.has(sub.id)) return false;
    if (options?.ignoreCadence || sub.cadence === "every_edition") return true;
    return morningSlot && sub.lastSentEditionDate !== briefing.editionDate;
  });

  result.email.eligible = eligible.length;
  if (eligible.length === 0) {
    result.email.skippedReason = "no_eligible_subscribers_for_slot";
    return result;
  }

  const slot = getEditionSlot(briefing.editionSlot);
  const subject = `[${SITE_NAME}] ${briefing.title}`;
  const from = getEmailFrom();

  for (let start = 0; start < eligible.length; start += RESEND_BATCH_SIZE) {
    const batch = eligible.slice(start, start + RESEND_BATCH_SIZE);
    const batchIdx = Math.floor(start / RESEND_BATCH_SIZE);

    const payload = batch.map((sub) => {
      const oneClickUrl = `${baseUrl}/api/subscribe/unsubscribe?token=${encodeURIComponent(sub.unsubscribeToken)}`;
      return {
        from,
        to: [sub.email],
        subject,
        html: renderBriefingEmailHtml({
          briefing,
          unsubscribeToken: sub.unsubscribeToken,
          baseUrl,
        }),
        text: renderBriefingEmailText({
          briefing,
          unsubscribeToken: sub.unsubscribeToken,
          baseUrl,
        }),
        headers: {
          "List-Unsubscribe": `<${oneClickUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          "X-Trend-Radar-Edition": `${briefing.editionDate}-${slot.code}`,
        },
      };
    });

    try {
      const res = await fetch(`${RESEND_API_BASE}/emails/batch`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `briefing-${briefing.id}-batch-${batchIdx}`,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(20_000),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => `HTTP ${res.status}`);
        result.email.failed += batch.length;
        await db
          .insert(deliveryLogs)
          .values(
            batch.map((sub) => ({
              briefingId: briefing.id,
              channel: "email" as const,
              recipientKey: sub.id,
              status: "failed" as const,
              errorMessage: errText.slice(0, 500),
            }))
          )
          .onConflictDoNothing();
        metric("notifications.dispatch", batch.length, {
          channel: "email",
          outcome: "failed",
        });
        continue;
      }

      const body = (await res.json().catch(() => ({}))) as {
        data?: Array<{ id?: string }>;
      };
      const ids = Array.isArray(body.data) ? body.data : [];

      result.email.sent += batch.length;

      await Promise.all([
        db
          .insert(deliveryLogs)
          .values(
            batch.map((sub, i) => ({
              briefingId: briefing.id,
              channel: "email" as const,
              recipientKey: sub.id,
              status: "sent" as const,
              providerMessageId: ids[i]?.id ?? null,
            }))
          )
          .onConflictDoUpdate({
            target: [
              deliveryLogs.briefingId,
              deliveryLogs.channel,
              deliveryLogs.recipientKey,
            ],
            set: {
              status: "sent",
              errorMessage: null,
            },
          }),
        db
          .update(subscribers)
          .set({
            lastSentEditionDate: briefing.editionDate,
            updatedAt: new Date(),
          })
          .where(
            inArray(
              subscribers.id,
              batch.map((sub) => sub.id)
            )
          ),
      ]);

      metric("notifications.dispatch", batch.length, {
        channel: "email",
        outcome: "sent",
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      result.email.failed += batch.length;
      console.error("[notifications] Resend batch error:", errMsg);
      metric("notifications.dispatch", batch.length, {
        channel: "email",
        outcome: "error",
      });
    }
  }

  return result;
}

export async function loadBriefingForDispatch(
  slug?: string
): Promise<NotificationBriefingPayload | null> {
  if (!isDatabaseConfigured()) return null;
  await ensureSchema();
  const db = getDb();

  const [row] = slug
    ? await db
        .select()
        .from(briefings)
        .where(and(eq(briefings.slug, slug), eq(briefings.status, "published")))
        .limit(1)
    : await db
        .select()
        .from(briefings)
        .where(eq(briefings.status, "published"))
        .orderBy(desc(briefings.publishedAt), desc(briefings.editionDate))
        .limit(1);

  if (!row) return null;

  const itemRows = await db
    .select({
      slug: trendItems.slug,
      title: trendItems.title,
      oneLiner: trendItems.oneLiner,
      category: trendItems.category,
      importanceScore: trendItems.importanceScore,
      crossSourceCount: trendItems.crossSourceCount,
    })
    .from(trendItems)
    .where(
      and(eq(trendItems.briefingId, row.id), eq(trendItems.status, "published"))
    )
    .orderBy(desc(trendItems.importanceScore), desc(trendItems.publishedAt));

  return {
    id: row.id,
    slug: row.slug,
    editionDate: row.editionDate,
    editionSlot: row.editionSlot,
    title: row.title,
    subtitle: row.subtitle,
    executiveSummary: row.executiveSummary,
    keyTakeaways: Array.isArray(row.keyTakeaways) ? row.keyTakeaways : [],
    itemCount: row.itemCount,
    items: itemRows,
  };
}
