import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createHash } from "crypto";

function parseDevice(ua: string) {
  const s = ua.toLowerCase();
  if (/bot|crawl|spider|slurp/.test(s)) return "bot";
  if (/mobile|android|iphone/.test(s) && !/ipad|tablet/.test(s)) return "mobile";
  if (/ipad|tablet/.test(s)) return "tablet";
  return "desktop";
}

function parseBrowser(ua: string) {
  if (/edg\//i.test(ua)) return "Edge";
  if (/chrome\//i.test(ua) && !/edg\//i.test(ua)) return "Chrome";
  if (/safari\//i.test(ua) && !/chrome\//i.test(ua)) return "Safari";
  if (/firefox\//i.test(ua)) return "Firefox";
  return "Other";
}

function parseOS(ua: string) {
  if (/windows/i.test(ua)) return "Windows";
  if (/android/i.test(ua)) return "Android";
  if (/iphone|ipad|ios/i.test(ua)) return "iOS";
  if (/mac os/i.test(ua)) return "macOS";
  if (/linux/i.test(ua)) return "Linux";
  return "Other";
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const link = await db.link.findUnique({ where: { shortCode: code } });
  if (!link || !link.isActive) {
    return new NextResponse("Link not found", { status: 404 });
  }

  const ua = req.headers.get("user-agent") || "";
  const referrer = req.headers.get("referer") || null;
  let referrerHost: string | null = null;
  try { if (referrer) referrerHost = new URL(referrer).hostname; } catch {}
  const country = req.headers.get("x-vercel-ip-country") || req.headers.get("x-country") || null;
  const deviceType = parseDevice(ua);
  const browser = parseBrowser(ua);
  const os = parseOS(ua);

  // Privacy-friendly unique estimate: salted daily hash (no raw IP stored)
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const salt = process.env.VISITOR_HASH_SALT || "linkscope-salt";
  const day = new Date().toISOString().slice(0, 10);
  const visitorHash = createHash("sha256").update(`${salt}:${day}:${ip}:${ua}`).digest("hex").slice(0, 32);

  // Record click async-ish but await to keep data real/reliable for demo
  try {
    const existingToday = await db.clickEvent.findFirst({ where: { linkId: link.id, visitorHash, createdAt: { gte: new Date(day) } } });
    await db.$transaction([
      db.clickEvent.create({
        data: { linkId: link.id, referrer, referrerHost, country, deviceType, browser, os, visitorHash },
      }),
      db.link.update({
        where: { id: link.id },
        data: {
          clickCount: { increment: 1 },
          ...(existingToday ? {} : { uniqueVisitors: { increment: 1 } }),
        },
      }),
    ]);
  } catch (e) {
    console.error("click tracking error", e);
    // still redirect; tracking failure shouldn't break the link
  }

  return NextResponse.redirect(link.originalUrl, 302);
}
