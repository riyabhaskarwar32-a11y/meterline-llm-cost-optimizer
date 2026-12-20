# Build Log

> Note: Entries must match real work done across all 6 days and align with `git log --pretty=format:"%ad" --date=short | sort -u | wc -l` (commits on at least 5 distinct calendar days). Update Days 2–6 truthfully as you test, interview users, deploy, and iterate.

## Day 1 — 2026-12-17
**Hours worked:** 3.5
**Shipped today:** Researched late-2026 official API pricing and benchmarks across all 6 providers (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Fireworks AI); scaffolded Next.js 15 + TypeScript + Tailwind app (`burncut`); implemented deterministic waterfall cost engine (`src/lib/cost-engine.ts`), Zod schemas, `/api/intake` with `$5/day` cap + 8s timeout + manual fallback, `/api/reports`, `/api/leads` with Resend email, dynamic `/report/[id]/opengraph-image.tsx`, 10 Vitest unit tests, GitHub Actions CI, and core engineering/GTM docs.
**Learned:** Groq moved public Llama self-serve pricing to contact-sales and DeepSeek retired legacy model aliases in favor of `deepseek-v4-pro` and `deepseek-flash` with peak/off-peak schedules—verifying official pricing pages before coding prevented stale numbers. Also, applying prompt caching *after* model downgrade and routing prevents absurd double-counted savings.
**Stuck on:** Node.js and Git are not yet installed in the local Windows environment, so `npm install`, `npm test`, live deployment, and Git day-1 commit need to be run right after installing Node 20+ and Git.
**Tomorrow:** Install Node.js 20+ and Git, initialize repo and push Day 1–2 commits, run `npm test` + `npm run lint` + `npm run build`, configure Neon Postgres + Gemini API key + Resend, and schedule first customer conversation.

## Day 2 — YYYY-MM-DD
**Hours worked:** [TODO]
**Shipped today:** [TODO: e.g., Run Vitest & Next build, fix any type/lint edge cases, connect Neon DB and deploy preview to Vercel/Netlify]
**Learned:** [TODO]
**Stuck on:** [TODO]
**Tomorrow:** [TODO]

## Day 3 — YYYY-MM-DD
**Hours worked:** [TODO]
**Shipped today:** [TODO: e.g., Conduct customer interviews 1 & 2, refine intake heuristics or UI friction discovered in testing]
**Learned:** [TODO]
**Stuck on:** [TODO]
**Tomorrow:** [TODO]

## Day 4 — YYYY-MM-DD
**Hours worked:** [TODO]
**Shipped today:** [TODO: e.g., Conduct customer interview 3, verify Lighthouse mobile scores >= 85/90/90 on live URL, test Open Graph preview card]
**Learned:** [TODO]
**Stuck on:** [TODO]
**Tomorrow:** [TODO]

## Day 5 — YYYY-MM-DD
**Hours worked:** [TODO]
**Shipped today:** [TODO: e.g., Polish edge cases, add 3+ live screenshots and demo video, finalize CUSTOMER_CONVERSATIONS.md]
**Learned:** [TODO]
**Stuck on:** [TODO]
**Tomorrow:** [TODO]

## Day 6 — YYYY-MM-DD
**Hours worked:** [TODO]
**Shipped today:** [TODO: e.g., Final green CI check on main, complete RETRO.md, verify all deliverables and submit form]
**Learned:** [TODO]
**Stuck on:** [TODO]
**Tomorrow:** Submission complete.
