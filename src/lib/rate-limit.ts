// Fixed-window limits stored in RateLimit (spec 6.1, and later the public forms, 4.13).
// A key reaching `max` failures inside `windowMs` is blocked for `blockMs` from that moment.
import "server-only";
import { db } from "@/lib/db";

export type Limit = { max: number; windowMs: number; blockMs: number };

export type LimitStatus = { blocked: false } | { blocked: true; retryAfterMs: number };

export async function checkLimit(key: string, limit: Limit, now = new Date()): Promise<LimitStatus> {
  const row = await db.rateLimit.findUnique({ where: { key } });
  if (!row || row.count < limit.max) return { blocked: false };
  const until = row.windowStart.getTime() + limit.blockMs;
  return until > now.getTime() ? { blocked: true, retryAfterMs: until - now.getTime() } : { blocked: false };
}

/**
 * Counts one failure, atomically (one INSERT ... ON CONFLICT), so two requests at once
 * cannot both slip under the limit. When the count reaches max, the block starts now.
 */
export async function hitLimit(key: string, limit: Limit, now = new Date()): Promise<LimitStatus> {
  const windowFrom = new Date(now.getTime() - limit.windowMs);
  const blockFrom = new Date(now.getTime() - limit.blockMs);
  const rows = await db.$queryRaw<{ count: number; windowStart: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "windowStart", "createdAt", "updatedAt")
    VALUES (${key}, 1, ${now}, ${now}, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN ("RateLimit"."count" < ${limit.max} AND "RateLimit"."windowStart" <= ${windowFrom})
          OR ("RateLimit"."count" >= ${limit.max} AND "RateLimit"."windowStart" <= ${blockFrom}) THEN 1
        ELSE LEAST("RateLimit"."count" + 1, ${limit.max})
      END,
      "windowStart" = CASE
        WHEN ("RateLimit"."count" < ${limit.max} AND "RateLimit"."windowStart" <= ${windowFrom})
          OR ("RateLimit"."count" >= ${limit.max} AND "RateLimit"."windowStart" <= ${blockFrom}) THEN ${now}
        WHEN "RateLimit"."count" + 1 = ${limit.max} THEN ${now}
        ELSE "RateLimit"."windowStart"
      END,
      "updatedAt" = ${now}
    RETURNING "count", "windowStart"`;
  const row = rows[0];
  if (!row || row.count < limit.max) return { blocked: false };
  return { blocked: true, retryAfterMs: row.windowStart.getTime() + limit.blockMs - now.getTime() };
}

export async function clearLimit(key: string): Promise<void> {
  await db.rateLimit.deleteMany({ where: { key } });
}
