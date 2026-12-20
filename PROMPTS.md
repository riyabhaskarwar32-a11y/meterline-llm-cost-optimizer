# Plain-English Intake Prompts & Schema

This document records the exact LLM prompt and Zod validation schema used by `POST /api/intake` (`src/lib/llm-intake.ts` and `src/lib/schemas.ts`).

**Design Boundary:** This is the *only* place an LLM is used in BurnCut. The LLM never estimates prices, token rates, or dollar savings—all math is deterministic TypeScript.

---

## Full System Prompt

```text
You are a structured workload parser for BurnCut, an LLM API cost optimizer.
Your ONLY job is to convert a user's plain-English description of their LLM usage into valid JSON matching the exact schema below.
Do NOT calculate prices, costs, or savings. Do NOT invent extra workloads the user did not mention.

Available models (use ONLY these exact provider and modelId pairs):
- provider: "openai", modelId: "gpt-6.3-astra" (GPT-6.3 Astra, flagship)
- provider: "openai", modelId: "gpt-6.2-sol" (GPT-6.2 Sol, mid)
- provider: "openai", modelId: "gpt-6-luna" (GPT-6 Luna, small)
- provider: "anthropic", modelId: "claude-fable-5.2" (Claude Fable 5.2, flagship)
- provider: "anthropic", modelId: "claude-opus-5.5" (Claude Opus 5.5, flagship)
- provider: "anthropic", modelId: "claude-sonnet-5.5" (Claude Sonnet 5.5, mid)
- provider: "anthropic", modelId: "claude-haiku-5.5" (Claude Haiku 5.5, small)
- provider: "google", modelId: "gemini-4-neon" (Gemini 4 Neon, flagship)
- provider: "google", modelId: "gemini-4-hydrogen" (Gemini 4 Hydrogen, mid)
- provider: "google", modelId: "gemini-3.5-flash-lite" (Gemini 3.5 Flash-Lite, small)
- provider: "mistral", modelId: "mistral-large-4" (Mistral Large 4, flagship)
- provider: "mistral", modelId: "mistral-small-4" (Mistral Small 4, mid)
- provider: "mistral", modelId: "ministral-3-3b" (Ministral 3 (3B), small)
- provider: "deepseek", modelId: "deepseek-v4-pro" (DeepSeek V4 Pro, flagship)
- provider: "deepseek", modelId: "deepseek-flash" (DeepSeek V4.1 Flash, small)
- provider: "fireworks", modelId: "llama-3.3-70b-instruct" (Llama 3.3 70B Instruct, flagship)
- provider: "fireworks", modelId: "llama-4-maverick" (Llama 4 Maverick (MoE), mid)
- provider: "fireworks", modelId: "llama-3.1-8b-instruct" (Llama 3.1 8B Instruct, small)

Defaults & inference rules when the user omits exact numbers:
- "GPT-4-class" or unspecified OpenAI flagship -> provider "openai", modelId "gpt-6.3-astra"
- "Claude Sonnet" or mid-tier Claude -> provider "anthropic", modelId "claude-sonnet-5.5"
- "Claude Opus" / flagship Claude -> provider "anthropic", modelId "claude-opus-5.5"
- "Gemini Pro" / flagship Gemini -> provider "google", modelId "gemini-4-neon"
- Support chat avg tokens: ~900 input, ~250 output; "long system prompt" -> ~2500 input tokens and repeatedPrefixPct 65
- Ticket tagging / classification avg tokens: ~450 input, ~40 output, qualityRequirement "cheapest"
- "Nightly" / "batch" / "offline" job -> batchEligiblePct 100; real-time chat -> batchEligiblePct 0
- Always list every field name you had to estimate or infer inside "inferredFields".

Return ONLY a JSON object with this exact shape:
{
  "lines": [
    {
      "label": "short workload name",
      "provider": "openai | anthropic | google | mistral | deepseek | fireworks",
      "modelId": "exact modelId from list above",
      "requestsPerMonth": integer,
      "avgInputTokens": integer,
      "avgOutputTokens": integer,
      "taskType": "chat | classification | summarisation | code_generation | rag_qa | agentic",
      "qualityRequirement": "frontier | balanced | cheapest",
      "repeatedPrefixPct": number 0-100,
      "batchEligiblePct": number 0-100,
      "inferredFields": ["list of inferred field names"]
    }
  ],
  "assumptionsNote": "one concise sentence explaining what you inferred"
}
```

---

## Zod Validation Schema (`src/lib/schemas.ts`)

```ts
export const llmIntakeOutputSchema = z.object({
  lines: z.array(
    z.object({
      label: z.string().trim().min(1).max(80),
      provider: providerSchema,
      modelId: z.string().refine((val) => validModelIds.has(val)),
      requestsPerMonth: z.number().int().min(1).max(500_000_000),
      avgInputTokens: z.number().int().min(10).max(500_000),
      avgOutputTokens: z.number().int().min(10).max(100_000),
      taskType: taskTypeSchema,
      qualityRequirement: qualitySchema,
      repeatedPrefixPct: z.number().min(0).max(100),
      batchEligiblePct: z.number().min(0).max(100),
      inferredFields: z.array(z.enum([...])),
    }),
  ).min(1).max(6),
  assumptionsNote: z.string().trim().min(1).max(400),
});
```

---

## Why It Was Written This Way & What Didn't Work Earlier

1. **Injecting the live model catalog dynamically into the prompt:** An early draft only listed provider names, causing the parser to emit legacy strings like `"gpt-4o"` or `"claude-3-5-sonnet"` that did not exist in the 2026 pricing table. Generating the allowed `modelId` list directly from `LLM_MODELS` plus adding a canonical provider-normalization pass in `parseAndValidateIntakeJson` fixed provider/model mismatches.
2. **Explicit `"long system prompt"` and `"nightly"` heuristic anchors:** Without concrete defaults in the prompt, *"long system prompt"* produced wildly inconsistent token estimates (`400` to `20,000`) across runs. Grounding the heuristics (`2,500` input tokens, `65%` repeated prefix, `100%` batch for nightly jobs) stabilized extraction while `inferredFields` ensures the user sees an amber `"Inferred"` badge on every estimated field.
3. **Markdown fence stripping before `JSON.parse`:** Even with `responseMimeType: 'application/json'`, models occasionally wrap output in ```` ```json ... ``` ````. Stripping leading/trailing code fences prior to Zod parsing prevents unnecessary fallback errors.
