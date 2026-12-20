import { NextResponse, type NextRequest } from "next/server";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { verifyBearerSecret } from "@/lib/ingest-auth";
import {
  dispatchBriefingNotifications,
  loadBriefingForDispatch,
} from "@/lib/notifications";

const dispatchBodySchema = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  ignoreCadence: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const startedAt = performance.now();
  let outcome = "error";

  try {
    const expectedSecret = process.env.INGEST_API_SECRET?.trim();
    if (!expectedSecret) {
      outcome = "misconfigured";
      return NextResponse.json(
        { ok: false, error: "INGEST_API_SECRET is not configured on the server." },
        { status: 503 }
      );
    }

    if (!verifyBearerSecret(request.headers.get("authorization"), expectedSecret)) {
      outcome = "unauthorized";
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const rawBody = await request.json().catch(() => ({}));
    const parsed = dispatchBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      outcome = "validation_error";
      return NextResponse.json(
        { ok: false, error: "Invalid dispatch parameters." },
        { status: 400 }
      );
    }

    const briefing = await loadBriefingForDispatch(parsed.data.slug);
    if (!briefing) {
      outcome = "not_found";
      return NextResponse.json(
        { ok: false, error: "No published briefing found to dispatch." },
        { status: 404 }
      );
    }

    const result = await dispatchBriefingNotifications(briefing, {
      baseUrl: request.nextUrl.origin,
      ignoreCadence: parsed.data.ignoreCadence,
    });

    outcome = "success";
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    outcome = "error";
    console.error("[POST /api/notifications/dispatch] unexpected error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to dispatch notifications." },
      { status: 500 }
    );
  } finally {
    metric("notifications.manual_dispatch", 1, { outcome });
    metric(
      "notifications.manual_dispatch_ms",
      Math.round(performance.now() - startedAt),
      { outcome }
    );
  }
}
