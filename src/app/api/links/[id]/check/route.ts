import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-guard";
import { checkLinkHealth } from "@/lib/link-health";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;
  const link = await db.link.findUnique({ where: { id } });
  if (!link) return fail("Link not found", 404, "NOT_FOUND");
  if (link.userId !== user.id && user.role !== "ADMIN") return fail("Forbidden", 403, "FORBIDDEN");

  const previousStatus = link.status;
  const health = await checkLinkHealth(link.originalUrl);

  const [updated, check] = await db.$transaction([
    db.link.update({
      where: { id },
      data: { status: health.status, lastCheckedAt: new Date(), lastStatusCode: health.statusCode, lastResponseMs: health.responseMs },
    }),
    db.linkCheck.create({
      data: { linkId: id, status: health.status, statusCode: health.statusCode, responseMs: health.responseMs, finalUrl: health.finalUrl, redirectCount: health.redirectCount, error: health.error },
    }),
  ]);

  // notify owner when a link becomes broken
  if (health.status === "BROKEN" && previousStatus !== "BROKEN") {
    await db.notification.create({
      data: { userId: link.userId, type: "LINK_BROKEN", title: "Link is broken", message: `"${link.title || link.originalUrl}" appears to be broken (${health.statusCode ?? health.error ?? "error"}).`, linkId: link.id },
    }).catch(() => {});
  }
  if (previousStatus === "BROKEN" && health.status === "HEALTHY") {
    await db.notification.create({
      data: { userId: link.userId, type: "LINK_RECOVERED", title: "Link recovered", message: `"${link.title || link.originalUrl}" is healthy again.`, linkId: link.id },
    }).catch(() => {});
  }

  return ok({ link: updated, check });
}
