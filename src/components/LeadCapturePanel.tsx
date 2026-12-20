'use client';

import React, { useState } from 'react';
import { Check, Copy, Mail, PhoneCall, Bell } from 'lucide-react';
import type { WorkloadCostReport } from '@/lib/types';

interface LeadCapturePanelProps {
  reportId: string | null;
  report: WorkloadCostReport;
  shareUrl: string | null;
}

export function LeadCapturePanel({ reportId, report, shareUrl }: LeadCapturePanelProps) {
  const isHighSavings = report.savingsBand === 'high';
  const isMinimalSavings = report.savingsBand === 'minimal';

  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [role, setRole] = useState('');
  const [monthlySpendBand, setMonthlySpendBand] = useState('');
  const [wantsMeterlineCall, setWantsMeterlineCall] = useState(isHighSavings);
  const [wantsPriceAlerts, setWantsPriceAlerts] = useState(isMinimalSavings);
  const [website, setWebsite] = useState(''); // Honeypot

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleCopyShareLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reportId) {
      setError('Generating shareable report ID — please wait a moment and try again.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId,
          email,
          companyName,
          role,
          monthlySpendBand,
          wantsPriceAlerts,
          wantsMeterlineCall,
          website,
        }),
      });
      const data = (await res.json()) as { error?: string; emailNote?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to save report right now.');
        return;
      }
      setSavedMessage(data.emailNote || 'Report saved!');
    } catch {
      setError('Network error while saving report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="save-report-heading"
      className={`rounded-xl border p-6 shadow-sm ${
        isHighSavings
          ? 'border-emerald-300 bg-emerald-50/70'
          : isMinimalSavings
            ? 'border-slate-200 bg-white'
            : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="max-w-xl">
          {isHighSavings ? (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1 text-xs font-semibold text-white mb-3">
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              High-Savings Stack ($1,000+/mo)
            </div>
          ) : isMinimalSavings ? (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-white mb-3">
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              Already Efficient Setup
            </div>
          ) : null}

          <h3 id="save-report-heading" className="text-xl font-bold text-slate-900">
            {isHighSavings
              ? 'Save your report & unlock 20% extra with Meterline'
              : isMinimalSavings
                ? 'Your stack is already lean — get price-drop alerts instead'
                : 'Email yourself this report or share with your team'}
          </h3>
          <p className="mt-1.5 text-sm text-slate-600">
            {isHighSavings
              ? `On top of your $${Math.round(report.totalListSavingsMonthlyUsd).toLocaleString()}/mo list optimizations, Meterline's committed-use capacity & routing gateway cuts another $${Math.round(report.levers.meterlineCommittedUsd).toLocaleString()}/mo.`
              : isMinimalSavings
                ? 'We found less than $50/mo in list-price waste, so we will not invent fake savings. Leave your email and we will notify you only when providers cut prices for models in your stack.'
                : 'Get a clean permalink in your inbox. Your public share link strips email and company details automatically.'}
          </p>
        </div>

        {shareUrl && (
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={shareUrl}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Open Public Link
            </a>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy URL
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {savedMessage ? (
        <div
          role="status"
          className="mt-5 rounded-lg border border-emerald-200 bg-white p-4 text-sm text-emerald-900"
        >
          <p className="font-semibold">{savedMessage}</p>
          {shareUrl && (
            <p className="mt-1 font-mono text-xs text-slate-600 break-all">{shareUrl}</p>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="lead-email" className="block text-xs font-medium text-slate-700 mb-1">
              Work or personal email *
            </label>
            <input
              id="lead-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label htmlFor="lead-company" className="block text-xs font-medium text-slate-700 mb-1">
              Company (optional, never public)
            </label>
            <input
              id="lead-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme AI"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label htmlFor="lead-role" className="block text-xs font-medium text-slate-700 mb-1">
              Role (optional)
            </label>
            <input
              id="lead-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="CTO / Staff Engineer"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div>
            <label htmlFor="lead-spend" className="block text-xs font-medium text-slate-700 mb-1">
              Monthly LLM spend (optional)
            </label>
            <select
              id="lead-spend"
              value={monthlySpendBand}
              onChange={(e) => setMonthlySpendBand(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            >
              <option value="">Prefer not to say</option>
              <option value="under_500">Under $500 / mo</option>
              <option value="500_to_2k">$500 – $2,000 / mo</option>
              <option value="2k_to_10k">$2,000 – $10,000 / mo</option>
              <option value="10k_to_50k">$10,000 – $50,000 / mo</option>
              <option value="over_50k">$50,000+ / mo</option>
            </select>
          </div>

          {/* Honeypot input hidden from visual and assistive users */}
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="lead-website">Website</label>
            <input
              id="lead-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap gap-5 text-sm text-slate-700">
              {isHighSavings && (
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wantsMeterlineCall}
                    onChange={(e) => setWantsMeterlineCall(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                  />
                  Request a 15-min Meterline committed-capacity review
                </label>
              )}
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wantsPriceAlerts}
                  onChange={(e) => setWantsPriceAlerts(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                />
                Alert me when providers cut prices for my stack
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting || !reportId}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              {submitting
                ? 'Saving...'
                : isMinimalSavings
                  ? 'Notify Me on Price Drops'
                  : 'Email Me This Report'}
            </button>
          </div>

          {error && (
            <p role="alert" className="sm:col-span-2 lg:col-span-4 text-sm text-red-700">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
