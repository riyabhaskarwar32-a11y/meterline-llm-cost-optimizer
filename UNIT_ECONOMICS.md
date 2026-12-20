# Unit Economics — BurnCut by Meterline

## What a Converted Customer Is Worth to Meterline
Assume Meterline targets mid-market/growth teams whose BurnCut audit shows **>= $1,000/month** in list-price waste (meaning baseline spend is typically **$3,000–$15,000/month**):
- **Average Baseline Monthly API Spend of Qualified Leads:** **$6,000/mo**
- **Post-Optimization Spend Routed Through Meterline:** Assume BurnCut's architectural levers cut list spend by ~55% to **$2,700/mo**, and Meterline passes through a **20% committed-capacity discount** vs. list price (**$2,160/mo** billed to customer, **$25,920 ARR**).
- **Gross Margin Assumption:** Meterline buys wholesale/committed capacity at ~32% below list and runs a lightweight routing gateway (~2% infra cost), yielding **~12% net gross margin** on routed spend (`0.32 - 0.20 - 0.02 = 0.10` to `0.12`, or **~$260/mo gross profit** per customer, **$3,120/year**).
- **Retention Assumption:** Average customer lifetime of **24 months** (switching gateways + committed capacity creates sticky multi-model routing) => **LTV = $3,120 × 2 = $6,240** gross profit per customer. (If customers also expand AI volume 30% YoY, LTV exceeds **$7,500**.)

## Customer Acquisition Cost (CAC) by GTM Channel
- **Engineering-Led Content + Show HN + Product Hunt ($0 ad spend):** ~20 hours of founder/intern time valued at $75/hr = **$1,500** total effort yielding ~150 reports and ~2 paying customers => **Blended CAC ≈ $750**.
- **Direct Founder Outreach (30 custom audits):** ~10 hours ($750 effort) yielding ~2 paying customers => **CAC ≈ $375**.
- **Meterline Shadow-Proxy Referral Loop (existing waitlist/inbound):** Zero incremental media cost; marginal LLM intake + Resend + Postgres cost per report is **< $0.005/report**. Even at 1% report-to-paid conversion, **tool-infra CAC ≈ $0.50**, plus ~1.5 hours of Solutions Engineering call time ($150) per closed deal => **Fully loaded CAC ≈ $150–$400**.
- **LTV : CAC Ratio:** `$6,240 / $450 ≈ 13.8x` (healthy even if sales engineering takes 4x longer, staying > `5x`).

## Funnel Conversion Rates Required for Profitability
Let's trace the funnel from **1,000 completed BurnCut reports**:
1. **Report -> High-Savings Segment (`>= $1,000/mo`):** **20%** = `200` qualified reports.
2. **High-Savings Report -> Email Captured / Call Booked:** **15%** = `30` booked calls.
3. **Call Booked -> Paying Meterline Customer:** **25%** = `7.5` (~7–8) paying customers per 1,000 reports (**0.75% report-to-customer**).
4. **Unit Profit Check:** `7.5 customers × $6,240 LTV = $46,800` gross profit against ~`$3,500` total acquisition + SE call cost (payback in **< 2 months** of gross profit).
- **Break-even floor:** With fully loaded CAC around `$500` per customer and `$260/mo` gross margin, we only need **0.2% report-to-paid conversion** (`2` customers per `1,000` reports) and 2-month retention to break even.

## What Must Be True to Drive $1M ARR in 18 Months
Note the difference between **Gross Spend ARR** ($25,920/customer) and **Net Revenue / Gross Profit ARR** ($3,120/customer):
- **At $1M Net Gross-Profit ARR (~$8.3M routed API GMV):** Meterline needs **`$1,000,000 / $3,120 ≈ 321` active paying customers** (or `~160` customers if average routed spend is `$4,300/mo` instead of `$2,160/mo`).
- **Required Monthly Funnel by Month 12–18:** At `0.75%` report-to-customer conversion, driving `321` customers over 18 months requires **`~42,800` completed reports** total (~**2,400 reports/month**), OR improving call-booking + close rate via Shadow-Proxy telemetry to `2.0%` overall conversion (~**1,200 reports/month**).
- **Three core conditions:** (1) Virality of `/report/[id]` OG cards in engineering Slack/X channels keeps organic top-of-funnel > 1,500 audits/month, (2) average qualified lead routes >= `$2,500/mo` post-optimization, and (3) Meterline's routing gateway genuinely matches BurnCut's projected quality so churn stays under 3%/month.
