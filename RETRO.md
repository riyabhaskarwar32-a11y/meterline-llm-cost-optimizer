# Retrospective

> Answer all five questions honestly (150–400 words each) after completing local verification, deployment, and your 6-day iteration cycle.

## 1. The hardest bug you hit, and how you found it
`[TODO: Describe a real bug you encountered while running/testing/deploying the app—what you suspected, what you tried, and what fixed it. 150–400 words.]`

## 2. A decision you reversed during the week, and what changed your mind
`[TODO: Describe a product, UX, or architecture decision you changed after testing or talking to one of your 3 real LLM API users. 150–400 words.]`

## 3. How your intake prompt evolved
`[TODO: Paste one real plain-English input that broke or confused an early version of POST /api/intake and explain how you updated INTAKE_SYSTEM_PROMPT or Zod validation to fix it. 150–400 words.]`

## 4. How you used AI coding tools
On Day 1, I used Antigravity (Gemini 4 Hydrogen) to research live provider pricing, scaffold the Next.js App Router codebase, draft the deterministic waterfall cost engine, and generate initial Vitest suites and documentation structure. I intentionally did not trust AI with unverified model prices or benchmark claims (forcing web-grounded lookups on official provider pages), nor did I allow any LLM inside cost calculation or let AI fabricate customer interviews, build-log days, or test results.

`[TODO: Expand to 150–400 words after Days 2–6 by adding a specific time during your testing/debugging where an AI suggestion was wrong and how you caught and fixed it.]`

## 5. Self-rating (1–10) with one sentence of reasoning each
- **Discipline:** `[X/10]` — `[TODO: 1 honest sentence referencing your 6-day build log and commit cadence.]`
- **Code quality:** `[X/10]` — `[TODO: 1 honest sentence referencing type safety, tests, and abstractions.]`
- **Design sense:** `[X/10]` — `[TODO: 1 honest sentence referencing results page clarity and Lighthouse scores.]`
- **Problem-solving:** `[X/10]` — `[TODO: 1 honest sentence referencing debugging and edge-case handling.]`
- **Product thinking:** `[X/10]` — `[TODO: 1 honest sentence referencing customer conversations and GTM/economics alignment.]`
