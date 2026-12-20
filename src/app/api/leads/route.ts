import { NextResponse } from 'next/server';
import { sendReportEmail } from '@/lib/email';
import { checkRateLimit, extractClientIp } from '@/lib/rate-limit';
import { leadCaptureSchema } from '@/lib/schemas';
import { getPublicReportById, markLeadEmailSent, saveLead } from '@/lib/storage';

export async function POST(request: Request) {
  try {
    const clientIp = extractClientIp(request.headers);
    const rate = await checkRateLimit('leads', clientIp, 8, 60);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many save requests from this IP. Please try again shortly.' },
        { status: 429 },
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = leadCaptureSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid lead submission.' },
        { status: 400 },
      );
    }

    // Honeypot check: silently accept to avoid tipping off bots, do not store/email
    if (parsed.data.website.trim().length > 0) {
      return NextResponse.json({ ok: true, emailSent: false });
    }

    const reportRecord = await getPublicReportById(parsed.data.reportId);
    if (!reportRecord) {
      return NextResponse.json({ error: 'Referenced report was not found.' }, { status: 404 });
    }

    const lead = await saveLead({
      reportId: reportRecord.id,
      email: parsed.data.email,
      companyName: parsed.data.companyName,
      role: parsed.data.role,
      monthlySpendBand: parsed.data.monthlySpendBand,
      wantsPriceAlerts: parsed.data.wantsPriceAlerts,
      wantsMeterlineCall: parsed.data.wantsMeterlineCall,
      emailSent: false,
    });

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
      new URL(request.url).origin;
    const reportUrl = `${baseUrl}/report/${reportRecord.id}`;

    const emailResult = await sendReportEmail({
      to: parsed.data.email,
      reportUrl,
      report: reportRecord.report,
      wantsMeterlineCall: parsed.data.wantsMeterlineCall,
      wantsPriceAlerts: parsed.data.wantsPriceAlerts,
    });

    if (emailResult.sent) {
      await markLeadEmailSent(lead.id);
    }

    return NextResponse.json({
      ok: true,
      reportUrl,
      emailSent: emailResult.sent,
      emailNote: emailResult.sent
        ? 'Report link emailed to your inbox.'
        : 'Report saved! Copy the public link below (email delivery activates once RESEND_API_KEY is configured).',
    });
  } catch {
    return NextResponse.json({ error: 'Could not save report lead.' }, { status: 500 });
  }
}
