import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-guard";
import { collectionSchema } from "@/lib/validators";

export async function GET() {
  const { error, user } = await requireUser();
  if (error) return error;
  const collections = await db.collection.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { links: true } } },
  });
  return ok(collections);
}

export async function POST(req: NextRequest) {
  const { error, user } = await requireUser();
  if (error) return error;
  const body = await req.json();
  const parsed = collectionSchema.safeParse(body);
  if (!parsed.success) return fail("Invalid input", 400, "VALIDATION_ERROR", parsed.error.flatten());
  try {
    const col = await db.collection.create({ data: { ...parsed.data, userId: user.id } });
    return ok(col, 201);
  } catch (e: any) {
    if (e?.code === "P2002") return fail("Collection name already exists", 409, "CONFLICT");
    throw e;
  }
}
