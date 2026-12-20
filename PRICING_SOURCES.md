# Published Pricing Sources

Every per-token price, prompt caching multiplier, minimum cache prefix rule, and batch discount in `src/lib/models.ts` traces to the official provider pricing pages below.

---

## OpenAI
- GPT-6.3 Astra (Flagship): input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-17
- GPT-6.2 Sol (Mid-tier): input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-17
- GPT-6 Luna (Smallest): input $0.10 / output $0.50 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-17
- Prompt caching: write $8.00 / $2.00 / $0.10 (standard input rate) / read $0.40 / $0.10 / $0.01 per 1M tokens (min 1,024 tokens) — https://openai.com/api/pricing/ — checked 2026-12-17
- Batch API: 50% discount on standard input, output, and cached tokens (24h window) — https://openai.com/api/pricing/ — checked 2026-12-17

## Anthropic
- Claude Fable 5.2 (Ultra-Flagship): input $8.00 / output $40.00 per 1M tokens — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-17
- Claude Opus 5.5 (Flagship): input $4.00 / output $20.00 per 1M tokens — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-17
- Claude Sonnet 5.5 (Mid-tier): input $2.00 / output $10.00 per 1M tokens — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-17
- Claude Haiku 5.5 (Smallest, <=100K context): input $0.10 / output $0.50 per 1M tokens — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-17
- Prompt caching (5-min TTL): write 1.25x base ($10.00 / $5.00 / $2.50 / $0.125) / read $0.20 / $0.20 / $0.10 / $0.01 per 1M tokens (min 1,024 tokens) — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-17
- Message Batches API: flat 50% discount on input, output, and cache tokens — https://docs.anthropic.com/en/docs/about-claude/pricing — checked 2026-12-17

## Google Gemini
- Gemini 4 Neon (Flagship): input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Gemini 4 Hydrogen (Mid-tier): input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Gemini 3.5 Flash-Lite (Smallest): input $0.25 / output $1.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Prompt caching: Gemini 4 Neon/Hydrogen implicit read $0.20 / $0.075 per 1M tokens (min 4,096 tokens, no write surcharge); Flash-Lite explicit cache read $0.025 per 1M tokens (min 1,024 tokens) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Batch API: 50% discount on paid-tier input and output tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17

## Mistral AI
- Mistral Large 4 (Flagship): input $0.70 / output $2.10 per 1M tokens — https://mistral.ai/pricing#api-pricing — checked 2026-12-17
- Mistral Small 4 (Mid-tier): input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/pricing#api-pricing — checked 2026-12-17
- Ministral 3 (3B) (Smallest): input $0.10 / output $0.10 per 1M tokens — https://mistral.ai/pricing#api-pricing — checked 2026-12-17
- Prompt caching: write at standard input rate / read at 10% of input ($0.07 / $0.015 / $0.01 per 1M tokens) — https://mistral.ai/pricing#api-pricing — checked 2026-12-17
- Batch API: 50% discount on standard rates — https://mistral.ai/pricing#api-pricing — checked 2026-12-17

## DeepSeek
- DeepSeek V4 Pro (`deepseek-v4-pro`, Flagship): peak input $1.32 / output $3.96 per 1M tokens (off-peak: $0.66 / $1.98) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- DeepSeek V4.1 Flash (`deepseek-flash`, Mid/Fast): peak input $0.30 / output $1.20 per 1M tokens (off-peak: $0.15 / $0.60) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- Prompt caching: automatic context caching; peak cache hit $0.044 (V4 Pro) / $0.006 (Flash) per 1M tokens (write = cache-miss input rate, min 64 tokens) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- Off-Peak / Batch note: DeepSeek retired legacy `deepseek-chat`/`deepseek-reasoner` in 2026 and currently publishes 2 active V4 API models. Rather than a separate Batch API endpoint, DeepSeek offers 50% off-peak pricing outside 01:00–04:00 & 06:00–10:00 UTC Mon–Fri; BurnCut models 24h-tolerant jobs scheduled off-peak as an equivalent 50% discount.

## Fireworks AI (Open-Weight Llama Hosting)
- Llama 3.3 70B Instruct (Flagship dense): input $0.90 / output $0.90 per 1M tokens — https://fireworks.ai/pricing — checked 2026-12-17
- Llama 4 Maverick MoE (Mid-tier): input $0.22 / output $0.88 per 1M tokens — https://fireworks.ai/pricing — checked 2026-12-17
- Llama 3.1 8B Instruct (Smallest): input $0.15 / output $0.20 per 1M tokens — https://fireworks.ai/pricing — checked 2026-12-17
- Prompt caching & Batch: cache read ~50% of input ($0.45 / $0.11 / $0.075); Batch Inference API 50% off standard rates — https://fireworks.ai/pricing — checked 2026-12-17
- Provider selection note: Meta Llama serverless self-serve pricing on Groq shifted to enterprise/contact-sales in 2026, so BurnCut uses Fireworks AI where open-weight Llama rates remain publicly listed.
