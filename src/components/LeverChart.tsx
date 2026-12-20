import React from 'react';
import type { LeverBreakdown } from '@/lib/types';

function formatUsd(amount: number): string {
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: amount < 10 && amount > 0 ? 2 : 0,
    maximumFractionDigits: amount < 10 && amount > 0 ? 2 : 0,
  })}`;
}

interface LeverChartProps {
  levers: LeverBreakdown;
  currentMonthlyUsd: number;
}

export function LeverChart({ levers, currentMonthlyUsd }: LeverChartProps) {
  const items = [
    {
      key: 'downgrade',
      label: 'Model Downgrade',
      value: levers.downgradeUsd,
      colorClass: 'bg-emerald-600',
      description: 'Cheapest model meeting your task quality bar',
    },
    {
      key: 'routing',
      label: 'Easy-Turn Routing',
      value: levers.routingUsd,
      colorClass: 'bg-teal-500',
      description: 'Route simple requests to economy models',
    },
    {
      key: 'caching',
      label: 'Prompt Caching',
      value: levers.cachingUsd,
      colorClass: 'bg-sky-600',
      description: 'Provider prefix caching on post-routing traffic',
    },
    {
      key: 'batch',
      label: '24h Batch / Off-Peak',
      value: levers.batchUsd,
      colorClass: 'bg-indigo-600',
      description: '50% async discount on delay-tolerant jobs',
    },
    {
      key: 'meterline',
      label: 'Meterline Committed (+20%)',
      value: levers.meterlineCommittedUsd,
      colorClass: 'bg-slate-800',
      description: 'Flat 20% committed-use discount on remaining spend',
    },
  ];

  const maxVal = Math.max(1, ...items.map((i) => i.value));

  return (
    <section
      aria-labelledby="lever-chart-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
        <div>
          <h3 id="lever-chart-heading" className="text-lg font-semibold text-slate-900">
            Savings Contribution by Lever (Monthly)
          </h3>
          <p className="text-sm text-slate-600">
            Applied sequentially so no dollar is counted twice.
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500">
          Baseline: {formatUsd(currentMonthlyUsd)}/mo
        </span>
      </div>

      <div className="space-y-4">
        {items.map((item) => {
          const widthPct = item.value > 0 ? Math.max(3, Math.round((item.value / maxVal) * 100)) : 0;
          const pctOfBaseline =
            currentMonthlyUsd > 0 ? Math.round((item.value / currentMonthlyUsd) * 100) : 0;

          return (
            <div key={item.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <div>
                  <span className="font-medium text-slate-900">{item.label}</span>
                  <span className="hidden sm:inline text-slate-500"> — {item.description}</span>
                </div>
                <div className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatUsd(item.value)}/mo{' '}
                  <span className="text-xs font-normal text-slate-500">({pctOfBaseline}%)</span>
                </div>
              </div>
              <div
                className="h-3 w-full rounded-full bg-slate-100 overflow-hidden"
                role="progressbar"
                aria-label={`${item.label}: ${formatUsd(item.value)} per month`}
                aria-valuenow={Math.round(item.value)}
                aria-valuemin={0}
                aria-valuemax={Math.round(maxVal)}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${item.colorClass}`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
