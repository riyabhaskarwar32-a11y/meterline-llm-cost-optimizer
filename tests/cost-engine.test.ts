import { describe, expect, it } from 'vitest';
import { calculateLineCost, calculateWorkloadCost } from '@/lib/cost-engine';
import { LLM_MODELS } from '@/lib/models';
import type { WorkloadLineInput } from '@/lib/types';

function makeLine(overrides: Partial<WorkloadLineInput> = {}): WorkloadLineInput {
  return {
    id: 'test-1',
    label: 'Test Workload',
    provider: 'openai',
    modelId: 'gpt-6.3-astra',
    requestsPerMonth: 100_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: 'chat',
    qualityRequirement: 'balanced',
    repeatedPrefixPct: 50,
    batchEligiblePct: 0,
    ...overrides,
  };
}

describe('Cost Engine — deterministic math and lever interaction', () => {
  it('calculates baseline monthly spend directly from published per-1M prices', () => {
    // 100,000 req * 2,000 in = 200M input tokens @ $8.00 = $1,600
    // 100,000 req * 500 out = 50M output tokens @ $40.00 = $2,000
    // Total = $3,600/mo
    const result = calculateLineCost(
      makeLine({
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
      }),
    );
    expect(result.currentMonthlyUsd).toBe(3600);
  });

  it('never double-counts levers and applies caching on the downgraded model, not the old one', () => {
    // Ticket classification on GPT-6.3 Astra with 50% repeated prefix & 100% batchable
    const line = makeLine({
      taskType: 'classification',
      qualityRequirement: 'cheapest',
      requestsPerMonth: 200_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 100,
      repeatedPrefixPct: 60,
      batchEligiblePct: 100,
    });

    const result = calculateLineCost(line);

    // 1. Conservation of dollars: levers must sum to exact savings (within $0.03 rounding)
    const leverSum =
      result.levers.downgradeUsd +
      result.levers.routingUsd +
      result.levers.cachingUsd +
      result.levers.batchUsd;
    const totalListSaved = result.currentMonthlyUsd - result.optimizedListMonthlyUsd;
    expect(Math.abs(leverSum - totalListSaved)).toBeLessThanOrEqual(0.03);

    // 2. When quality === 'cheapest', routing must be $0 so we don't double-count downgrade
    expect(result.levers.routingUsd).toBe(0);

    // 3. Caching savings on a tiny model (~$0.10/1M) must be dramatically smaller than
    //    pretending we cached GPT-6.3 Astra ($8.00/1M * 60% * 600M tokens = ~$2,700)
    expect(result.levers.cachingUsd).toBeLessThan(100);
    expect(result.recommendedModel.id).not.toBe('gpt-6.3-astra');
  });

  it('skips prompt caching when repeated prefix is below provider minimum token threshold', () => {
    // Gemini 4 Neon requires >= 4,096 repeated prefix tokens for implicit caching.
    // With 2,000 input tokens and 50% prefix = 1,000 repeated tokens -> caching must skip.
    const result = calculateLineCost(
      makeLine({
        provider: 'google',
        modelId: 'gemini-4-neon',
        taskType: 'agentic',
        qualityRequirement: 'frontier',
        avgInputTokens: 2_000,
        repeatedPrefixPct: 50,
      }),
    );

    expect(result.recommendedModel.id).toBe('gemini-4-neon');
    expect(result.cachingSkippedReason).toContain('4,096');
  });

  it('respects "must stay frontier" for agentic tasks and does not downgrade to small models', () => {
    const result = calculateLineCost(
      makeLine({
        provider: 'anthropic',
        modelId: 'claude-opus-5.5',
        taskType: 'agentic',
        qualityRequirement: 'frontier',
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
      }),
    );

    expect(result.recommendedModel.sizeTier).toBe('flagship');
    expect(result.levers.downgradeUsd).toBe(0);
    // Still routes only the conservative 15% easy share to Tier-2 capable model
    expect(result.routedSmallModel?.routedSharePct).toBe(15);
  });

  it('applies batch discount strictly after downgrade, routing, and caching', () => {
    const withoutBatch = calculateLineCost(
      makeLine({
        taskType: 'summarisation',
        qualityRequirement: 'balanced',
        batchEligiblePct: 0,
      }),
    );
    const withFullBatch = calculateLineCost(
      makeLine({
        taskType: 'summarisation',
        qualityRequirement: 'balanced',
        batchEligiblePct: 100,
      }),
    );

    expect(withFullBatch.optimizedListMonthlyUsd).toBeCloseTo(
      withoutBatch.optimizedListMonthlyUsd * 0.5,
      1,
    );
  });

  it('flags minimal savings (<$50/mo) honestly and high savings (>=$1000/mo) for Meterline', () => {
    const leanReport = calculateWorkloadCost([
      makeLine({
        provider: 'mistral',
        modelId: 'ministral-3-3b',
        requestsPerMonth: 20_000,
        avgInputTokens: 300,
        avgOutputTokens: 50,
        taskType: 'classification',
        qualityRequirement: 'cheapest',
        repeatedPrefixPct: 0,
        batchEligiblePct: 0,
      }),
    ]);
    expect(leanReport.savingsBand).toBe('minimal');
    expect(leanReport.totalListSavingsMonthlyUsd).toBeLessThan(50);

    const bloatedReport = calculateWorkloadCost([
      makeLine({
        provider: 'openai',
        modelId: 'gpt-6.3-astra',
        requestsPerMonth: 150_000,
        avgInputTokens: 2_500,
        avgOutputTokens: 400,
        taskType: 'classification',
        qualityRequirement: 'cheapest',
      }),
    ]);
    expect(bloatedReport.savingsBand).toBe('high');
    expect(bloatedReport.totalListSavingsMonthlyUsd).toBeGreaterThanOrEqual(1000);
  });

  it('supports all six required providers in catalog and rejects unknown models', () => {
    const providers = new Set(LLM_MODELS.map((m) => m.provider));
    expect(providers).toEqual(
      new Set(['openai', 'anthropic', 'google', 'mistral', 'deepseek', 'fireworks']),
    );

    expect(() => calculateLineCost(makeLine({ modelId: 'non-existent-model' }))).toThrow(
      /Unsupported modelId/,
    );
  });
});
