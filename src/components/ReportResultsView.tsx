import React from 'react';
import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { TASK_TYPE_LABELS } from '@/lib/models';
import type { CapabilityTier, WorkloadCostReport } from '@/lib/types';
import { LeverChart } from './LeverChart';

function usd(n: number): string {
  return `$${n.toLocaleString('en-US', {
    minimumFractionDigits: n > 0 && n < 10 ? 2 : 0,
    maximumFractionDigits: n > 0 && n < 10 ? 2 : 0,
  })}`;
}

function tierBadge(tier: CapabilityTier): { label: string; cls: string } {
  switch (tier) {
    case 3:
      return { label: 'Tier 3 · Frontier', cls: 'bg-slate-900 text-white' };
    case 2:
      return { label: 'Tier 2 · Mid', cls: 'bg-sky-100 text-sky-900' };
    case 1:
      return { label: 'Tier 1 · Economy', cls: 'bg-emerald-100 text-emerald-900' };
    default:
      return { label: 'Below Bar', cls: 'bg-slate-100 text-slate-600' };
  }
}

interface ReportResultsViewProps {
  report: WorkloadCostReport;
}

export function ReportResultsView({ report }: ReportResultsViewProps) {
  const listSavingsPct =
    report.totalCurrentMonthlyUsd > 0
      ? Math.round((report.totalListSavingsMonthlyUsd / report.totalCurrentMonthlyUsd) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Honesty / Threshold Banner */}
      {report.savingsBand === 'minimal' && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-slate-300 bg-white p-4 text-sm text-slate-700"
        >
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold text-slate-900">
              Your workload is already cost-efficient ({usd(report.totalListSavingsMonthlyUsd)}/mo
              in list-price savings).
            </p>
            <p className="mt-0.5 text-slate-600">
              We do not invent savings when your current model and settings are already close to
              optimal. Use the alert signup below to hear when providers drop prices on your stack.
            </p>
          </div>
        </div>
      )}

      {/* Headline KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Current Monthly Spend
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {usd(report.totalCurrentMonthlyUsd)}
            <span className="text-base font-normal text-slate-500">/mo</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {report.lineCount} workload {report.lineCount === 1 ? 'line' : 'lines'} at list
            rates
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Optimized Monthly Spend
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
            {usd(report.totalOptimizedListMonthlyUsd)}
            <span className="text-base font-normal text-slate-500">/mo</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Or{' '}
            <span className="font-semibold text-slate-800">
              {usd(report.totalWithMeterlineMonthlyUsd)}/mo
            </span>{' '}
            with Meterline (-20%)
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
            Annual Savings (List Levers)
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-800 tabular-nums">
            {usd(report.annualListSavingsUsd)}
            <span className="text-base font-normal text-emerald-700">/yr</span>
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-800">
            {usd(report.totalListSavingsMonthlyUsd)}/mo ({listSavingsPct}% reduction)
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 text-white shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            With Meterline Committed
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-400 tabular-nums">
            {usd(report.annualWithMeterlineSavingsUsd)}
            <span className="text-base font-normal text-slate-300">/yr</span>
          </p>
          <p className="mt-1 text-xs text-slate-300">
            Includes flat 20% committed-capacity discount
          </p>
        </div>
      </div>

      {/* Lever Chart */}
      <LeverChart levers={report.levers} currentMonthlyUsd={report.totalCurrentMonthlyUsd} />

      {/* Per-Line Breakdown + Top 3 Options */}
      <section aria-labelledby="line-breakdown-heading" className="space-y-5">
        <div>
          <h3 id="line-breakdown-heading" className="text-xl font-bold text-slate-900">
            Per-Workload Recommendations &amp; Top 3 Model Options
          </h3>
          <p className="text-sm text-slate-600">
            Every recommendation respects your task quality requirement and cites published rates.
          </p>
        </div>

        {report.lines.map((line) => (
          <article
            key={line.lineId}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-lg font-bold text-slate-900">{line.label}</h4>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {TASK_TYPE_LABELS[line.taskType]}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {line.requestsPerMonth.toLocaleString()} req/mo
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700">{line.reason}</p>
                {line.cachingSkippedReason && (
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-amber-800 bg-amber-50 px-2.5 py-1 rounded-md">
                    <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {line.cachingSkippedReason}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 px-4 py-3 border border-slate-200 shrink-0">
                <div>
                  <div className="text-xs text-slate-500">{line.currentModel.name}</div>
                  <div className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {usd(line.currentMonthlyUsd)}/mo
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <div>
                  <div className="text-xs text-emerald-700 font-medium">
                    {line.recommendedModel.name}
                    {line.routedSmallModel
                      ? ` + ${line.routedSmallModel.routedSharePct}% ${line.routedSmallModel.name}`
                      : ''}
                  </div>
                  <div className="font-mono text-base font-bold text-emerald-700 tabular-nums">
                    {usd(line.optimizedListMonthlyUsd)}/mo
                  </div>
                </div>
                <div className="pl-3 border-l border-slate-200">
                  <div className="text-xs text-slate-500">Save</div>
                  <div className="font-mono text-base font-bold text-emerald-700 tabular-nums">
                    {usd(line.listSavingsMonthlyUsd)}/mo
                  </div>
                </div>
              </div>
            </div>

            {/* Top 3 Model Comparison */}
            <div>
              <h5 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Top 3 Qualifying Models for This Task
              </h5>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {line.topOptions.map((opt, idx) => {
                  const badge = tierBadge(opt.taskTier);
                  return (
                    <div
                      key={opt.modelId}
                      className={`rounded-lg border p-3.5 ${
                        idx === 0
                          ? 'border-emerald-300 bg-emerald-50/40'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            {opt.modelName}
                          </div>
                          <div className="text-xs text-slate-500">{opt.providerName}</div>
                        </div>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-baseline justify-between">
                        <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                          {usd(opt.monthlyCostAtStandardUsd)}/mo
                        </span>
                        <span className="text-xs font-mono text-emerald-700">
                          {opt.monthlyDeltaUsd < 0
                            ? `${usd(Math.abs(opt.monthlyDeltaUsd))} cheaper`
                            : opt.monthlyDeltaUsd === 0
                              ? 'Same price'
                              : `+${usd(opt.monthlyDeltaUsd)}/mo`}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-600">{opt.tradeOff}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Methodology transparency */}
      <aside className="rounded-xl border border-slate-200 bg-slate-100/70 p-5 text-xs text-slate-600 space-y-1.5">
        <p className="font-semibold text-slate-800">How we keep the math honest:</p>
        {report.methodologyNotes.map((note, idx) => (
          <p key={idx}>• {note}</p>
        ))}
      </aside>
    </div>
  );
}
