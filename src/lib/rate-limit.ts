import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';
import {
  ensurePostgresSchema,
  hasDatabaseConfigured,
  readLocalStore,
  writeLocalStore,
} from './storage';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtIso: string;
}

function hashIp(ip: string): string {
  return crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
}

export function extractClientIp(headers: Headers): string {
  const xff = headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '127.0.0.1';
}

export async function checkRateLimit(
  scope: 'intake' | 'leads' | 'reports',
  clientIp: string,
  maxRequests: number,
  windowMinutes: number,
): Promise<RateLimitResult> {
  const bucketKey = `${scope}:${hashIp(clientIp)}`;
  const now = new Date();
  const windowResetAt = new Date(now.getTime() + windowMinutes * 60_000);

  if (hasDatabaseConfigured()) {
    await ensurePostgresSchema();
    const sql = neon(process.env.DATABASE_URL!);
    const rows = await sql`
      INSERT INTO rate_limits (bucket_key, count, window_reset_at)
      VALUES (${bucketKey}, 1, ${windowResetAt.toISOString()}::timestamptz)
      ON CONFLICT (bucket_key) DO UPDATE SET
        count = CASE
          WHEN rate_limits.window_reset_at <= NOW() THEN 1
          ELSE rate_limits.count + 1
        END,
        window_reset_at = CASE
          WHEN rate_limits.window_reset_at <= NOW() THEN ${windowResetAt.toISOString()}::timestamptz
          ELSE rate_limits.window_reset_at
        END
      RETURNING count, window_reset_at
    `;
    const row = rows[0] as { count: number; window_reset_at: string | Date };
    const count = Number(row.count);
    const resetIso =
      row.window_reset_at instanceof Date
        ? row.window_reset_at.toISOString()
        : String(row.window_reset_at);
    return {
      allowed: count <= maxRequests,
      remaining: Math.max(0, maxRequests - count),
      resetAtIso: resetIso,
    };
  }

  const store = await readLocalStore();
  const existing = store.rateLimits[bucketKey];
  if (!existing || new Date(existing.windowResetAt) <= now) {
    store.rateLimits[bucketKey] = {
      count: 1,
      windowResetAt: windowResetAt.toISOString(),
    };
    await writeLocalStore(store);
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      resetAtIso: windowResetAt.toISOString(),
    };
  }

  existing.count += 1;
  await writeLocalStore(store);
  return {
    allowed: existing.count <= maxRequests,
    remaining: Math.max(0, maxRequests - existing.count),
    resetAtIso: existing.windowResetAt,
  };
}

export function getDailyLlmCapUsd(): number {
  const parsed = Number(process.env.LLM_DAILY_CAP_USD ?? '5.00');
  if (!Number.isFinite(parsed) || parsed <= 0) return 5.0;
  return Math.min(5.0, parsed);
}

function utcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Reserves worst-case spend against the hard $5/day circuit breaker BEFORE making
 * an upstream LLM call so concurrent requests cannot exceed the daily cap.
 */
export async function reserveDailyLlmBudget(
  estimatedMaxUsd: number,
): Promise<{ allowed: boolean; spentTodayUsd: number; capUsd: number }> {
  const capUsd = getDailyLlmCapUsd();
  const dateKey = utcDateKey();

  if (hasDatabaseConfigured()) {
    await ensurePostgresSchema();
    const sql = neon(process.env.DATABASE_URL!);

    await sql`
      INSERT INTO daily_llm_spend (spend_date, usd_spent, request_count)
      VALUES (${dateKey}::date, 0, 0)
      ON CONFLICT (spend_date) DO NOTHING
    `;

    const updated = await sql`
      UPDATE daily_llm_spend
      SET usd_spent = usd_spent + ${estimatedMaxUsd},
          request_count = request_count + 1
      WHERE spend_date = ${dateKey}::date
        AND usd_spent + ${estimatedMaxUsd} <= ${capUsd}
      RETURNING usd_spent
    `;

    if (updated.length === 0) {
      const currentRows = await sql`
        SELECT usd_spent FROM daily_llm_spend WHERE spend_date = ${dateKey}::date LIMIT 1
      `;
      const currentSpent = Number((currentRows[0] as { usd_spent?: string | number })?.usd_spent ?? capUsd);
      return { allowed: false, spentTodayUsd: currentSpent, capUsd };
    }

    const row = updated[0] as { usd_spent: string | number };
    return { allowed: true, spentTodayUsd: Number(row.usd_spent), capUsd };
  }

  const store = await readLocalStore();
  const current = store.dailySpend[dateKey] ?? { usdSpent: 0, requestCount: 0 };
  if (current.usdSpent + estimatedMaxUsd > capUsd) {
    return { allowed: false, spentTodayUsd: current.usdSpent, capUsd };
  }

  current.usdSpent = Number((current.usdSpent + estimatedMaxUsd).toFixed(6));
  current.requestCount += 1;
  store.dailySpend[dateKey] = current;
  await writeLocalStore(store);
  return { allowed: true, spentTodayUsd: current.usdSpent, capUsd };
}
