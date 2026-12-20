import { NextResponse } from 'next/server';
import { extractWorkloadFromPlainEnglish } from '@/lib/llm-intake';
import { checkRateLimit, extractClientIp } from '@/lib/rate-limit';
import { plainEnglishRequestSchema } from '@/lib/schemas';

export async function POST(request: Request) {
  try {
    const clientIp = extractClientIp(request.headers);
    const rate = await checkRateLimit('intake', clientIp, 12, 60);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error:
            'Rate limit reached for AI intake (12 requests/hour per IP). Use the manual workload builder below.',
        },
        { status: 429 },
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = plainEnglishRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid input description.' },
        { status: 400 },
      );
    }

    const result = await extractWorkloadFromPlainEnglish(parsed.data.description);
    if (!result.ok) {
      const status =
        result.reason === 'daily_cap'
          ? 503
          : result.reason === 'timeout'
            ? 504
            : result.reason === 'invalid_output'
              ? 422
              : 503;
      return NextResponse.json(
        { error: result.message, reason: result.reason },
        { status },
      );
    }

    return NextResponse.json({
      lines: result.data.lines,
      assumptionsNote: result.data.assumptionsNote,
      providerUsed: result.providerUsed,
    });
  } catch {
    return NextResponse.json(
      { error: 'Unexpected error parsing workload. Please use the manual form below.' },
      { status: 500 },
    );
  }
}
