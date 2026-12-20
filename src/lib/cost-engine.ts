import {
  LLM_MODELS,
  METERLINE_COMMITTED_DISCOUNT,
  ROUTING_EASY_SHARE_BY_TASK,
  getModelById,
} from './models';
import type {
  CapabilityTier,
  LeverBreakdown,
  LineCostResult,
  LlmModel,
  ModelOptionComparison,
  QualityRequirement,
  TaskType,
  WorkloadCostReport,
  WorkloadLineInput,
} from './types';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function requiredTierForQuality(q: QualityRequirement): CapabilityTier {
  switch (q) {
    case 'frontier':
      return 3;
    case 'balanced':
      return 2;
    case 'cheapest':
      return 1;
  }
}

export function standardMonthlyCost(
  model: LlmModel,
  inputTokensM: number,
  outputTokensM: number,
): number {
  return inputTokensM * model.inputPer1M + outputTokensM * model.outputPer1M;
}

/**
 * Deterministic cache hit rate based on monthly traffic volume.
 * Sparse workloads (<500 req/mo) suffer frequent 5-min TTL evictions, so hit rate drops.
 */
export function estimateCacheHitRate(requestsPerMonth: number): number {
  if (requestsPerMonth >= 5000) return 0.92;
  if (requestsPerMonth >= 500) return 0.75;
  return 0.4;
}

interface SliceCacheResult {
  costAfterCache: number;
  skippedReason: string | null;
}

function applyPromptCachingToSlice(
  model: LlmModel,
  inputTokensM: number,
  outputTokensM: number,
  avgInputTokens: number,
  repeatedPrefixPct: number,
  requestsPerMonth: number,
): SliceCacheResult {
  const baseInputCost = inputTokensM * model.inputPer1M;
  const outputCost = outputTokensM * model.outputPer1M;

  if (repeatedPrefixPct <= 0) {
    return { costAfterCache: baseInputCost + outputCost, skippedReason: null };
  }

  const prefixShare = Math.min(1, Math.max(0, repeatedPrefixPct / 100));
  const repeatedTokensPerRequest = avgInputTokens * prefixShare;

  if (repeatedTokensPerRequest < model.cacheMinPrefixTokens) {
    return {
      costAfterCache: baseInputCost + outputCost,
      skippedReason: `Repeated prefix (~${Math.round(repeatedTokensPerRequest)} tokens) is below ${model.name}'s ${model.cacheMinPrefixTokens.toLocaleString()}-token caching minimum.`,
    };
  }

  const hitRate = estimateCacheHitRate(requestsPerMonth);
  const uncachedInputCost = inputTokensM * (1 - prefixShare) * model.inputPer1M;
  const cachedPrefixCost =
    inputTokensM *
    prefixShare *
    (hitRate * model.cacheReadPer1M + (1 - hitRate) * model.cacheWritePer1M);

  const candidateInputCost = uncachedInputCost + cachedPrefixCost;
  if (candidateInputCost >= baseInputCost) {
    return {
      costAfterCache: baseInputCost + outputCost,
      skippedReason: `Cache write overhead exceeds read savings at ${requestsPerMonth.toLocaleString()} req/mo.`,
    };
  }

  return {
    costAfterCache: candidateInputCost + outputCost,
    skippedReason: null,
  };
}

function applyBatchToSlice(
  model: LlmModel,
  sliceCostUsd: number,
  batchEligiblePct: number,
): number {
  const batchShare = Math.min(1, Math.max(0, batchEligiblePct / 100));
  if (batchShare <= 0) return sliceCostUsd;
  return sliceCostUsd * (1 - batchShare * model.batchDiscount);
}

function formatTradeOff(candidate: LlmModel, current: LlmModel, taskType: TaskType): string {
  const tier = candidate.taskTiers[taskType];
  const tierLabel =
    tier === 3 ? 'Frontier' : tier === 2 ? 'Mid-tier' : tier === 1 ? 'Economy' : 'Below threshold';
  if (candidate.id === current.id) {
    return `Current model (${tierLabel}); zero migration effort.`;
  }
  if (candidate.provider === current.provider) {
    return `Same provider (${candidate.providerName}) — drop-in model swap; ${tierLabel} quality.`;
  }
  return `Cross-provider switch to ${candidate.providerName}; ${tierLabel} quality for ${taskType.replace('_', ' ')}.`;
}

