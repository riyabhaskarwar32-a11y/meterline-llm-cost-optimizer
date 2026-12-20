import { LLM_MODELS } from './models';
import { reserveDailyLlmBudget } from './rate-limit';
import { llmIntakeOutputSchema, type LlmIntakeOutput } from './schemas';

const INTAKE_TIMEOUT_MS = 8_000;
/** Conservative pre-flight reservation per intake request (~2k tokens on flash-lite/luna). */
const ESTIMATED_MAX_INTAKE_COST_USD = 0.005;

export const INTAKE_SYSTEM_PROMPT = `You are a structured workload parser for BurnCut, an LLM API cost optimizer.
Your ONLY job is to convert a user's plain-English description of their LLM usage into valid JSON matching the exact schema below.
Do NOT calculate prices, costs, or savings. Do NOT invent extra workloads the user did not mention.

Available models (use ONLY these exact provider and modelId pairs):
${LLM_MODELS.map((m) => `- provider: "${m.provider}", modelId: "${m.id}" (${m.name}, ${m.sizeTier})`).join('\n')}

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
}`;

export type IntakeResult =
  | { ok: true; data: LlmIntakeOutput; providerUsed: 'gemini' | 'openai' }
  | {
      ok: false;
      reason: 'disabled' | 'unconfigured' | 'daily_cap' | 'timeout' | 'invalid_output' | 'upstream_error';
      message: string;
    };

/**
 * Strips optional markdown code fences and validates raw LLM output against Zod.
 * Exported directly for deterministic unit testing of invalid/edge LLM outputs.
 */
export function parseAndValidateIntakeJson(rawText: string): {
  ok: true;
  data: LlmIntakeOutput;
} | {
  ok: false;
  error: string;
} {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    return { ok: false, error: 'LLM response was not valid JSON.' };
  }

  const validated = llmIntakeOutputSchema.safeParse(parsedJson);
  if (!validated.success) {
    return {
      ok: false,
      error: validated.error.issues[0]?.message ?? 'LLM JSON failed schema validation.',
    };
  }

  // Ensure provider matches the selected modelId's canonical provider
  const modelMap = new Map(LLM_MODELS.map((m) => [m.id, m.provider]));
  const normalizedLines = validated.data.lines.map((line) => ({
    ...line,
    provider: modelMap.get(line.modelId) ?? line.provider,
  }));

  return {
    ok: true,
    data: {
      ...validated.data,
      lines: normalizedLines,
    },
  };
}

async function callGeminiIntake(description: string, signal: AbortSignal): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY!;
  const model = process.env.GEMINI_INTAKE_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: INTAKE_SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: description }] }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 900,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini HTTP ${res.status}`);
  }

  const payload = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Empty Gemini response');
  }
  return text;
}

async function callOpenAiIntake(description: string, signal: AbortSignal): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY!;
  const model = process.env.OPENAI_INTAKE_MODEL || 'gpt-4o-mini';

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    signal,
    body: JSON.stringify({
      model,
      temperature: 0.1,
      max_tokens: 900,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: INTAKE_SYSTEM_PROMPT },
        { role: 'user', content: description },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenAI HTTP ${res.status}`);
  }

  const payload = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = payload.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('Empty OpenAI response');
  }
  return text;
}

export async function extractWorkloadFromPlainEnglish(
  description: string,
): Promise<IntakeResult> {
  if (process.env.LLM_INTAKE_DISABLED === 'true') {
    return {
      ok: false,
      reason: 'disabled',
      message: 'AI intake is currently paused. Enter or adjust your workload manually below.',
    };
  }

  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY?.trim());

  if (!hasGemini && !hasOpenAi) {
    return {
      ok: false,
      reason: 'unconfigured',
      message:
        'No LLM API key is configured on the server yet. Use the manual workload builder below — calculations are 100% deterministic.',
    };
  }

  const budget = await reserveDailyLlmBudget(ESTIMATED_MAX_INTAKE_COST_USD);
  if (!budget.allowed) {
    return {
      ok: false,
      reason: 'daily_cap',
      message: `Daily AI intake budget ($${budget.capUsd.toFixed(2)}/day) reached. Use the manual workload builder below — all cost calculations still work.`,
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);

  try {
    const providerUsed: 'gemini' | 'openai' = hasGemini ? 'gemini' : 'openai';
    const rawText = hasGemini
      ? await callGeminiIntake(description, controller.signal)
      : await callOpenAiIntake(description, controller.signal);

    const validated = parseAndValidateIntakeJson(rawText);
    if (!validated.ok) {
      return {
        ok: false,
        reason: 'invalid_output',
        message:
          'We could not reliably structure that description into valid workload lines. Please use the manual form below.',
      };
    }

    return { ok: true, data: validated.data, providerUsed };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        reason: 'timeout',
        message:
          'The AI parser timed out after 8 seconds. Please fill in or adjust your workload manually below.',
      };
    }
    return {
      ok: false,
      reason: 'upstream_error',
      message:
        'The AI parser is temporarily unavailable. Please use the manual workload builder below.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
