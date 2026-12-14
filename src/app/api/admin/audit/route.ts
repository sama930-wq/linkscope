import { db } from "@/lib/db";
import { ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth-guard";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  const logs = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { actor: { select: { id: true, name: true, email: true } } } });
  return ok(logs);
}
