import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth-guard";

export async function GET(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();
  const where: any = {};
  if (q) where.OR = [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }];
  const users = await db.user.findMany({ where, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, name: true, email: true, role: true, createdAt: true, _count: { select: { links: true } } } });
  return ok(users);
}

export async function PATCH(req: NextRequest) {
  const { error, user } = await requireAdmin();
  if (error) return error;
  const body = await req.json();
  const { id, role } = body as { id: string; role: "USER" | "ADMIN" };
  if (!id || !["USER","ADMIN"].includes(role)) return fail("Invalid input", 400, "VALIDATION_ERROR");
  const updated = await db.user.update({ where: { id }, data: { role }, select: { id: true, name: true, email: true, role: true } });
  await db.auditLog.create({ data: { actorId: user.id, action: "USER_ROLE_CHANGED", targetType: "User", targetId: id, metadata: { role } } });
  return ok(updated);
}
