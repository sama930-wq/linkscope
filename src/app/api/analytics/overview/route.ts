import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-guard";

function startForRange(range: string) {
  const days = range === "90d" ? 90 : range === "30d" ? 30 : 7;
  return new Date(Date.now() - days * 86400000);
}

export async function GET(req: NextRequest) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") || "7d";
  const since = startForRange(range);

  // The dashboard home only needs headline metrics. Keep this query small
  // instead of loading every click event and building chart groupings.
  if (searchParams.get("summary") === "1") {
    const [totalLinks, brokenLinks, clicks, uniqueRows] = await Promise.all([
      db.link.count({ where: { userId: user.id } }),
      db.link.count({ where: { userId: user.id, status: "BROKEN" } }),
      db.clickEvent.count({ where: { link: { userId: user.id }, createdAt: { gte: since } } }),
      db.clickEvent.findMany({
        where: { link: { userId: user.id }, createdAt: { gte: since }, visitorHash: { not: null } },
        distinct: ["visitorHash"],
        select: { visitorHash: true },
      }),
    ]);
    return ok({
      totals: { links: totalLinks, clicks, uniqueVisitors: uniqueRows.length, brokenLinks },
    });
  }

  const [totalLinks, brokenLinks, clicksAgg, clicks, topLinks, devices, referrers, countries] = await Promise.all([
    db.link.count({ where: { userId: user.id } }),
    db.link.count({ where: { userId: user.id, status: "BROKEN" } }),
    db.clickEvent.count({ where: { link: { userId: user.id }, createdAt: { gte: since } } }),
    db.clickEvent.findMany({
      where: { link: { userId: user.id }, createdAt: { gte: since } },
      select: { createdAt: true, visitorHash: true },
    }),
    db.link.findMany({ where: { userId: user.id }, orderBy: { clickCount: "desc" }, take: 5, select: { id: true, title: true, shortCode: true, clickCount: true, originalUrl: true } }),
    db.clickEvent.groupBy({ by: ["deviceType"], where: { link: { userId: user.id }, createdAt: { gte: since } }, _count: { _all: true } }),
    db.clickEvent.groupBy({ by: ["referrerHost"], where: { link: { userId: user.id }, createdAt: { gte: since } }, _count: { _all: true }, orderBy: { _count: { referrerHost: "desc" } }, take: 5 }),
    db.clickEvent.groupBy({ by: ["country"], where: { link: { userId: user.id }, createdAt: { gte: since } }, _count: { _all: true }, orderBy: { _count: { country: "desc" } }, take: 5 }),
  ]);

  const byDay = new Map<string, { date: string; clicks: number; unique: Set<string> }>();
  for (const c of clicks) {
    const date = c.createdAt.toISOString().slice(0, 10);
    if (!byDay.has(date)) byDay.set(date, { date, clicks: 0, unique: new Set() });
    const row = byDay.get(date)!;
    row.clicks++;
    if (c.visitorHash) row.unique.add(c.visitorHash);
  }
  const clicksOverTime = Array.from(byDay.values()).sort((a,b)=>a.date.localeCompare(b.date)).map(r => ({ date: r.date, clicks: r.clicks, unique: r.unique.size }));

  const uniqueVisitors = new Set(clicks.map(c => c.visitorHash).filter(Boolean)).size;

  return ok({
    totals: { links: totalLinks, clicks: clicksAgg, uniqueVisitors, brokenLinks },
    clicksOverTime,
    topLinks: topLinks.map(l => ({ ...l, clicks: l.clickCount })),
    devices: devices.map(d => ({ name: d.deviceType || "unknown", value: d._count._all })),
    referrers: referrers.map(r => ({ host: r.referrerHost || "direct", clicks: r._count._all })),
    countries: countries.map(c => ({ country: c.country || "Unknown", clicks: c._count._all })),
  });
}
