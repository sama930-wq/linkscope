import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth-guard";

export async function GET(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || undefined;
  const reports = await db.report.findMany({ where: status ? { status: status as any } : {}, orderBy: { createdAt: "desc" }, take: 100, include: { link: { select: { id: true, title: true, originalUrl: true, shortCode: true } }, reporter: { select: { id: true, name: true, email: true } } } });
  return ok(reports);
}

export async function PATCH(req: NextRequest) {
  const { error, user } = await requireAdmin();
  if (error) return error;
  const body = await req.json();
  const { id, status } = body as { id: string; status: "OPEN"|"REVIEWED"|"RESOLVED"|"DISMISSED" };
  if (!id || !status) return fail("Invalid input", 400, "VALIDATION_ERROR");
  const report = await db.report.update({ where: { id }, data: { status } });
  await db.auditLog.create({ data: { actorId: user.id, action: "REPORT_UPDATED", targetType: "Report", targetId: id, metadata: { status } } });
  return ok(report);
}
