import { db } from "@/lib/db";
import { ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-guard";

export async function GET() {
  const { error, user } = await requireUser();
  if (error) return error;
  const tags = await db.tag.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, include: { _count: { select: { links: true } } } });
  return ok(tags);
}