function buildLineReason(
  currentModel: LlmModel,
  targetModel: LlmModel,
  routedModel: LlmModel | null,
  levers: LeverBreakdown,
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
): string {
  const parts: string[] = [];
  if (targetModel.id !== currentModel.id && levers.downgradeUsd > 0) {
    parts.push(
      `Switch ${taskType.replace('_', ' ')} traffic from ${currentModel.name} to ${targetModel.name} (meets "${qualityRequirement}" quality at lower per-token cost)`,
    );
  } else {
    parts.push(`Keep primary traffic on ${currentModel.name}`);
  }

  if (routedModel && levers.routingUsd > 0) {
    parts.push(`route easy turns to ${routedModel.name}`);
  }
  if (levers.cachingUsd > 0) {
    parts.push('enable prefix prompt caching');
  }
  if (levers.batchUsd > 0) {
    parts.push('move 24h-tolerant jobs to batch/off-peak');
  }

  if (
    levers.downgradeUsd === 0 &&
    levers.routingUsd === 0 &&
    levers.cachingUsd === 0 &&
    levers.batchUsd === 0
  ) {
    return `${currentModel.name} is already cost-optimal for your ${taskType.replace('_', ' ')} quality constraint with zero idle prefix or batch slack.`;
  }

  const first = parts[0] ?? '';
  const rest = parts.slice(1);
  if (rest.length === 0) return `${first}.`;
  return `${first}, ${rest.join(', ')}.`;
}

