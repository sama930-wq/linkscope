import { NextRequest } from "next/server";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { fail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-guard";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;
  const link = await db.link.findUnique({ where: { id } });
  if (!link) return fail("Not found", 404, "NOT_FOUND");
  if (link.userId !== user.id && user.role !== "ADMIN") return fail("Forbidden", 403, "FORBIDDEN");
  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") === "png" ? "png" : "svg";
  const base = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;
  const shortUrl = `${base}/r/${link.shortCode}`;
  if (format === "png") {
    const buf = await QRCode.toBuffer(shortUrl, { type: "png", width: 512, margin: 2 });
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": "image/png", "Content-Disposition": `attachment; filename="linkscope-${link.shortCode}.png"` } });
  }
  const svg = await QRCode.toString(shortUrl, { type: "svg", margin: 2, width: 320 });
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml", "Content-Disposition": `attachment; filename="linkscope-${link.shortCode}.svg"` } });
}
