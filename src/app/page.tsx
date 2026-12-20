import React from 'react';
import { ArrowDownRight, ShieldCheck, Zap } from 'lucide-react';
import { WorkloadCalculator } from '@/components/WorkloadCalculator';

const MOCKED_QUOTES = [
  {
    quote:
      'We were sending 180k daily support classifications to a flagship model. Switching that one cron job paid for three months of infra.',
    author: 'R. Menon',
    role: 'VP Engineering, B2B SaaS (Mocked launch feedback)',
  },
  {
    quote:
      'Most calculators ignore that caching and downgrades overlap. Showing the exact order of operations made our CFO trust the numbers.',
    author: 'K. Alvarez',
    role: 'Staff ML Engineer, Series A Fintech (Mocked launch feedback)',
  },
  {
    quote:
      'Ran our RAG pipeline through it in 45 seconds—ended up keeping frontier for synthesis while routing FAQ turns to Haiku.',
    author: 'D. Park',
    role: 'Founder, Developer Tools (Mocked launch feedback)',
  },
];

const FAQS = [
  {
    q: 'Is my data stored?',
    a: 'Your workload numbers and calculated report are stored only to power your shareable /report/[id] URL. Your plain-English prompt text is never persisted, and if you enter an email/company name to save a report, those fields are stored privately and stripped from the public share page.',
  },
  {
    q: 'How accurate is this?',
    a: 'Every model price, cache read/write multiplier, minimum cacheable prefix length, and 50% batch discount comes directly from official provider pricing pages (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Fireworks AI) and is documented in PRICING_SOURCES.md. Cost math is 100% deterministic TypeScript—no LLM guesses a single dollar.',
  },
  {
    q: 'Why does the order of levers matter?',
    a: 'Applying prompt caching to an expensive model you are about to replace inflates fake savings. BurnCut applies levers sequentially: (1) Model Downgrade, (2) Easy-Turn Routing, (3) Prompt Caching on remaining input tokens, (4) 24h Batch / Off-Peak discount, and (5) Meterline committed capacity.',
  },
  {
    q: 'Do I have to create an account or talk to sales?',
    a: 'No. You get the full per-line breakdown, top 3 alternatives, and lever chart with zero login. Email is optional after you see your numbers, and we only highlight a Meterline call if your stack can save over $1,000/month.',
  },
  {
    q: 'What if my setup is already optimized?',
    a: 'We tell you honestly. If your list-price savings are under $50/month, BurnCut says so instead of inventing fake percentages and lets you opt into price-drop alerts for your exact models.',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-emerald-400 font-mono text-sm font-bold">
              BC
            </div>
            <div>
              <span className="font-bold text-slate-900 tracking-tight">BurnCut</span>
              <span className="ml-1.5 text-xs font-medium text-slate-500">by Meterline</span>
            </div>
          </div>
          <nav aria-label="Primary" className="flex items-center gap-5 text-sm font-medium text-slate-600">
            <a href="#calculator" className="hover:text-slate-900">
              Calculator
            </a>
            <a href="#faq" className="hover:text-slate-900">
              FAQ
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 mb-4">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                Free LLM API Cost Audit · Zero Login
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                Cut your LLM API bill without guessing.
              </h1>
              <p className="mt-4 text-lg text-slate-600 leading-relaxed">
                Audit model downgrades, prompt caching, batch pricing, and smart routing across 6
                providers in 60 seconds—backed by published pricing.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <a
                  href="#calculator"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
                >
                  Audit My LLM Spend
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  100% deterministic math · No double-counted savings
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Calculator */}
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <WorkloadCalculator />
        </div>

        {/* Social Proof (explicitly labeled mocked) */}
        <section
          aria-labelledby="social-proof-heading"
          className="border-t border-slate-200 bg-white py-12"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
              <h2 id="social-proof-heading" className="text-xl font-bold text-slate-900">
                Built for engineers who actually pay the API bill
              </h2>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-mono text-slate-600">
                Sample / Mocked Pre-Launch Testimonials
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {MOCKED_QUOTES.map((item) => (
                <blockquote
                  key={item.author}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col justify-between"
                >
                  <p className="text-sm text-slate-700 leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
                  <footer className="mt-4 text-xs text-slate-500">
                    <strong className="text-slate-900">{item.author}</strong> — {item.role}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" aria-labelledby="faq-heading" className="border-t border-slate-200 py-12">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <h2 id="faq-heading" className="text-2xl font-bold text-slate-900 mb-6">
              Frequently Asked Questions
            </h2>
            <dl className="space-y-4">
              {FAQS.map((item) => (
                <div
                  key={item.q}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <dt className="text-base font-semibold text-slate-900">{item.q}</dt>
                  <dd className="mt-1.5 text-sm text-slate-600 leading-relaxed">{item.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2">
          <span>BurnCut by Meterline (Fictional assignment project)</span>
          <span>Published provider pricing checked Dec 2026</span>
        </div>
      </footer>
    </div>
  );
}
