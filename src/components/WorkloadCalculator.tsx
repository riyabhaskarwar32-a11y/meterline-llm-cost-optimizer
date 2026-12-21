'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Copy,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { calculateWorkloadCost } from '@/lib/cost-engine';
import {
  LLM_MODELS,
  PROVIDER_LABELS,
  QUALITY_LABELS,
  TASK_TYPE_LABELS,
  getModelById,
  getModelsByProvider,
} from '@/lib/models';
import type {
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadCostReport,
  WorkloadLineInput,
} from '@/lib/types';
import { LeadCapturePanel } from './LeadCapturePanel';
import { ReportResultsView } from './ReportResultsView';

const STORAGE_KEY = 'burncut_workload_v2';

const DEFAULT_LINES: WorkloadLineInput[] = [
  {
    id: 'line-1',
    label: 'Customer Support Bot',
    provider: 'deepseek',
    modelId: 'deepseek-v4-pro',
    requestsPerMonth: 40_000,
    avgInputTokens: 2_500,
    avgOutputTokens: 300,
    taskType: 'chat',
    qualityRequirement: 'frontier',
    repeatedPrefixPct: 35,
    batchEligiblePct: 0,
  },
  {
    id: 'line-2',
    label: 'Nightly Ticket Tagger',
    provider: 'openai',
    modelId: 'gpt-6-luna',
    requestsPerMonth: 200_000,
    avgInputTokens: 500,
    avgOutputTokens: 40,
    taskType: 'classification',
    qualityRequirement: 'cheapest',
    repeatedPrefixPct: 30,
    batchEligiblePct: 100,
  },
];

const SAMPLE_PROMPTS = [
  {
    label: 'Support bot + nightly ticket tagger',
    text: 'We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.',
  },
  {
    label: 'RAG docs assistant on Claude Opus',
    text: 'Our engineering Q&A bot uses Claude Opus for 120k queries/month with 4,000 input tokens of retrieved docs and a shared 1,500-token system prompt.',
  },
  {
    label: 'Lean Gemini Flash-Lite classifier',
    text: 'We classify 50k short webhook events per month on Gemini Flash-Lite, ~250 input tokens and 20 output tokens, already batched overnight.',
  },
];

function createEmptyLine(index: number): WorkloadLineInput {
  return {
    id: `line-${Date.now()}-${index}`,
    label: `Workload #${index + 1}`,
    provider: 'openai',
    modelId: 'gpt-6.2-sol',
    requestsPerMonth: 25_000,
    avgInputTokens: 1_200,
    avgOutputTokens: 250,
    taskType: 'chat',
    qualityRequirement: 'balanced',
    repeatedPrefixPct: 40,
    batchEligiblePct: 0,
  };
}

function InferredBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1.5 inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900">
      Inferred
    </span>
  );
}

