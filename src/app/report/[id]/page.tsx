import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Share2 } from 'lucide-react';
import { ReportResultsView } from '@/components/ReportResultsView';
import { getPublicReportById } from '@/lib/storage';

interface ReportPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ReportPageProps): Promise<Metadata> {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    return {
      title: 'Report Not Found — BurnCut by Meterline',
    };
  }

  const annualSavings = Math.round(record.report.annualListSavingsUsd).toLocaleString('en-US');
  const monthlySavings = Math.round(record.report.totalListSavingsMonthlyUsd).toLocaleString(
    'en-US',
  );
  const currentMonthly = Math.round(record.report.totalCurrentMonthlyUsd).toLocaleString('en-US');
  const optimizedMonthly = Math.round(record.report.totalOptimizedListMonthlyUsd).toLocaleString(
    'en-US',
  );

  const title = `Save $${annualSavings}/yr on LLM APIs — BurnCut Report`;
  const description = `Monthly LLM spend drops from $${currentMonthly} to $${optimizedMonthly} (-$${monthlySavings}/mo) across ${record.report.lineCount} workload lines.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      url: `/report/${id}`,
      images: [
        {
          url: `/report/${id}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`/report/${id}/opengraph-image`],
    },
  };
}

export default async function PublicReportPage({ params }: ReportPageProps) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    notFound();
  }

  // Strictly public: only workload lines, models, volumes, and deterministic savings are rendered.
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-emerald-400 font-mono text-sm font-bold">
              BC
            </div>
            <div>
              <span className="font-bold text-slate-900 tracking-tight">BurnCut</span>
              <span className="ml-1.5 text-xs font-medium text-slate-500">by Meterline</span>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Audit Your Own Stack
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/80 px-3 py-1 text-xs font-medium text-slate-700 mb-2">
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Public Shared Report · Email &amp; Company Stripped
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              LLM Workload Optimization Report
            </h1>
            <p className="mt-1 text-xs font-mono text-slate-500">
              Report ID: {record.id} · Generated {new Date(record.createdAt).toUTCString()}
            </p>
          </div>
        </div>

        <ReportResultsView report={record.report} />

        {record.report.savingsBand === 'high' && (
          <section className="rounded-xl border border-emerald-300 bg-emerald-50 p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                High-savings stack? Capture an extra 20% with Meterline.
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Meterline pairs committed-use capacity with automated model routing so teams never
                overpay for frontier tokens.
              </p>
            </div>
            <Link
              href="/"
              className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Run Your Own Audit
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}
