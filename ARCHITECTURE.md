# System Architecture — BurnCut by Meterline

## System Diagram

```mermaid
flowchart LR
    U[Visitor Browser] -->|1. Plain English| API_IN[/POST /api/intake/]
    API_IN -->|Rate limit + $5/day cap check| DB[(Postgres / Local Fallback)]
    API_IN -->|8s timeout, JSON mode| LLM[Gemini / OpenAI API]
    LLM -->|Raw JSON| ZOD[Zod Schema Validator]
    ZOD -->|Valid: Inferred badges| UI[Workload Builder UI]
    ZOD -.->|Fail / Timeout / Cap Hit| UI

    UI -->|2. Deterministic Audit| ENG[TypeScript Cost Engine]
    UI -->|3. Persist Public Snapshot| API_REP[/POST /api/reports/]
    API_REP --> DB

    UI -->|4. Post-Result Email Lead| API_LEAD[/POST /api/leads/]
    API_LEAD --> DB
    API_LEAD --> RESEND[Resend Email API]

    SHARE[Public /report/id] --> DB
    SHARE --> OG[/report/id/opengraph-image/]
```

---

## Data Flow: Plain-English Input to Final Report

1. **Intake (Optional AI Step):** The visitor types a natural-language description (max 1,500 chars) into the intake box. `POST /api/intake` checks the per-IP rate limit (12 req/hr) and reserves worst-case token cost (`$0.005`) against the `$5.00/day` global circuit breaker in `daily_llm_spend`.
2. **Validation & Review Gate:** The upstream LLM response is stripped of optional code fences and parsed through `llmIntakeOutputSchema` (`zod`). If valid, fields are loaded into the form with explicit `"Inferred"` badges so the engineer reviews/edits token counts before any calculation runs. If the LLM times out (8s `AbortController`), fails schema validation, or hits the daily cap, the UI displays a clear banner and falls back to the manual form.
3. **Deterministic Calculation:** Clicking **Calculate Cost Breakdown** runs `calculateWorkloadCost()` synchronously in pure TypeScript (`src/lib/cost-engine.ts`) using published model prices (`src/lib/models.ts`). No LLM participates in cost or recommendation logic.
4. **Sanitized Report Persistence & OG Image:** `POST /api/reports` validates the workload lines with Zod, re-runs the deterministic engine server-side, and stores a sanitized `PublicReportRecord` (no email, no company name) in `reports`. The returned short ID powers `/report/[id]` and `/report/[id]/opengraph-image`.
5. **Post-Result Lead Capture:** Only after viewing results can the user submit `POST /api/leads` with email and optional company/role/spend band (protected by IP rate limit + honeypot field). Leads are stored in the private `leads` table and emailed via Resend.

---

## Stack Choice & Justification

- **Next.js 15 (App Router) + TypeScript:** Single full-stack codebase combining static/SSR performance, built-in API Route Handlers (keeping `GEMINI_API_KEY`, `OPENAI_API_KEY`, `DATABASE_URL`, and `RESEND_API_KEY` strictly server-side), and native `next/og` `ImageResponse` for dynamic Open Graph cards.
- **Tailwind CSS (no heavy UI/chart library):** Keeps the mobile bundle lean for Lighthouse Performance >= 85 while delivering high-contrast accessible components (Accessibility >= 90).
- **Neon Serverless Postgres (`@neondatabase/serverless`) + Zod:** Zero-cold-start HTTP Postgres driver that works cleanly on both Vercel and Netlify serverless functions, paired with runtime Zod validation at every trust boundary.
- **Resend REST API:** Direct `fetch` integration avoids SDK bloat while sending clean HTML transactional emails with the report permalink.

---

## Keeping LLM Cost and Latency Bounded

1. **Strict Input & Output Token Caps:** Plain-English descriptions are capped at `1,500` characters (`~375` tokens); `maxOutputTokens` is capped at `900`. A single request on `gemini-2.5-flash` / `gpt-4o-mini` costs `< $0.002`.
2. **8-Second Timeout (`AbortController`):** Upstream LLM calls abort cleanly at 8s and immediately return `504` so the client falls back to the manual form without hanging.
3. **Per-IP Rate Limit + `$5.00/day` Hard Circuit Breaker:** `checkRateLimit` limits each IP to 12 intake requests/hour. `reserveDailyLlmBudget` performs an atomic pre-flight reservation (`usd_spent + 0.005 <= 5.00`) *before* calling the provider, preventing concurrent bursts from exceeding `$5/day`.
4. **Kill Switch:** Setting `LLM_INTAKE_DISABLED=true` disables AI intake instantly without affecting deterministic calculations or report sharing.

---

## Scaling to 10,000 Reports / Day

At 10,000 reports/day (~0.12 req/sec average, ~2–3 req/sec peak):
1. **Move Rate Limiting to Redis / Upstash:** Replace Postgres row upserts in `rate_limits` with Redis `INCR` + `EXPIRE` sliding windows to avoid write contention on hot buckets.
2. **Cache Intake Extractions:** Hash normalized plain-English descriptions (`SHA-256`) in Redis so identical sample prompts or repeated descriptions serve cached JSON in `<10ms` with `$0` LLM spend.
3. **Add Edge Caching for OG Images & Public Reports:** Add `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800` on immutable `/report/[id]` pages and `/opengraph-image` responses (reports are append-only snapshots).
4. **Async Email Queue:** Offload Resend HTTP calls to a background queue (Inngest / QStash / Netlify Background Functions) so `/api/leads` responds in `<50ms` even if Resend experiences latency spikes.
5. **Automated Pricing Sync Job:** Replace static `src/lib/models.ts` constants with a daily CI check + versioned pricing snapshot table so historical shared reports preserve the pricing date they were calculated under.
