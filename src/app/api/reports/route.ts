import { NextResponse } from 'next/server';
import { calculateWorkloadCost } from '@/lib/cost-engine';
import { checkRateLimit, extractClientIp } from '@/lib/rate-limit';
import { workloadRequestSchema } from '@/lib/schemas';
import { getPublicReportById, savePublicReport } from '@/lib/storage';

export async function POST(request: Request) {
  try {
    const clientIp = extractClientIp(request.headers);
    const rate = await checkRateLimit('reports', clientIp, 40, 60);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many report requests from this IP. Please wait a few minutes.' },
        { status: 429 },
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = workloadRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid workload payload.' },
        { status: 400 },
      );
    }

    const report = calculateWorkloadCost(parsed.data.lines);
    const record = await savePublicReport(parsed.data.lines, report);

    return NextResponse.json({
      id: record.id,
      createdAt: record.createdAt,
      report: record.report,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to generate cost report.' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing report id.' }, { status: 400 });
  }

  const record = await getPublicReportById(id);
  if (!record) {
    return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
  }

  return NextResponse.json(record);
}
