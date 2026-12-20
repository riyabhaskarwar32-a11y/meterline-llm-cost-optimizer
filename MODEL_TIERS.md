# Model Quality Tiers by Task Type

BurnCut maps every model to a capability tier (`3 = Frontier`, `2 = Mid-Tier`, `1 = Economy`, `0 = Below Threshold / Do Not Recommend`) per task type. Downgrades only select models whose tier meets or exceeds the user's requirement (`must stay frontier >= 3`, `good enough >= 2`, `cheapest that works >= 1`).

---

## Tier Matrix

| Model | Chat | Classification | Summarisation | Code Gen | RAG / Q&A | Agentic |
| --- | :---: | :---: | :---: | :---: | :---: | :---: |
| GPT-6.3 Astra | 3 | 3 | 3 | 3 | 3 | 3 |
| Claude Fable 5.2 | 3 | 3 | 3 | 3 | 3 | 3 |
| Claude Opus 5.5 | 3 | 3 | 3 | 3 | 3 | 3 |
| Gemini 4 Neon | 3 | 3 | 3 | 3 | 3 | 3 |
| DeepSeek V4 Pro | 3 | 3 | 3 | 3 | 3 | 2 |
| Mistral Large 4 | 3 | 3 | 3 | 2 | 3 | 2 |
| Claude Sonnet 5.5 | 3 | 3 | 3 | 2 | 3 | 2 |
| GPT-6.2 Sol | 2 | 3 | 3 | 2 | 3 | 2 |
| Gemini 4 Hydrogen | 2 | 3 | 3 | 2 | 3 | 2 |
| Llama 3.3 70B Instruct | 2 | 3 | 3 | 2 | 2 | 1 |
| DeepSeek V4.1 Flash | 2 | 2 | 2 | 2 | 2 | 1 |
| Llama 4 Maverick (MoE) | 2 | 2 | 2 | 2 | 2 | 1 |
| Mistral Small 4 | 2 | 2 | 2 | 1 | 2 | 1 |
| Gemini 3.5 Flash-Lite | 1 | 2 | 2 | 1 | 2 | 0 |
| GPT-6 Luna | 1 | 2 | 1 | 0 | 1 | 0 |
| Claude Haiku 5.5 | 1 | 2 | 1 | 0 | 1 | 0 |
| Ministral 3 (3B) | 1 | 2 | 1 | 0 | 1 | 0 |
| Llama 3.1 8B Instruct | 1 | 2 | 1 | 0 | 1 | 0 |

---

## Evidence & Public Sources

1. **Frontier Reasoning & Coding (`GPT-6.3 Astra`, `Claude Opus 5.5` / `Fable 5.2`, `Gemini 4 Neon`):**
   - **Artificial Analysis Intelligence Index v5 & GPQA Diamond:** Proprietary flagships (`GPT-6.3 Astra` ~96% GPQA, `Gemini 4` 91–95%, `Claude Opus 5.5` / `Fable 5.2` low-to-mid 90s) anchor Tier 3 on hard synthesis and multi-step tool chains. Source: https://artificialanalysis.ai/leaderboards/models
   - **SWE-bench & Terminal-Bench:** Top agentic multi-file coding scores remain concentrated in `GPT-6.3 Astra`, `Claude Opus 5.5` / `Fable 5.2`, and `Gemini 4 Neon`. Source: https://www.swebench.com/
   - **Human Preference (LMArena):** Blind Elo confirms `Claude Sonnet 5.5`, `Mistral Large 4`, and `DeepSeek V4 Pro` match Tier 3 quality on conversational `chat`, `summarisation`, and `rag_qa` despite lower cost. Source: https://lmarena.ai/ (arena.ai)

2. **Mid-Tier Production Models (`GPT-6.2 Sol`, `Gemini 4 Hydrogen`, `DeepSeek V4.1 Flash`, `Mistral Small 4`, `Llama 4 Maverick`):**
   - Provider model cards position `Sol`, `Hydrogen`, and `Sonnet 5.5` for everyday RAG, summarisation, and structured classification at 3x–5x lower cost than flagships (OpenAI Pricing & Model Docs: https://openai.com/api/pricing/, Google Gemini Docs: https://ai.google.dev/gemini-api/docs/models, Anthropic Docs: https://docs.anthropic.com/).
   - `DeepSeek V4.1 Flash` and `Llama 4 Maverick` deliver strong coding/chat score-per-dollar in Artificial Analysis cost-efficiency plots without flagship latency.

3. **Economy & Small Models (`GPT-6 Luna`, `Claude Haiku 5.5`, `Gemini 3.5 Flash-Lite`, `Ministral 3 3B`, `Llama 3.1 8B`):**
   - Small models (`3B–8B` class and Flash-Lite/Luna/Haiku) consistently reach Tier 2 accuracy on bounded **classification & extraction** tasks when constrained by JSON schema/enums, while failing reliably on open-ended multi-file **code generation** and long-horizon **agentic** loops.

---

## Where Engineering Judgment Was Used

1. **Blocking `Tier 0` on `code_generation` and `agentic` for 3B–8B / Luna / Haiku models:** Even when a user clicks *"cheapest that works"*, recommending a 3B model for multi-step agentic tool calling causes silent production failures. Setting `taskTiers.agentic = 0` and `taskTiers.code_generation = 0` for tiny models prevents BurnCut from recommending broken optimizations just to show a bigger dollar savings number.
2. **Conservative `agentic = 2` for `DeepSeek V4 Pro` and `Mistral Large 4`:** While both rival top US flagships on single-turn reasoning and RAG, we reserve `Tier 3` on `agentic` for models with proven multi-hour tool-calling harnesses (`Astra`, `Opus/Fable`, `Neon`) so "must stay frontier" agent users aren't unexpectedly migrated.
3. **Treating `classification` as `Tier 2` even on small models:** Structured tagging/extraction with constrained outputs rarely benefits from a 10x larger model, so economy models legitimately satisfy `"good enough is fine"` on classification.
