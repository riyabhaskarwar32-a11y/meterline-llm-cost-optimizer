import { NextResponse } from 'next/server';
import { getDailyLlmCapUsd } from '@/lib/rate-limit';
import { hasDatabaseConfigured } from '@/lib/storage';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    storage: hasDatabaseConfigured() ? 'postgres' : 'local-fallback',
    llmIntakeConfigured: Boolean(
      (process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY) &&
        process.env.LLM_INTAKE_DISABLED !== 'true',
    ),
    dailyCapUsd: getDailyLlmCapUsd(),
  });
}
