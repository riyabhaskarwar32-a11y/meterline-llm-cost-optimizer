# Plain-English Intake Prompts & Schema

This document records the exact LLM prompt and Zod validation schema used by `POST /api/intake` (`src/lib/llm-intake.ts` and `src/lib/schemas.ts`).

**Design Boundary:** This is the *only* place an LLM is used in BurnCut. The LLM never estimates prices, token rates, or dollar savings—all math is deterministic TypeScript.

---

## Full System Prompt


# PROMPTS.md

# LLM Cost Optimizer – AI Prompts

## 1. Purpose

The AI feature converts user workload descriptions
into structured information.

It reduces the effort required to manually enter
token counts and workload details.

The LLM is used only for information extraction.
All cost calculations are performed using
deterministic application code.

## 2. System Prompt

You are a workload extraction assistant for an
LLM Cost Optimizer application.

Your task is to understand the user's description
of their LLM API usage and convert it into
structured JSON data.

Extract the following information:

- AI provider
- Current model
- Monthly requests
- Average input tokens
- Average output tokens
- Task type
- Quality requirement
- Repeated input percentage
- Batch eligible percentage

Rules:

1. Do not invent missing information.
2. Use null for unknown values.
3. Mark inferred values separately.
4. Do not calculate API costs.
5. Return valid JSON only.
6. Do not recommend models.
7. Follow the required output schema.

## 3. Example User Input

We use GPT-4-class models for customer support.
We receive around 40,000 requests every month.
Our system prompt is long and some requests
can be processed overnight.

## 4. Expected JSON Output

{
  "workloads": [
    {
      "provider": "OpenAI",
      "model": null,
      "requestsPerMonth": 40000,
      "inputTokens": null,
      "outputTokens": null,
      "taskType": "chat",
      "qualityRequirement": null,
      "repeatedPrefixPercent": null,
      "batchEligiblePercent": null,
      "inferredFields": [
        "taskType"
      ]
    }
  ]
}

## 5. Output Validation

The application validates the response before
sending it to the cost calculation engine.

Validation includes:

- Valid JSON format.
- Required workload fields.
- Valid provider and model identifiers.
- Positive request and token counts.
- Percentages between 0 and 100.
- Supported task types and quality requirements.

Missing information is shown to the user
for review and correction.

## 6. Error Handling

If the LLM request fails, times out, or returns
invalid JSON:

- Display an error message.
- Do not calculate costs from invalid data.
- Allow the user to continue with manual input.
- Do not repeatedly retry without limits.

## 7. Why This Prompt Was Designed This Way

The prompt uses clear instructions and a defined
output structure to make extraction predictable.

It prevents the AI from calculating costs or
making model recommendations.

This keeps financial calculations separate
from AI-generated responses.

## 8. Improvements

Possible improvements include:

- Better handling of incomplete descriptions.
- Improved provider and model name recognition.
- Better identification of inferred values.
- Testing with different workload descriptions.
- Schema validation before accepting AI output.

## 9. Failed Approaches

Document actual prompts or approaches that failed
during development and explain how they were improved.
