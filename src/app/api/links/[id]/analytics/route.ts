import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-guard";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;
  const link = await db.link.findUnique({ where: { id } });
  if (!link) return fail("Not found", 404, "NOT_FOUND");
  if (link.userId !== user.id && user.role !== "ADMIN") return fail("Forbidden", 403, "FORBIDDEN");
  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") || "30d";
  const days = range === "90d" ? 90 : range === "7d" ? 7 : 30;
  const since = new Date(Date.now() - days * 86400000);
  const clicks = await db.clickEvent.findMany({ where: { linkId: id, createdAt: { gte: since } }, select: { createdAt: true, visitorHash: true, country: true, deviceType: true, referrerHost: true } });
  const byDay = new Map<string, { date: string; clicks: number; unique: Set<string> }>();
  for (const c of clicks) {
    const date = c.createdAt.toISOString().slice(0, 10);
    if (!byDay.has(date)) byDay.set(date, { date, clicks: 0, unique: new Set() });
    const row = byDay.get(date)!; row.clicks++; if (c.visitorHash) row.unique.add(c.visitorHash);
  }
  const count = (arr: (string | null)[]) => Object.entries(arr.reduce((a: Record<string, number>, k) => { const key = k || "Unknown"; a[key] = (a[key] || 0) + 1; return a; }, {})).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  return ok({
    total: clicks.length,
    unique: new Set(clicks.map((c) => c.visitorHash).filter(Boolean)).size,
    clicksOverTime: Array.from(byDay.values()).sort((a, b) => a.date.localeCompare(b.date)).map((r) => ({ date: r.date, clicks: r.clicks, unique: r.unique.size })),
    countries: count(clicks.map((c) => c.country)),
    devices: count(clicks.map((c) => c.deviceType)),
    referrers: count(clicks.map((c) => c.referrerHost || "direct")),
  });
}
