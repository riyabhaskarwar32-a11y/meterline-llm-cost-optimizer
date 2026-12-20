# Go-To-Market Plan — BurnCut by Meterline

## Exact Target User
**Head of Engineering / VP Engineering (or Technical Co-Founder) at a Seed to Series B B2B SaaS company (10–80 employees)** that shipped AI features 3–12 months ago and is now spending **$3,000–$35,000/month** on OpenAI or Anthropic APIs. They do not have a dedicated ML Infra team yet.

## The Moment They Need This Tool
Their monthly cloud/API invoice just jumped 40–100% after onboarding two mid-market customers or launching a background classification/summarisation job, and the CEO/CFO asked in Monday's leadership sync: *"Why is our OpenAI bill $9,400 this month?"* That afternoon, they search Google/HN/Reddit for `"how to reduce OpenAI API bill"`, `"Claude Sonnet vs Haiku cost"`, or `"LLM prompt caching savings calculator"`.

## Where They Spend Time Online
1. **Hacker News** (front page Show HN + comments on LLM infra threads)
2. **Newsletters:** *The Pragmatic Engineer* (Gergely Orosz), *Latent Space* (swyx), *TLDR AI*, and *Ben's Bites*
3. **Discord & Slack Communities:** Latent Space Discord, MLOps Community Slack (`#llm-ops`), Anthropic/OpenAI developer Discords, and CTO/Founder Slacks (e.g., Rands Leadership Slack)
4. **X (Twitter) Lists:** AI Engineering practitioners (Simon Willison, swyx, Hamel Husain, Jason Liu) rather than hype influencers

## First 100 Users in 30 Days ($0 Paid Budget)
1. **Days 1–5 — "Roast Your LLM Bill" Open Benchmarks on X & HN:** Publish three concrete, reproducible case studies built with BurnCut (e.g., *"How a 40k-chat support bot + 200k-ticket tagger drops from $2,400/mo to $140/mo without touching quality"*), linking directly to live `/report/[id]` URLs so engineers inspect the exact waterfall math.
2. **Days 6–12 — Direct Value-First Outreach to 30 Founders:** Search GitHub/Product Hunt launches from the last 90 days using AI SDKs (`openai`, `@anthropic-ai/sdk`). DM or email founders a custom BurnCut report modeled on their public feature set—zero sales pitch, just the shareable link.
3. **Days 13–20 — Show HN + Product Hunt Launch:** Launch with the exact non-double-counting methodology as the hook (engineers upvote tools that openly explain *why* caching savings shrink after a model downgrade). Ask our 3–5 early design-partner users to share their real `/report/[id]` cards in the thread.
4. **Days 21–30 — Community Guest Teardowns:** Post a concise cost-audit breakdown inside MLOps Community Slack and Latent Space Discord, offering free 5-minute stack reviews using BurnCut and feeding anonymized savings cards back to X.

## One Unfair Distribution Channel Only Meterline Could Use
**Meterline's Routing Gateway "Shadow Audit" for Prospect Logs:** Meterline already operates an API routing gateway and committed-capacity desk. Prospective customers on the free tier—or teams sending a 24-hour mirror sample of anonymized request metadata (model name, token counts, system prompt prefix hash, latency tolerance) through Meterline's proxy—automatically receive a pre-filled BurnCut `/report/[id]` showing *exact* realized waste from their own production traffic, not estimates. No standalone calculator can beat a report generated from live proxy telemetry.

## What Good Week-1 Numbers Look Like
- **120+ unique visitors** from initial X/Slack posts (no paid ads)
- **45+ completed audits** (`>= 37%` visitor-to-report rate)
- **12+ shared `/report/[id]` links** copied or opened by a second IP (viral loop proof)
- **6+ qualified email captures**, with **2+ stacks > $1,000/mo savings** requesting a Meterline review
