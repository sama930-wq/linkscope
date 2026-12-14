import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { registerSchema } from "@/lib/validators";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    if (!(await rateLimit(`register:ip:${clientIp(req)}`, 5, 60 * 60 * 1000))) {
      return fail("Too many attempts. Try again later.", 429, "RATE_LIMITED");
    }
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return fail("Invalid input", 400, "VALIDATION_ERROR", parsed.error.flatten());
    }
    const { name, email, password } = parsed.data;
    const existing = await db.user.findUnique({ where: { email } });
    if (existing) return fail("Email already in use", 409, "CONFLICT");

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await db.user.create({
      data: { name, email, passwordHash },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
    return ok(user, 201);
  } catch (e) {
    // The database unique index is the final guard against simultaneous
    // duplicate registrations that pass the pre-check at the same time.
    if (typeof e === "object" && e !== null && "code" in e && e.code === "P2002") {
      return fail("Email already in use", 409, "CONFLICT");
    }
    console.error("register error", e);
    return fail("Internal server error", 500, "INTERNAL_ERROR");
  }
}
