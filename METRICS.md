# Product Metrics — BurnCut by Meterline

## North Star Metric
**Qualified High-Savings Reports Shared or Saved per Week (`>= $1,000/mo` identified savings with either an email captured or a `/report/[id]` viewed by a second visitor).**

**Why this metric (and not DAU):** Most engineering teams only audit their LLM architecture 2–4 times a year (after a bill spike, a new feature launch, or a major model release). Measuring Daily Active Users would reward superficial tinkering or bots rather than real buying intent. A report that finds `>= $1,000/mo` in waste *and* gets emailed to a founder or shared internally in Slack signals both genuine product value and a high-intent Meterline lead.

---

## 3 Input Metrics That Drive the North Star
1. **Landing-to-Completed-Report Rate (`%` of sessions that click Calculate and produce a report):** Measures whether plain-English intake + sample presets remove friction from estimating token counts.
2. **Share & Save Rate (`%` of completed reports where the user either copies/shares `/report/[id]` or submits their email):** Measures trust in the deterministic math and visual clarity of the results page.
3. **Plain-English Intake Completion & Edit Rate (`%` of AI-parsed drafts that proceed to calculation without abandoning):** Measures whether the LLM parser + `"Inferred"` review flow actually helps users instead of slowing them down or failing validation.

---

## What We Would Instrument First
1. **Funnel Events (Server + Privacy-Safe Client Events):**
   - `intake_submitted` / `intake_succeeded` / `intake_fallback_triggered` (with `reason`: `timeout | invalid_output | daily_cap`)
   - `report_calculated` (recording `savings_band: minimal | moderate | high`, `line_count`, and whether AI intake was used)
   - `report_shared_viewed` (distinct referrers/visitors hitting `/report/[id]`)
   - `lead_submitted` (separated by `wants_meterline_call` vs `wants_price_alerts`)
2. **Why first:** Without distinguishing `intake_fallback_triggered` and `savings_band`, we wouldn't know if low conversion came from AI parser bugs or simply attracting tiny `< $50/mo` hobby workloads.

---

## What Number Would Make Us Change Direction
- **If Landing-to-Completed-Report drops below `20%`** after 200 visitors, the intake form is still too tedious—we would shift immediately to **CSV usage import** (OpenAI/Anthropic console export) as the primary entry point instead of plain-English/manual entry.
- **If `< 10%` of completed reports have `>= $500/mo` spend**, our distribution channels are reaching hobbyists rather than Series A+ engineering teams—we would stop broad social posting and pivot to direct CTO/VP-Eng teardowns and Meterline shadow-proxy audits.
