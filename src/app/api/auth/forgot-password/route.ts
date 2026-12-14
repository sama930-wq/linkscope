import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { forgotPasswordSchema } from "@/lib/validators";
import { randomBytes, createHash } from "crypto";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) return fail("Invalid input", 400, "VALIDATION_ERROR");
    const { email } = parsed.data;
    const ip = clientIp(req);
    // Rate-limited, but always answer the same generic success so the
    // response never reveals whether an account exists.
    if (
      !(await rateLimit(`forgot:${ip}:${email.toLowerCase()}`, 3, 15 * 60 * 1000)) ||
      !(await rateLimit(`forgot:ip:${ip}`, 10, 15 * 60 * 1000))
    ) {
      return ok({ sent: true });
    }
    const user = await db.user.findUnique({ where: { email } });
    // Always 200 to avoid leaking account existence
    if (!user) return ok({ sent: true });

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30); // 30 min
    await db.passwordResetToken.create({ data: { userId: user.id, tokenHash, expiresAt } });

    const base = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const resetUrl = `${base}/reset-password?token=${token}`;
    // In production you'd email this. For the challenge/demo we log it.
    // Never log live reset tokens in production (logs are retained/shared).
    if (process.env.NODE_ENV !== "production") {
      console.log("[LinkScope] Password reset link for", email, ":", resetUrl);
    }

    return ok({ sent: true, devResetUrl: process.env.NODE_ENV !== "production" ? resetUrl : undefined });
  } catch (e) {
    console.error("forgot-password error", e);
    return fail("Internal server error", 500, "INTERNAL_ERROR");
  }
}
