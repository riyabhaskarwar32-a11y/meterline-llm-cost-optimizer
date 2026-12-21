# BurnCut by Meterline — LLM Cost Optimizer

**BurnCut** is a free, zero-login LLM API cost audit tool built for engineering leads and founders whose monthly AI bill is climbing on unoptimized frontier models. Describe your workload in plain English (or configure it manually) to get an instant, non-double-counted breakdown across model downgrades, easy-turn routing, prompt caching, 24-hour batch pricing, and Meterline committed capacity—complete with a shareable public URL and dynamic Open Graph card.

- **Live Deployed URL:** https://meterline-llm-cost-optimizer-5vod.netlify.app
- **Demo Video:** https://www.loom.com/share/c2b84195ea7349948cee7f32f616f6e4

---

## Screenshots



1. `docs/screenshots/01-intake-and-builder.png` —<img width="1905" height="906" alt="image" src="https://github.com/user-attachments/assets/6232ba26-dee4-4336-bc79-ecded61523c4" />

2. `docs/screenshots/02-results-and-levers.png` — <img width="1902" height="915" alt="Screenshot 2026-12-21 142804" src="https://github.com/user-attachments/assets/680ae628-c207-48bf-b417-0eccae05a412" />


3. `docs/screenshots/03-shareable-og-report.png` — <img width="1867" height="902" alt="Screenshot 2026-12-21 142841" src="https://github.com/user-attachments/assets/61b348c1-3bb9-4018-a632-2e5933cc072b" />


---

## Quick Start

### Prerequisites
- Node.js 20+ and npm
- Git
- Optional: Neon / Supabase PostgreSQL (`DATABASE_URL`), Resend API key (`RESEND_API_KEY`), and Google Gemini or OpenAI API key (`GEMINI_API_KEY` / `OPENAI_API_KEY`)

### 1. Install & Configure
```bash
npm install
cp .env.example .env.local
```

### 2. Run Locally
```bash
npm run dev
```
Open `http://localhost:3000`. Without `DATABASE_URL`, reports and rate-limit counters fall back to `.data/store.json` locally so you can test end-to-end immediately. Without an LLM key, the plain-English intake gracefully falls back to the manual form.

### 3. Run Quality Checks & Tests
```bash
npm run lint
npm run typecheck
npm test
```

### 4. Environment Variables

| Variable | Required? | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Production | Canonical origin for `/report/[id]` links and Open Graph tags |
| `DATABASE_URL` | Production | PostgreSQL connection string (Neon, Supabase, or Netlify DB) |
| `GEMINI_API_KEY` | Optional | Server-side key for Plain-English Intake (preferred cheap parser) |
| `OPENAI_API_KEY` | Optional | Alternative server-side key for Plain-English Intake |
| `LLM_INTAKE_DISABLED` | Optional | Set `true` to test manual-only fallback mode |
| `LLM_DAILY_CAP_USD` | Optional | Hard daily cap in USD for AI intake (default `5.00`) |
| `RESEND_API_KEY` | Optional | Transactional email delivery for saved report links |
| `RESEND_FROM_EMAIL` | Optional | Verified sender address for Resend |

### 5. Deploy (Vercel or Netlify)
- **Vercel:** Import the GitHub repo, add the environment variables above, and deploy. `db/schema.sql` auto-initializes on first DB request (or run it manually in your Neon/Supabase SQL editor).
- **Netlify:** `netlify.toml` is already configured with `@netlify/plugin-nextjs`. Link the repo, set environment variables in Site Settings, and deploy.

---

## Decisions (5 Key Trade-offs)

1. **Next.js App Router + Server Route Handlers over a separate Express backend:** Keeping UI, `/api/*` endpoints, SSR `/report/[id]` pages, and `next/og` image generation in one TypeScript codebase cuts deployment surface and eliminates CORS/secret-sharing boilerplate. Trade-off: tied to Node/serverless hosting, though easily portable across Vercel and Netlify.
2. **Strict waterfall cost math over independent per-lever percentages:** Many calculators multiply caching %, batch %, and downgrade % independently, inflating savings past 100%. BurnCut applies levers sequentially (`Downgrade -> Routing -> Caching -> Batch -> Meterline 20%`) so every dollar is conserved. Trade-off: caching savings look smaller on downgraded workloads, which may surprise users expecting inflated numbers—but builds CFO/VP-Eng trust.
3. **LLM restricted strictly to structured intake extraction (with Zod + manual fallback):** Using an LLM for math introduces hallucinated prices. Constraining AI solely to parsing plain-English descriptions into typed JSON—with `"Inferred"` badges before calculation—gives UX convenience without risking wrong numbers. Trade-off: users must click once to review inferred values before seeing results.
4. **Pre-flight daily spend reservation (`$5.00/day` hard cap) + IP rate limits over post-hoc billing alerts:** Checking and incrementing `daily_llm_spend` *before* calling Gemini/OpenAI guarantees concurrent traffic cannot blow past $5/day, falling back cleanly to the manual form when hit. Trade-off: adds one lightweight DB write per AI intake request.
5. **Inline SVG/CSS lever visualization over a third-party charting library:** Avoiding heavy chart bundles (`recharts`/`chart.js`) keeps mobile Lighthouse Performance high and eliminates client hydration overhead while remaining 100% keyboard and screen-reader accessible (`role="progressbar"`). Trade-off: less interactive hover tooltip polish than a canvas chart.
