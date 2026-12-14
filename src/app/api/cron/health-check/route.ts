import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { checkLinkHealth } from "@/lib/link-health";

async function handler(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return fail("Unauthorized", 401, "UNAUTHORIZED");
  }

  // check links not checked in last 6 hours (limit batch)
  const stale = await db.link.findMany({
    where: { isActive: true, OR: [{ lastCheckedAt: null }, { lastCheckedAt: { lt: new Date(Date.now() - 6 * 3600000) } }] },
    take: 20,
    orderBy: { lastCheckedAt: "asc" },
  });

  let checked = 0;
  for (const link of stale) {
    const prev = link.status;
    try {
      const health = await checkLinkHealth(link.originalUrl);
      await db.$transaction([
        db.link.update({ where: { id: link.id }, data: { status: health.status, lastCheckedAt: new Date(), lastStatusCode: health.statusCode, lastResponseMs: health.responseMs } }),
        db.linkCheck.create({ data: { linkId: link.id, status: health.status, statusCode: health.statusCode, responseMs: health.responseMs, finalUrl: health.finalUrl, redirectCount: health.redirectCount, error: health.error } }),
      ]);
      if (health.status === "BROKEN" && prev !== "BROKEN") {
        await db.notification.create({ data: { userId: link.userId, type: "LINK_BROKEN", title: "Link is broken", message: `"${link.title || link.originalUrl}" appears broken.`, linkId: link.id } }).catch(() => {});
      }
      checked++;
    } catch (e) {
      console.error("cron check failed for", link.id, e);
    }
  }

  return ok({ checked, totalStale: stale.length });
}

// Vercel Cron issues GET requests (with `Authorization: Bearer $CRON_SECRET`);
// POST stays available for manual/external schedulers.
export const GET = handler;
export const POST = handler;
