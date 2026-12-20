import { and, eq, sql } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { type NextRequest } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { briefings, labExperiments, trendItems } from "@/db/schema";
import { verifyBearerSecret } from "@/lib/ingest-auth";
import { labPayloadSchema, labQuerySchema } from "@/lib/ingest-schema";
import { getExperiments } from "@/lib/queries";

export async function GET(request: NextRequest) {
  const params = labQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!params.success) return Response.json({ error: "Invalid lab query" }, { status: 400 });
  return Response.json(await getExperiments(params.data));
}

export async function POST(request: NextRequest) {
  const secret = process.env.INGEST_API_SECRET?.trim();
  if (!secret || !isDatabaseConfigured()) {
    return Response.json({ error: "Publishing unavailable" }, { status: 503 });
  }
  if (!verifyBearerSecret(request.headers.get("authorization"), secret)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = labPayloadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid experiment", issues: parsed.error.issues }, { status: 400 });
  }
  const { trendSlug, revision, experiment } = parsed.data;
  await ensureSchema();
  const db = getDb();
  const [story] = await db.select({ id: trendItems.id, briefing: briefings.slug })
    .from(trendItems)
    .innerJoin(briefings, eq(trendItems.briefingId, briefings.id))
    .where(and(
      eq(trendItems.slug, trendSlug),
      eq(trendItems.status, "published"),
      eq(briefings.status, "published")
    ));
  if (!story) return Response.json({ error: "Published story not found" }, { status: 404 });

  // A late writer must not roll a newer result back to an earlier lab state.
  const write = revision === 0
    ? db.insert(labExperiments).values({ trendId: story.id, experiment }).onConflictDoNothing()
    : db.update(labExperiments)
        .set({ experiment, revision: revision + 1, updatedAt: new Date() })
        .where(and(
          eq(labExperiments.trendId, story.id),
          eq(labExperiments.revision, revision),
          experiment.status === "completed"
            ? undefined
            : sql`${labExperiments.experiment}->>'status' <> 'completed'`
        ));
  const [saved] = await write.returning();
  if (!saved) {
    return Response.json({ error: "Check current revision and status before updating." }, { status: 409 });
  }

  revalidateTag("lab", { expire: 0 });
  revalidatePath("/lab");
  revalidatePath("/");
  revalidatePath(`/briefings/${story.briefing}`);
  revalidatePath(`/trends/${trendSlug}`);
  return Response.json({ ok: true, trendSlug, revision: saved.revision, status: experiment.status });
}
