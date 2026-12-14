import { NextRequest, after } from "next/server";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-guard";
import { createLinkSchema } from "@/lib/validators";
import { generateShortCode } from "@/lib/short-code";
import { assertSafeUrl } from "@/lib/url-safety";
import { extractMetadata } from "@/lib/link-metadata";
import { checkLinkHealth } from "@/lib/link-health";

export async function GET(req: NextRequest) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const status = searchParams.get("status") || undefined;
  const collectionId = searchParams.get("collectionId") || undefined;
  const tag = searchParams.get("tag") || undefined;
  const favorite = searchParams.get("favorite");
  const sort = searchParams.get("sort") || "newest";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 20)));

  const where: any = { userId: user.id };
  if (q) where.OR = [
    { title: { contains: q, mode: "insensitive" } },
    { originalUrl: { contains: q, mode: "insensitive" } },
    { description: { contains: q, mode: "insensitive" } },
    { notes: { contains: q, mode: "insensitive" } },
    { shortCode: { contains: q, mode: "insensitive" } },
  ];
  if (status) where.status = status;
  if (collectionId) where.collectionId = collectionId;
  if (tag) where.tags = { some: { tag: { name: tag } } };
  if (favorite === "true") where.isFavorite = true;

  const orderBy =
    sort === "oldest" ? { createdAt: "asc" } :
    sort === "clicks" ? { clickCount: "desc" } :
    sort === "status" ? { status: "asc" } :
    { createdAt: "desc" };

  const [items, total] = await Promise.all([
    db.link.findMany({
      where,
      orderBy: orderBy as any,
      skip: (page - 1) * limit,
      take: limit,
      include: { collection: { select: { id: true, name: true, color: true } }, tags: { include: { tag: true } } },
    }),
    db.link.count({ where }),
  ]);

  return ok({ items, total, page, limit, pages: Math.ceil(total / limit) });
}

export async function POST(req: NextRequest) {
  const { error, user } = await requireUser();
  if (error) return error;
  try {
    const body = await req.json();
    const parsed = createLinkSchema.safeParse(body);
    if (!parsed.success) return fail("Invalid input", 400, "VALIDATION_ERROR", parsed.error.flatten());
    const data = parsed.data;

    // A link can only be attached to a collection owned by the signed-in user.
    if (data.collectionId) {
      const collection = await db.collection.findFirst({
        where: { id: data.collectionId, userId: user.id },
        select: { id: true },
      });
      if (!collection) return fail("Collection not found", 404, "NOT_FOUND");
    }

    // SSRF / URL safety
    const safeUrl = await assertSafeUrl(data.originalUrl);

    // generate unique short code
    let shortCode = generateShortCode();
    for (let i = 0; i < 5; i++) {
      const exists = await db.link.findUnique({ where: { shortCode } });
      if (!exists) break;
      shortCode = generateShortCode();
    }

    const link = await db.link.create({
      data: {
        originalUrl: safeUrl.toString(),
        shortCode,
        title: data.title || safeUrl.hostname,
        notes: data.notes || null,
        isFavorite: !!data.isFavorite,
        userId: user.id,
        collectionId: data.collectionId || null,
      },
    });

    // attach tags (create per-user tags if missing)
    if (data.tags?.length) {
      for (const raw of data.tags) {
        const name = raw.trim().toLowerCase();
        if (!name) continue;
        const tag = await db.tag.upsert({
          where: { userId_name: { userId: user.id, name } },
          update: {},
          create: { userId: user.id, name },
        });
        await db.linkTag.create({ data: { linkId: link.id, tagId: tag.id } }).catch(() => {});
      }
    }

    // Return the newly-created link immediately. Metadata extraction and
    // health checks can require several external requests, so run them after
    // the response instead of keeping the user's create form waiting.
    after(async () => {
      try {
        const meta = await extractMetadata(link.originalUrl);
        await db.link.update({
          where: { id: link.id },
          data: {
            title: data.title || meta.title || link.title,
            description: meta.description,
            imageUrl: meta.imageUrl,
            faviconUrl: meta.faviconUrl,
            siteName: meta.siteName,
          },
        });
      } catch (e) {
        console.warn("metadata extraction failed", e);
      }

      try {
        const health = await checkLinkHealth(link.originalUrl);
        await db.link.update({
          where: { id: link.id },
          data: {
            status: health.status,
            lastCheckedAt: new Date(),
            lastStatusCode: health.statusCode,
            lastResponseMs: health.responseMs,
          },
        });
        await db.linkCheck.create({
          data: {
            linkId: link.id,
            status: health.status,
            statusCode: health.statusCode,
            responseMs: health.responseMs,
            finalUrl: health.finalUrl,
            redirectCount: health.redirectCount,
            error: health.error,
          },
        });
      } catch (e) {
        console.warn("health check failed", e);
      }
    });

    return ok(link, 201);
  } catch (e: any) {
    console.error("create link error", e);
    return fail("Internal server error", 500, "INTERNAL_ERROR");
  }
}
