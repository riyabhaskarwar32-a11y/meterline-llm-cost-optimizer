# Automated Tests

Minimum required: **8 tests** (at least 5 on the cost engine including non-double-counting, and at least 2 on LLM output validation). BurnCut includes **10 automated Vitest tests** across 2 suites.

## How to Run

```bash
npm test
```

For continuous watch mode during development:
```bash
npm run test:watch
```

## Test Inventory

### 1. `tests/cost-engine.test.ts` (7 tests)
1. **Baseline published pricing math:** Verifies `calculateLineCost` computes exact monthly spend from published per-1M input/output token rates (`gpt-6.3-astra`: $8 in / $40 out).
2. **No double-counting across levers:** Proves `downgrade + routing + caching + batch === currentMonthly - optimizedListMonthly`, verifies routing is `$0` when `qualityRequirement === 'cheapest'`, and proves caching is computed on the downgraded target model rather than the expensive replaced model.
3. **Minimum cacheable prefix guard:** Verifies `gemini-4-neon` (4,096-token implicit cache minimum) skips caching and populates `cachingSkippedReason` when repeated prefix is only 1,000 tokens.
4. **Frontier quality constraint protection:** Verifies `"must stay frontier"` on `agentic` tasks never downgrades to economy/mid models, applying only a conservative 15% easy-turn routing split.
5. **Sequential batch application:** Verifies `batchEligiblePct = 100` applies the 50% batch discount strictly to the post-downgrade, post-routing, post-cache spend.
6. **Honesty thresholds (`minimal` vs `high`):** Verifies `< $50/mo` list savings sets `savingsBand === 'minimal'` without inventing savings, and `>= $1,000/mo` sets `savingsBand === 'high'` to surface Meterline.
7. **Six-provider catalog completeness & guard:** Asserts all 6 required providers (`openai`, `anthropic`, `google`, `mistral`, `deepseek`, `fireworks`) are represented and unknown `modelId` values throw cleanly.

### 2. `tests/intake-validation.test.ts` (3 tests)
8. **Fenced JSON parsing & provider normalization:** Verifies `parseAndValidateIntakeJson` strips markdown ```` ```json ```` fences, validates against `llmIntakeOutputSchema`, preserves `inferredFields`, and normalizes canonical provider to match `modelId`.
9. **Rejects hallucinated models & invalid bounds:** Verifies unknown `modelId` (`gpt-99-hallucinated`) and out-of-range `repeatedPrefixPct` (`140`) fail Zod validation cleanly.
10. **Rejects non-JSON responses & enforces input length limit:** Verifies prose/corrupt LLM outputs return `ok: false` (triggering manual fallback) and `plainEnglishRequestSchema` rejects inputs over 1,500 characters.
