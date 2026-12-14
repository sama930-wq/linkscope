import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { createHash } from "crypto";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { resetPasswordSchema } from "@/lib/validators";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    if (!(await rateLimit(`reset:ip:${clientIp(req)}`, 5, 15 * 60 * 1000))) {
      return fail("Too many attempts. Try again later.", 429, "RATE_LIMITED");
    }

    const body = await req.json();
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) return fail("Invalid input", 400, "VALIDATION_ERROR");
    const { token, password } = parsed.data;
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const record = await db.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!record || record.usedAt || record.expiresAt <= new Date()) {
      return fail("Invalid or expired reset token", 400, "INVALID_TOKEN");
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const now = new Date();
    // Claim the token and update the password in one transaction. Concurrent
    // requests cannot successfully reuse the same reset token.
    const updated = await db.$transaction(async (tx) => {
      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: record.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });
      if (claimed.count !== 1) return false;
      await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
      await tx.passwordResetToken.updateMany({
        where: { userId: record.userId, id: { not: record.id }, usedAt: null },
        data: { usedAt: now },
      });
      return true;
    });

    if (!updated) return fail("Invalid or expired reset token", 400, "INVALID_TOKEN");
    return ok({ reset: true });
  } catch (error) {
    console.error("reset-password error", error);
    return fail("Internal server error", 500, "INTERNAL_ERROR");
  }
}