export function WorkloadCalculator() {
  const [lines, setLines] = useState<WorkloadLineInput[]>(DEFAULT_LINES);
  const [hydrated, setHydrated] = useState(false);

  const [plainText, setPlainText] = useState('');
  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeError, setIntakeError] = useState<string | null>(null);
  const [reviewBanner, setReviewBanner] = useState<string | null>(null);

  const [report, setReport] = useState<WorkloadCostReport | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [savingReport, setSavingReport] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Persist form state across page reloads
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as WorkloadLineInput[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLines(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore quota errors
    }
  }, [lines, hydrated]);

  function updateLine(index: number, patch: Partial<WorkloadLineInput>) {
    setLines((prev) =>
      prev.map((line, idx) => {
        if (idx !== index) return line;
        const next = { ...line, ...patch };
        // Remove edited field keys from inferredFields once reviewed/changed
        if (next.inferredFields && next.inferredFields.length > 0) {
          const editedKeys = Object.keys(patch);
          next.inferredFields = next.inferredFields.filter((f) => !editedKeys.includes(f));
        }
        return next;
      }),
    );
  }

  function handleProviderChange(index: number, newProvider: ProviderId) {
    const providerModels = getModelsByProvider(newProvider);
    const firstModel = providerModels[0] ?? LLM_MODELS[0]!;
    updateLine(index, { provider: newProvider, modelId: firstModel.id });
  }

  function addLine() {
    if (lines.length >= 12) return;
    setLines((prev) => [...prev, createEmptyLine(prev.length)]);
  }

  function duplicateLine(index: number) {
    if (lines.length >= 12) return;
    const source = lines[index];
    if (!source) return;
    setLines((prev) => [
      ...prev,
      {
        ...source,
        id: `line-${Date.now()}-${prev.length}`,
        label: `${source.label} (Copy)`,
      },
    ]);
  }

  function removeLine(index: number) {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, idx) => idx !== index));
  }

  function resetDefaults() {
    setLines(DEFAULT_LINES);
    setReport(null);
    setReportId(null);
    setReviewBanner(null);
    setIntakeError(null);
    setFormError(null);
  }

  async function handlePlainEnglishParse(e: React.FormEvent) {
    e.preventDefault();
    if (plainText.trim().length < 10) {
      setIntakeError('Please describe your workload in at least 10 characters.');
      return;
    }

    setIntakeLoading(true);
    setIntakeError(null);
    setReviewBanner(null);
    setReport(null);
    setReportId(null);

    try {
      const res = await fetch('/api/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: plainText }),
      });
      const data = (await res.json()) as {
        error?: string;
        lines?: Array<Omit<WorkloadLineInput, 'id'>>;
        assumptionsNote?: string;
      };

      if (!res.ok || !data.lines || data.lines.length === 0) {
        setIntakeError(
          data.error ||
            'AI parser unavailable. Please verify or adjust your workload manually below.',
        );
        return;
      }

      const hydratedLines: WorkloadLineInput[] = data.lines.map((l, idx) => ({
        ...l,
        id: `ai-line-${Date.now()}-${idx}`,
      }));
      setLines(hydratedLines);
      setReviewBanner(
        data.assumptionsNote ||
          'Review the extracted fields below (yellow "Inferred" badges show estimated numbers) before calculating.',
      );
    } catch {
      setIntakeError(
        'Could not reach the AI intake endpoint. Please edit the manual form below — cost math works offline too.',
      );
    } finally {
      setIntakeLoading(false);
    }
  }

  async function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    try {
      // Deterministic client calculation for instant feedback
      const computed = calculateWorkloadCost(lines);
      setReport(computed);
      setReportId(null);
      setSavingReport(true);

      // Persist sanitized public report for shareable URL & OG preview
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lines }),
      });
      if (res.ok) {
        const saved = (await res.json()) as { id: string; report: WorkloadCostReport };
        setReportId(saved.id);
        setReport(saved.report);
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Check your workload inputs and try again.',
      );
    } finally {
      setSavingReport(false);
    }
  }

  const shareUrl =
    reportId && typeof window !== 'undefined'
      ? `${window.location.origin}/report/${reportId}`
      : reportId
        ? `/report/${reportId}`
        : null;

  return (
    <div id="calculator" className="space-y-8">
      {/* Step 1: Plain-English Intake */}
      <section
        aria-labelledby="intake-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <h2 id="intake-heading" className="text-lg font-bold text-slate-900">
              Option A: Describe your LLM stack in plain English
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500">
            AI parses only — 0% AI in cost math
          </span>
        </div>

        <form onSubmit={handlePlainEnglishParse} className="space-y-3">
          <div>
            <label htmlFor="plain-english-input" className="sr-only">
              Describe your LLM workload in plain English
            </label>
            <textarea
              id="plain-english-input"
              rows={3}
              maxLength={1500}
              value={plainText}
              onChange={(e) => setPlainText(e.target.value)}
              placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500">Try an example:</span>
                {SAMPLE_PROMPTS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => setPlainText(sample.text)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
              <span className="text-xs font-mono text-slate-400">
                {plainText.length}/1500
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={intakeLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              {intakeLoading ? 'Parsing workload...' : 'Extract Workload Fields'}
            </button>
            <span className="text-xs text-slate-500">
              You will review &amp; edit every extracted field before any math runs.
            </span>
          </div>
        </form>

        {intakeError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950"
          >
            <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Fell back to manual workload form</p>
              <p className="text-xs text-amber-900 mt-0.5">{intakeError}</p>
            </div>
          </div>
        )}

        {reviewBanner && (
          <div
            role="status"
            className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 p-3.5 text-sm text-emerald-950"
          >
            <p className="font-semibold">
              Extracted {lines.length} workload {lines.length === 1 ? 'line' : 'lines'} — review
              below before calculating
            </p>
            <p className="text-xs text-emerald-900 mt-0.5">{reviewBanner}</p>
          </div>
        )}
      </section>

      {/* Step 2: Structured Workload Form */}
      <form
        onSubmit={handleCalculate}
        aria-labelledby="manual-builder-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="manual-builder-heading" className="text-lg font-bold text-slate-900">
              Option B: Configure Workload Lines
            </h2>
            <p className="text-sm text-slate-600">
              6 providers, 18 models with published pricing. Inputs persist across page reloads.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetDefaults}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Sample
            </button>
            <button
              type="button"
              onClick={addLine}
              disabled={lines.length >= 12}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Workload Line
            </button>
          </div>
        </div>

        <div className="space-y-5">
          {lines.map((line, index) => {
            const providerModels = getModelsByProvider(line.provider);
            const selectedModel = getModelById(line.modelId);
            const inferred = new Set(line.inferredFields ?? []);

            return (
              <fieldset
                key={line.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <legend className="text-sm font-bold text-slate-900">
                    Workload Line #{index + 1}
                  </legend>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => duplicateLine(index)}
                      disabled={lines.length >= 12}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Duplicate
                    </button>
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLine(index)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-900"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label
                      htmlFor={`label-${line.id}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Workload name
                    </label>
                    <input
                      id={`label-${line.id}`}
                      type="text"
                      required
                      maxLength={80}
                      value={line.label}
                      onChange={(e) => updateLine(index, { label: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`provider-${line.id}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Current provider
                      <InferredBadge show={inferred.has('provider')} />
                    </label>
                    <select
                      id={`provider-${line.id}`}
                      value={line.provider}
                      onChange={(e) =>
                        handleProviderChange(index, e.target.value as ProviderId)
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    >
                      {Object.entries(PROVIDER_LABELS).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`model-${line.id}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Current model
                      <InferredBadge show={inferred.has('modelId')} />
                    </label>
                    <select
                      id={`model-${line.id}`}
                      value={line.modelId}
                      onChange={(e) => updateLine(index, { modelId: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    >
                      {providerModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.sizeTier})
                        </option>
                      ))}
                    </select>
                    {selectedModel && (
                      <p className="mt-1 text-[11px] font-mono text-slate-500">
                        ${selectedModel.inputPer1M.toFixed(2)} in / $
                        {selectedModel.outputPer1M.toFixed(2)} out per 1M
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor={`reqs-${line.id}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Requests / month
                      <InferredBadge show={inferred.has('requestsPerMonth')} />
                    </label>
                    <input
                      id={`reqs-${line.id}`}
                      type="number"
                      min={1}
                      max={1_000_000_000}
                      required
                      value={line.requestsPerMonth}
                      onChange={(e) =>
                        updateLine(index, {
                          requestsPerMonth: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`in-tok-${line.id}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Avg input tokens / req
                      <InferredBadge show={inferred.has('avgInputTokens')} />
                    </label>
                    <input
                      id={`in-tok-${line.id}`}
                      type="number"
                      min={1}
                      max={1_000_000}
                      required
                      value={line.avgInputTokens}
                      onChange={(e) =>
                        updateLine(index, {
                          avgInputTokens: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`out-tok-${line.id}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Avg output tokens / req
                      <InferredBadge show={inferred.has('avgOutputTokens')} />
                    </label>
                    <input
                      id={`out-tok-${line.id}`}
                      type="number"
                      min={1}
                      max={200_000}
                      required
                      value={line.avgOutputTokens}
                      onChange={(e) =>
                        updateLine(index, {
                          avgOutputTokens: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`task-${line.id}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Task type
                      <InferredBadge show={inferred.has('taskType')} />
                    </label>
                    <select
                      id={`task-${line.id}`}
                      value={line.taskType}
                      onChange={(e) =>
                        updateLine(index, { taskType: e.target.value as TaskType })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    >
                      {Object.entries(TASK_TYPE_LABELS).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`quality-${line.id}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Quality requirement
                      <InferredBadge show={inferred.has('qualityRequirement')} />
                    </label>
                    <select
                      id={`quality-${line.id}`}
                      value={line.qualityRequirement}
                      onChange={(e) =>
                        updateLine(index, {
                          qualityRequirement: e.target.value as QualityRequirement,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    >
                      {Object.entries(QUALITY_LABELS).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor={`prefix-${line.id}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Repeated prefix %
                        <InferredBadge show={inferred.has('repeatedPrefixPct')} />
                      </label>
                      <input
                        id={`prefix-${line.id}`}
                        type="number"
                        min={0}
                        max={100}
                        value={line.repeatedPrefixPct}
                        onChange={(e) =>
                          updateLine(index, {
                            repeatedPrefixPct: Math.min(
                              100,
                              Math.max(0, Number(e.target.value) || 0),
                            ),
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`batch-${line.id}`}
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        24h batchable %
                        <InferredBadge show={inferred.has('batchEligiblePct')} />
                      </label>
                      <input
                        id={`batch-${line.id}`}
                        type="number"
                        min={0}
                        max={100}
                        value={line.batchEligiblePct}
                        onChange={(e) =>
                          updateLine(index, {
                            batchEligiblePct: Math.min(
                              100,
                              Math.max(0, Number(e.target.value) || 0),
                            ),
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </fieldset>
            );
          })}
        </div>

        {formError && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {formError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <p className="text-xs text-slate-500">
            No login required. Results appear instantly below; email is optional afterwards.
          </p>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            Calculate Cost Breakdown
          </button>
        </div>
      </form>

      {/* Step 3: Results & Post-Result Lead Capture */}
      {report && (
        <div id="results" className="space-y-8 scroll-mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-bold text-slate-900">Your LLM Cost Optimization Report</h2>
            {savingReport ? (
              <span className="text-xs font-mono text-slate-500">
                Minting shareable public URL...
              </span>
            ) : shareUrl ? (
              <span className="text-xs font-mono text-emerald-700">
                Public URL ready to share
              </span>
            ) : null}
          </div>

          <ReportResultsView report={report} />
          <LeadCapturePanel reportId={reportId} report={report} shareUrl={shareUrl} />
        </div>
      )}
    </div>
  );
}
