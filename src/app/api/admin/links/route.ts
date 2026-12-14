import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth-guard";

export async function GET(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const where: any = {};
  if (q) where.OR = [{ title: { contains: q, mode: "insensitive" } }, { originalUrl: { contains: q, mode: "insensitive" } }, { shortCode: { contains: q, mode: "insensitive" } }];
  const links = await db.link.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { user: { select: { id: true, name: true, email: true } } } });
  return ok(links);
}
