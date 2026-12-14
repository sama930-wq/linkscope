import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-guard";
import { updateLinkSchema } from "@/lib/validators";
import { assertSafeUrl } from "@/lib/url-safety";
import { extractMetadata } from "@/lib/link-metadata";
import { checkLinkHealth } from "@/lib/link-health";

async function getOwnedLink(id: string, userId: string, role: string) {
  const link = await db.link.findUnique({ where: { id }, include: { tags: { include: { tag: true } }, collection: true } });
  if (!link) return { error: fail("Link not found", 404, "NOT_FOUND"), link: null };
  if (link.userId !== userId && role !== "ADMIN") return { error: fail("Forbidden", 403, "FORBIDDEN"), link: null };
  return { error: null, link };
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;
  const owned = await getOwnedLink(id, user.id, user.role);
  if (owned.error) return owned.error;
  const [checks, clicks30d] = await Promise.all([
    db.linkCheck.findMany({ where: { linkId: id }, orderBy: { checkedAt: "desc" }, take: 10 }),
    db.clickEvent.count({ where: { linkId: id, createdAt: { gte: new Date(Date.now() - 30 * 86400000) } } }),
  ]);
  return ok({ ...owned.link, checks, clicks30d });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;
  const owned = await getOwnedLink(id, user.id, user.role);
  if (owned.error) return owned.error;
  const body = await req.json();
  const parsed = updateLinkSchema.safeParse(body);
  if (!parsed.success) return fail("Invalid input", 400, "VALIDATION_ERROR", parsed.error.flatten());
  const data = parsed.data;
  const update: Record<string, unknown> = {};
  if (data.originalUrl) { const safe = await assertSafeUrl(data.originalUrl); update.originalUrl = safe.toString(); }
  if (data.title !== undefined) update.title = data.title;
  if (data.notes !== undefined) update.notes = data.notes;
  if (data.collectionId !== undefined) {
    if (data.collectionId) {
      const collection = await db.collection.findFirst({
        where: { id: data.collectionId, userId: owned.link!.userId },
        select: { id: true },
      });
      if (!collection) return fail("Collection not found", 404, "NOT_FOUND");
    }
    update.collectionId = data.collectionId || null;
  }
  if (data.isFavorite !== undefined) update.isFavorite = data.isFavorite;
  if (data.isActive !== undefined) update.isActive = data.isActive;

  const link = await db.link.update({ where: { id }, data: update });

  if (data.tags) {
    await db.linkTag.deleteMany({ where: { linkId: id } });
    for (const raw of data.tags) {
      const name = raw.trim().toLowerCase();
      if (!name) continue;
      const tag = await db.tag.upsert({ where: { userId_name: { userId: owned.link!.userId, name } }, update: {}, create: { userId: owned.link!.userId, name } });
      await db.linkTag.create({ data: { linkId: id, tagId: tag.id } }).catch(() => {});
    }
  }

  if (data.originalUrl) {
    try {
      const meta = await extractMetadata(link.originalUrl);
      await db.link.update({ where: { id }, data: { description: meta.description, imageUrl: meta.imageUrl, faviconUrl: meta.faviconUrl, siteName: meta.siteName, title: data.title || meta.title || link.title } });
    } catch {}
    try {
      const health = await checkLinkHealth(link.originalUrl);
      await db.link.update({ where: { id }, data: { status: health.status, lastCheckedAt: new Date(), lastStatusCode: health.statusCode, lastResponseMs: health.responseMs } });
      await db.linkCheck.create({ data: { linkId: id, status: health.status, statusCode: health.statusCode, responseMs: health.responseMs, finalUrl: health.finalUrl, redirectCount: health.redirectCount, error: health.error } });
    } catch {}
  }

  const full = await db.link.findUnique({ where: { id }, include: { collection: { select: { id: true, name: true, color: true } }, tags: { include: { tag: true } } } });
  return ok(full);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;
  const owned = await getOwnedLink(id, user.id, user.role);
  if (owned.error) return owned.error;
  await db.link.delete({ where: { id } });
  return ok({ deleted: true });
}
