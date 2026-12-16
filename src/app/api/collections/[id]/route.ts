import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-guard";
import { collectionSchema } from "@/lib/validators";

async function owned(id: string, userId: string) {
  const col = await db.collection.findUnique({ where: { id } });
  if (!col) return { error: fail("Not found", 404, "NOT_FOUND"), col: null };
  if (col.userId !== userId) return { error: fail("Forbidden", 403, "FORBIDDEN"), col: null };
  return { error: null, col };
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;
  const o = await owned(id, user.id);
  if (o.error) return o.error;
  const collection = await db.collection.findUnique({
    where: { id },
    include: { _count: { select: { links: true } } },
  });
  return ok(collection);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;
  const o = await owned(id, user.id);
  if (o.error) return o.error;
  const body = await req.json();
  const parsed = collectionSchema.partial().safeParse(body);
  if (!parsed.success) return fail("Invalid input", 400, "VALIDATION_ERROR", parsed.error.flatten());
  const col = await db.collection.update({ where: { id }, data: parsed.data });
  return ok(col);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;
  const o = await owned(id, user.id);
  if (o.error) return o.error;
  await db.collection.delete({ where: { id } });
  return ok({ deleted: true });
}
