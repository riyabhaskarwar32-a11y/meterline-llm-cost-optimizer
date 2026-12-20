import { ImageResponse } from 'next/og';
import { getPublicReportById } from '@/lib/storage';

export const runtime = 'nodejs';
export const alt = 'BurnCut LLM Cost Optimization Report';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  const annualSavings = record
    ? `$${Math.round(record.report.annualListSavingsUsd).toLocaleString('en-US')}/yr`
    : 'Audit Your Stack';
  const monthlySavings = record
    ? `$${Math.round(record.report.totalListSavingsMonthlyUsd).toLocaleString('en-US')}/mo`
    : '0% Guesswork';
  const currentSpend = record
    ? `$${Math.round(record.report.totalCurrentMonthlyUsd).toLocaleString('en-US')}/mo`
    : '—';
  const optimizedSpend = record
    ? `$${Math.round(record.report.totalOptimizedListMonthlyUsd).toLocaleString('en-US')}/mo`
    : '—';

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0b1120',
          color: '#f8fafc',
          padding: '56px 64px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                backgroundColor: '#10b981',
                color: '#0b1120',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '22px',
              }}
            >
              BC
            </div>
            <div style={{ fontSize: '28px', fontWeight: 700 }}>BurnCut by Meterline</div>
          </div>
          <div
            style={{
              fontSize: '20px',
              color: '#94a3b8',
              border: '1px solid #334155',
              borderRadius: '999px',
              padding: '8px 20px',
            }}
          >
            LLM Cost Audit
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ fontSize: '26px', color: '#94a3b8', fontWeight: 600 }}>
            Estimated Annual Savings (List Levers)
          </div>
          <div style={{ fontSize: '88px', fontWeight: 800, color: '#34d399', lineHeight: 1.05 }}>
            {annualSavings}
          </div>
          <div style={{ fontSize: '28px', color: '#cbd5e1' }}>
            {monthlySavings} saved — dropping from {currentSpend} to {optimizedSpend}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid #1e293b',
            paddingTop: '24px',
            fontSize: '20px',
            color: '#94a3b8',
          }}
        >
          <span>Model Downgrade · Routing · Prompt Caching · Batch</span>
          <span>burncut.meterline.dev</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
