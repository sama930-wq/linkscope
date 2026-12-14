import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { fail } from "@/lib/api-response";

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) return { error: fail("Unauthorized", 401, "UNAUTHORIZED"), user: null as null };
  return { error: null, user: session.user };
}

export async function requireAdmin() {
  const r = await requireUser();
  if (r.error) return r;
  if (r.user.role !== "ADMIN") return { error: fail("Forbidden", 403, "FORBIDDEN"), user: null as null };
  return r;
}
