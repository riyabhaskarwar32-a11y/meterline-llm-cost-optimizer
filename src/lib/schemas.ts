import { z } from 'zod';
import { LLM_MODELS } from './models';

export const providerSchema = z.enum([
  'openai',
  'anthropic',
  'google',
  'mistral',
  'deepseek',
  'fireworks',
]);

export const taskTypeSchema = z.enum([
  'chat',
  'classification',
  'summarisation',
  'code_generation',
  'rag_qa',
  'agentic',
]);

export const qualitySchema = z.enum(['frontier', 'balanced', 'cheapest']);

const validModelIds = new Set(LLM_MODELS.map((m) => m.id));

export const workloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().min(1).max(80),
  provider: providerSchema,
  modelId: z.string().refine((val) => validModelIds.has(val), {
    message: 'Unknown modelId',
  }),
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  avgInputTokens: z.number().int().min(1).max(1_000_000),
  avgOutputTokens: z.number().int().min(1).max(200_000),
  taskType: taskTypeSchema,
  qualityRequirement: qualitySchema,
  repeatedPrefixPct: z.number().min(0).max(100),
  batchEligiblePct: z.number().min(0).max(100),
  inferredFields: z.array(z.string()).optional(),
});

export const workloadRequestSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(12),
});

export const plainEnglishRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, 'Please describe your workload in at least 10 characters.')
    .max(1500, 'Description must be 1,500 characters or fewer.'),
});

/**
 * Schema expected from the Plain-English Intake LLM.
 * Every parsed line must match one of the supported models and valid bounds.
 */
export const llmIntakeLineSchema = z.object({
  label: z.string().trim().min(1).max(80),
  provider: providerSchema,
  modelId: z.string().refine((val) => validModelIds.has(val), {
    message: 'Model ID must be from the supported catalog',
  }),
  requestsPerMonth: z.number().int().min(1).max(500_000_000),
  avgInputTokens: z.number().int().min(10).max(500_000),
  avgOutputTokens: z.number().int().min(10).max(100_000),
  taskType: taskTypeSchema,
  qualityRequirement: qualitySchema,
  repeatedPrefixPct: z.number().min(0).max(100),
  batchEligiblePct: z.number().min(0).max(100),
  inferredFields: z.array(
    z.enum([
      'provider',
      'modelId',
      'requestsPerMonth',
      'avgInputTokens',
      'avgOutputTokens',
      'taskType',
      'qualityRequirement',
      'repeatedPrefixPct',
      'batchEligiblePct',
    ]),
  ),
});

export const llmIntakeOutputSchema = z.object({
  lines: z.array(llmIntakeLineSchema).min(1).max(6),
  assumptionsNote: z.string().trim().min(1).max(400),
});

export const leadCaptureSchema = z.object({
  reportId: z.string().min(4).max(64),
  email: z.string().trim().email('Please enter a valid work or personal email.').max(200),
  companyName: z.string().trim().max(120).optional().default(''),
  role: z.string().trim().max(80).optional().default(''),
  monthlySpendBand: z
    .enum(['under_500', '500_to_2k', '2k_to_10k', '10k_to_50k', 'over_50k', ''])
    .optional()
    .default(''),
  wantsPriceAlerts: z.boolean().optional().default(false),
  wantsMeterlineCall: z.boolean().optional().default(false),
  /** Honeypot field — bots fill it, humans never see it */
  website: z.string().max(200).optional().default(''),
});

export type LlmIntakeOutput = z.infer<typeof llmIntakeOutputSchema>;
export type LeadCaptureInput = z.infer<typeof leadCaptureSchema>;
