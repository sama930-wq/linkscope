import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth-guard";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  const [users, links, clicks, brokenLinks, reportsOpen] = await Promise.all([
    db.user.count(),
    db.link.count(),
    db.clickEvent.count(),
    db.link.count({ where: { status: "BROKEN" } }),
    db.report.count({ where: { status: "OPEN" } }),
  ]);
  return ok({ users, links, clicks, brokenLinks, reportsOpen });
}