export function calculateLineCost(line: WorkloadLineInput): LineCostResult {
  const currentModel = getModelById(line.modelId);
  if (!currentModel) {
    throw new Error(`Unsupported modelId: ${line.modelId}`);
  }

  const inputTokensM = (line.requestsPerMonth * line.avgInputTokens) / 1_000_000;
  const outputTokensM = (line.requestsPerMonth * line.avgOutputTokens) / 1_000_000;

  // Step 0: Baseline spend on current model (no caching, no batch, no routing)
  const currentCostRaw = standardMonthlyCost(currentModel, inputTokensM, outputTokensM);

  // Step 1: Model downgrade (strictly cheapest model meeting required capability tier, never upgrading cost)
  const minTier = requiredTierForQuality(line.qualityRequirement);
  const eligibleModels = LLM_MODELS.filter((m) => m.taskTiers[line.taskType] >= minTier).sort(
    (a, b) =>
      standardMonthlyCost(a, inputTokensM, outputTokensM) -
      standardMonthlyCost(b, inputTokensM, outputTokensM),
  );

  const cheapestEligible = eligibleModels[0] ?? currentModel;
  const cheapestEligibleCost = standardMonthlyCost(cheapestEligible, inputTokensM, outputTokensM);

  const targetModel =
    cheapestEligibleCost < currentCostRaw ? cheapestEligible : currentModel;
  const postDowngradeCost =
    targetModel.id === currentModel.id ? currentCostRaw : cheapestEligibleCost;
  const downgradeRaw = Math.max(0, currentCostRaw - postDowngradeCost);

  // Step 2: Smart routing on remaining primary traffic (never double-counts when quality === 'cheapest')
  const minRouteTier: CapabilityTier =
    line.taskType === 'agentic' || line.taskType === 'code_generation' ? 2 : 1;
  const routingEligible = LLM_MODELS.filter(
    (m) => m.taskTiers[line.taskType] >= minRouteTier,
  ).sort(
    (a, b) =>
      standardMonthlyCost(a, inputTokensM, outputTokensM) -
      standardMonthlyCost(b, inputTokensM, outputTokensM),
  );
  const candidateRouteModel = routingEligible[0] ?? null;
  const plannedEasyShare = ROUTING_EASY_SHARE_BY_TASK[line.taskType];

  let routedSmallModel: LlmModel | null = null;
  let routedShare = 0;

  if (
    line.qualityRequirement !== 'cheapest' &&
    candidateRouteModel &&
    candidateRouteModel.id !== targetModel.id &&
    standardMonthlyCost(candidateRouteModel, inputTokensM, outputTokensM) < postDowngradeCost
  ) {
    routedSmallModel = candidateRouteModel;
    routedShare = plannedEasyShare;
  }

  const primaryShare = 1 - routedShare;
  const primaryInputM = inputTokensM * primaryShare;
  const primaryOutputM = outputTokensM * primaryShare;
  const routedInputM = inputTokensM * routedShare;
  const routedOutputM = outputTokensM * routedShare;

  const postRoutingCost =
    standardMonthlyCost(targetModel, primaryInputM, primaryOutputM) +
    (routedSmallModel
      ? standardMonthlyCost(routedSmallModel, routedInputM, routedOutputM)
      : 0);
  const routingRaw = Math.max(0, postDowngradeCost - postRoutingCost);

  // Step 3: Prompt caching applied ONLY to post-downgrade, post-routing slices
  const primaryCache = applyPromptCachingToSlice(
    targetModel,
    primaryInputM,
    primaryOutputM,
    line.avgInputTokens,
    line.repeatedPrefixPct,
    Math.round(line.requestsPerMonth * primaryShare),
  );

  const routedCache =
    routedSmallModel && routedShare > 0
      ? applyPromptCachingToSlice(
          routedSmallModel,
          routedInputM,
          routedOutputM,
          line.avgInputTokens,
          line.repeatedPrefixPct,
          Math.round(line.requestsPerMonth * routedShare),
        )
      : { costAfterCache: 0, skippedReason: null };

  const postCachingCost = primaryCache.costAfterCache + routedCache.costAfterCache;
  const cachingRaw = Math.max(0, postRoutingCost - postCachingCost);

  // Step 4: Batch pricing applied ONLY to post-downgrade, post-routing, post-cache slices
  const primaryAfterBatch = applyBatchToSlice(
    targetModel,
    primaryCache.costAfterCache,
    line.batchEligiblePct,
  );
  const routedAfterBatch =
    routedSmallModel && routedShare > 0
      ? applyBatchToSlice(routedSmallModel, routedCache.costAfterCache, line.batchEligiblePct)
      : 0;

  const postBatchCost = primaryAfterBatch + routedAfterBatch;
  const batchRaw = Math.max(0, postCachingCost - postBatchCost);

  // Step 5: Meterline committed capacity discount (flat 20% off optimized list spend)
  const withMeterlineCost = postBatchCost * (1 - METERLINE_COMMITTED_DISCOUNT);
  const meterlineCommittedRaw = Math.max(0, postBatchCost - withMeterlineCost);

  const levers: LeverBreakdown = {
    downgradeUsd: round2(downgradeRaw),
    routingUsd: round2(routingRaw),
    cachingUsd: round2(cachingRaw),
    batchUsd: round2(batchRaw),
    meterlineCommittedUsd: round2(meterlineCommittedRaw),
  };

  // Top 3 eligible model options for side-by-side comparison
  const topOptions: ModelOptionComparison[] = eligibleModels.slice(0, 3).map((m) => {
    const cost = standardMonthlyCost(m, inputTokensM, outputTokensM);
    return {
      modelId: m.id,
      modelName: m.name,
      providerName: m.providerName,
      sizeTier: m.sizeTier,
      taskTier: m.taskTiers[line.taskType],
      monthlyCostAtStandardUsd: round2(cost),
      monthlyDeltaUsd: round2(cost - currentCostRaw),
      tradeOff: formatTradeOff(m, currentModel, line.taskType),
    };
  });

  const currentMonthlyUsd = round2(currentCostRaw);
  const optimizedListMonthlyUsd = round2(postBatchCost);
  const withMeterlineMonthlyUsd = round2(withMeterlineCost);

  return {
    lineId: line.id,
    label: line.label,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    requestsPerMonth: line.requestsPerMonth,
    currentModel: {
      id: currentModel.id,
      name: currentModel.name,
      providerName: currentModel.providerName,
    },
    recommendedModel: {
      id: targetModel.id,
      name: targetModel.name,
      providerName: targetModel.providerName,
      sizeTier: targetModel.sizeTier,
    },
    routedSmallModel:
      routedSmallModel && routedShare > 0
        ? {
            id: routedSmallModel.id,
            name: routedSmallModel.name,
            providerName: routedSmallModel.providerName,
            routedSharePct: Math.round(routedShare * 100),
          }
        : null,
    currentMonthlyUsd,
    optimizedListMonthlyUsd,
    withMeterlineMonthlyUsd,
    listSavingsMonthlyUsd: round2(Math.max(0, currentCostRaw - postBatchCost)),
    totalSavingsMonthlyUsd: round2(Math.max(0, currentCostRaw - withMeterlineCost)),
    levers,
    cachingSkippedReason: primaryCache.skippedReason,
    reason: buildLineReason(
      currentModel,
      targetModel,
      routedSmallModel,
      levers,
      line.taskType,
      line.qualityRequirement,
    ),
    topOptions,
  };
}

