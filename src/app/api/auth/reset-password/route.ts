import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { createHash } from "crypto";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { resetPasswordSchema } from "@/lib/validators";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) return fail("Invalid input", 400, "VALIDATION_ERROR", parsed.error.flatten());
    const { token, password } = parsed.data;
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const record = await db.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      return fail("Invalid or expired reset token", 400, "INVALID_TOKEN");
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await db.$transaction([
      db.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      db.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    ]);
    return ok({ reset: true });
  } catch (e) {
    console.error("reset-password error", e);
    return fail("Internal server error", 500, "INTERNAL_ERROR");
  }
}
