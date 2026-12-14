import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-guard";

export async function GET() {
  const { error, user } = await requireUser();
  if (error) return error;
  const me = await db.user.findUnique({
    where: { id: user.id },
    select: { id: true, name: true, email: true, role: true, bio: true, image: true, createdAt: true },
  });
  return ok(me);
}

export async function PATCH(req: NextRequest) {
  const { error, user } = await requireUser();
  if (error) return error;
  const body = await req.json();
  const data: { name?: string; bio?: string | null; image?: string | null; passwordHash?: string } = {};
  if (typeof body.name === "string" && body.name.trim().length >= 2) data.name = body.name.trim().slice(0, 60);
  if (typeof body.bio === "string" || body.bio === null) data.bio = body.bio ? body.bio.slice(0, 300) : null;
  if (typeof body.image === "string" || body.image === null) data.image = body.image || null;
  if (typeof body.password === "string" && body.password.length >= 8) data.passwordHash = await bcrypt.hash(body.password, 10);
  const me = await db.user.update({
    where: { id: user.id },
    data,
    select: { id: true, name: true, email: true, role: true, bio: true, image: true },
  });
  return ok(me);
}