export function calculateWorkloadCost(lines: WorkloadLineInput[]): WorkloadCostReport {
  if (lines.length === 0) {
    throw new Error('At least one workload line is required.');
  }

  const lineResults = lines.map(calculateLineCost);

  const rawLevers = lineResults.reduce<LeverBreakdown>(
    (acc, item) => ({
      downgradeUsd: acc.downgradeUsd + item.levers.downgradeUsd,
      routingUsd: acc.routingUsd + item.levers.routingUsd,
      cachingUsd: acc.cachingUsd + item.levers.cachingUsd,
      batchUsd: acc.batchUsd + item.levers.batchUsd,
      meterlineCommittedUsd: acc.meterlineCommittedUsd + item.levers.meterlineCommittedUsd,
    }),
    {
      downgradeUsd: 0,
      routingUsd: 0,
      cachingUsd: 0,
      batchUsd: 0,
      meterlineCommittedUsd: 0,
    },
  );

  const levers: LeverBreakdown = {
    downgradeUsd: round2(rawLevers.downgradeUsd),
    routingUsd: round2(rawLevers.routingUsd),
    cachingUsd: round2(rawLevers.cachingUsd),
    batchUsd: round2(rawLevers.batchUsd),
    meterlineCommittedUsd: round2(rawLevers.meterlineCommittedUsd),
  };

  const totalCurrentMonthlyUsd = round2(
    lineResults.reduce((sum, l) => sum + l.currentMonthlyUsd, 0),
  );
  const totalOptimizedListMonthlyUsd = round2(
    lineResults.reduce((sum, l) => sum + l.optimizedListMonthlyUsd, 0),
  );
  const totalWithMeterlineMonthlyUsd = round2(
    lineResults.reduce((sum, l) => sum + l.withMeterlineMonthlyUsd, 0),
  );

  const totalListSavingsMonthlyUsd = round2(
    Math.max(0, totalCurrentMonthlyUsd - totalOptimizedListMonthlyUsd),
  );
  const totalWithMeterlineSavingsMonthlyUsd = round2(
    Math.max(0, totalCurrentMonthlyUsd - totalWithMeterlineMonthlyUsd),
  );

  const annualListSavingsUsd = round2(totalListSavingsMonthlyUsd * 12);
  const annualWithMeterlineSavingsUsd = round2(totalWithMeterlineSavingsMonthlyUsd * 12);

  // Use list savings for honesty thresholds, or total savings? Using list savings for "already efficient" check
  // ensures we never pretend a flat 20% vendor discount is architectural savings on a $20/mo hobby bill.
  const savingsBand: WorkloadCostReport['savingsBand'] =
    totalListSavingsMonthlyUsd >= 1000
      ? 'high'
      : totalListSavingsMonthlyUsd < 50
        ? 'minimal'
        : 'moderate';

  return {
    generatedAt: new Date().toISOString(),
    lineCount: lineResults.length,
    totalCurrentMonthlyUsd,
    totalOptimizedListMonthlyUsd,
    totalWithMeterlineMonthlyUsd,
    totalListSavingsMonthlyUsd,
    totalWithMeterlineSavingsMonthlyUsd,
    annualListSavingsUsd,
    annualWithMeterlineSavingsUsd,
    levers,
    savingsBand,
    lines: lineResults,
    methodologyNotes: [
      'Waterfall order prevents double-counting: (1) Model Downgrade -> (2) Easy-Request Routing -> (3) Prompt Caching on remaining input tokens -> (4) 24h Batch / Off-Peak discount -> (5) Meterline flat 20% committed-capacity discount.',
      'Prompt caching only activates when repeated prefix length meets the target provider minimum (1,024 tokens for OpenAI/Anthropic/Mistral/Fireworks, 4,096 for Gemini 4 implicit caching, 64 for DeepSeek) and accounts for cache write overhead.',
      'Routing assumes task-dependent easy-turn splits (50% classification, 45% chat, 40% RAG, 30% summarisation, 25% code, 15% agentic) only when the line is not already on the cheapest model.',
    ],
  };
}
