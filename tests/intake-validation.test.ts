import { describe, expect, it } from 'vitest';
import { parseAndValidateIntakeJson } from '@/lib/llm-intake';
import { plainEnglishRequestSchema } from '@/lib/schemas';

describe('Plain-English Intake LLM validation & fallback', () => {
  it('parses fenced JSON output and normalizes canonical provider for modelId', () => {
    const rawLlmOutput = `\`\`\`json
{
  "lines": [
    {
      "label": "Support Chatbot",
      "provider": "anthropic",
      "modelId": "gpt-6.3-astra",
      "requestsPerMonth": 40000,
      "avgInputTokens": 2500,
      "avgOutputTokens": 300,
      "taskType": "chat",
      "qualityRequirement": "balanced",
      "repeatedPrefixPct": 65,
      "batchEligiblePct": 0,
      "inferredFields": ["avgInputTokens", "avgOutputTokens", "repeatedPrefixPct"]
    }
  ],
  "assumptionsNote": "Estimated token lengths and system prompt share for a support chat bot."
}
\`\`\``;

    const parsed = parseAndValidateIntakeJson(rawLlmOutput);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.lines).toHaveLength(1);
      // Canonical provider for gpt-6.3-astra is 'openai', correcting LLM mismatch
      expect(parsed.data.lines[0]?.provider).toBe('openai');
      expect(parsed.data.lines[0]?.inferredFields).toContain('avgInputTokens');
    }
  });

  it('rejects hallucinated model IDs and out-of-range percentages', () => {
    const invalidPayload = JSON.stringify({
      lines: [
        {
          label: 'Magic Bot',
          provider: 'openai',
          modelId: 'gpt-99-hallucinated',
          requestsPerMonth: 10000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: 'chat',
          qualityRequirement: 'balanced',
          repeatedPrefixPct: 140,
          batchEligiblePct: 0,
          inferredFields: ['avgInputTokens'],
        },
      ],
      assumptionsNote: 'Test',
    });

    const parsed = parseAndValidateIntakeJson(invalidPayload);
    expect(parsed.ok).toBe(false);
  });

  it('rejects non-JSON LLM output and enforces max 1,500 character input length', () => {
    const garbage = parseAndValidateIntakeJson(
      'Sure! Here is your workload: you spend roughly $500/month.',
    );
    expect(garbage.ok).toBe(false);

    const tooLong = plainEnglishRequestSchema.safeParse({
      description: 'a'.repeat(1501),
    });
    expect(tooLong.success).toBe(false);
  });
});
