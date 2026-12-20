export type ProviderId =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'mistral'
  | 'deepseek'
  | 'fireworks';

export type TaskType =
  | 'chat'
  | 'classification'
  | 'summarisation'
  | 'code_generation'
  | 'rag_qa'
  | 'agentic';

export type QualityRequirement = 'frontier' | 'balanced' | 'cheapest';

/**
 * 0 = Not recommended for this task
 * 1 = Economy / small-model capable (cheapest that works)
 * 2 = Mid-tier production quality (good enough is fine)
 * 3 = Frontier reasoning / complex synthesis (must stay frontier)
 */
export type CapabilityTier = 0 | 1 | 2 | 3;

export type ModelSizeTier = 'flagship' | 'mid' | 'small';

export interface LlmModel {
  id: string;
  provider: ProviderId;
  providerName: string;
  name: string;
  sizeTier: ModelSizeTier;
  contextWindow: number;
  /** Standard input price in USD per 1M tokens */
  inputPer1M: number;
  /** Standard output price in USD per 1M tokens */
  outputPer1M: number;
  /** Prompt cache read (hit) price in USD per 1M tokens */
  cacheReadPer1M: number;
  /** Prompt cache write (creation/miss) price in USD per 1M tokens */
  cacheWritePer1M: number;
  /** Minimum repeated prefix tokens required for provider caching to activate */
  cacheMinPrefixTokens: number;
  /** Discount fraction (e.g. 0.5 for 50% off) for 24h async batch / off-peak scheduling */
  batchDiscount: number;
  batchNote: string;
  /** Quality tier per task type backed by MODEL_TIERS.md */
  taskTiers: Record<TaskType, CapabilityTier>;
  pricingUrl: string;
  tierNote: string;
}

export interface WorkloadLineInput {
  id: string;
  label: string;
  provider: ProviderId;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** 0 to 100 */
  repeatedPrefixPct: number;
  /** 0 to 100 */
  batchEligiblePct: number;
  /** Field keys inferred by plain-English intake, for user review badges */
  inferredFields?: string[];
}

export interface ModelOptionComparison {
  modelId: string;
  modelName: string;
  providerName: string;
  sizeTier: ModelSizeTier;
  taskTier: CapabilityTier;
  monthlyCostAtStandardUsd: number;
  monthlyDeltaUsd: number;
  tradeOff: string;
}

export interface LeverBreakdown {
  downgradeUsd: number;
  routingUsd: number;
  cachingUsd: number;
  batchUsd: number;
  meterlineCommittedUsd: number;
}

export interface LineCostResult {
  lineId: string;
  label: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  requestsPerMonth: number;
  currentModel: {
    id: string;
    name: string;
    providerName: string;
  };
  recommendedModel: {
    id: string;
    name: string;
    providerName: string;
    sizeTier: ModelSizeTier;
  };
  routedSmallModel: {
    id: string;
    name: string;
    providerName: string;
    routedSharePct: number;
  } | null;
  currentMonthlyUsd: number;
  optimizedListMonthlyUsd: number;
  withMeterlineMonthlyUsd: number;
  listSavingsMonthlyUsd: number;
  totalSavingsMonthlyUsd: number;
  levers: LeverBreakdown;
  cachingSkippedReason: string | null;
  reason: string;
  topOptions: ModelOptionComparison[];
}

export interface WorkloadCostReport {
  generatedAt: string;
  lineCount: number;
  totalCurrentMonthlyUsd: number;
  totalOptimizedListMonthlyUsd: number;
  totalWithMeterlineMonthlyUsd: number;
  totalListSavingsMonthlyUsd: number;
  totalWithMeterlineSavingsMonthlyUsd: number;
  annualListSavingsUsd: number;
  annualWithMeterlineSavingsUsd: number;
  levers: LeverBreakdown;
  savingsBand: 'minimal' | 'moderate' | 'high';
  lines: LineCostResult[];
  methodologyNotes: string[];
}

export interface PublicReportRecord {
  id: string;
  createdAt: string;
  inputLines: WorkloadLineInput[];
  report: WorkloadCostReport;
}
