import { createHash } from "node:crypto";
import { db } from "@/lib/db";

/**
 * Shared, database-backed fixed-window limiter.
 * Unlike an in-memory Map, this is consistent across Vercel serverless instances.
 * The bucket key is hashed so emails and IP addresses are not stored in clear text.
 */
let cleanupCounter = 0;

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  const bucketKey = createHash("sha256").update(key).digest("hex");

  try {
    // Opportunistically remove expired buckets so this table stays bounded.
    cleanupCounter += 1;
    if (cleanupCounter % 100 === 0) {
      await db.$executeRaw`
        DELETE FROM "RateLimitBucket"
        WHERE "resetAt" < ${new Date(now.getTime() - 24 * 60 * 60 * 1000)}
      `;
    }

    const rows = await db.$queryRaw<Array<{ count: number }>>`
      INSERT INTO "RateLimitBucket" ("key", "count", "resetAt", "updatedAt")
      VALUES (${bucketKey}, 1, ${resetAt}, ${now})
      ON CONFLICT ("key") DO UPDATE
      SET
        "count" = CASE
          WHEN "RateLimitBucket"."resetAt" <= ${now} THEN 1
          ELSE "RateLimitBucket"."count" + 1
        END,
        "resetAt" = CASE
          WHEN "RateLimitBucket"."resetAt" <= ${now} THEN ${resetAt}
          ELSE "RateLimitBucket"."resetAt"
        END,
        "updatedAt" = ${now}
      RETURNING "count"
    `;
    return (rows[0]?.count ?? limit + 1) <= limit;
  } catch (error) {
    // Fail closed: if the shared limiter cannot be checked, do not allow
    // authentication or account-recovery attempts to bypass protection.
    console.error("rate limit store unavailable");
    return false;
  }
}

/** Best-effort client IP from the trusted hosting proxy headers. */
export function clientIp(req: { headers: Headers }): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 64);
  return (req.headers.get("x-real-ip") || "unknown").slice(0, 64);
}
