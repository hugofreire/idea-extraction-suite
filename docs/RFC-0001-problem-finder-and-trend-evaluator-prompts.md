# RFC-0001: Problem Finder and Trend Evaluator – Prompt and Minimal Code Improvements

- Author: IDEA Extraction Suite
- Date: 2025-08-24
- Status: Draft
- Target: `packages/data-pipeline` + `packages/shared`

## Summary

This RFC improves the two core AI prompt surfaces:

- Problem Finder: extracts solvable business problems from long-form text.
- Trend Evaluator (ReAct): validates demand through search trends and produces a go/no-go signal.

It also proposes minimal, focused code changes to reduce parsing errors, align schemas, and tighten completion gating.

Goals:
- Increase the share of concrete, solvable problems (apps/services) with better evidence discipline.
- Reduce JSON parsing errors and drift during extraction.
- Make the ReAct loop more resilient (pivot behavior on “no data”), and avoid premature finishes.
- Align schemas with the actual output shape used by the pipeline.

Non-goals:
- Large-scale refactors, new features, or external API changes.

## Current State

### Problem Finder

- Prompt is defined in `packages/data-pipeline/src/scripts/problem-finder.ts` as `PROBLEM_EXTRACTION_PROMPT`.
- Model settings: `gemini-2.5-flash`, `temperature: 0.7`.
- Parser extracts first JSON-like block via a loose `/\{[\s\S]*\}/` match.
- Output is transformed to `Problem[]` with fields: `id, description, severity, frequency_indicators, context_snippet, potential_keywords`.
- Schema mismatch: `RawProblemsSchema` in `packages/shared/src/types/problems.ts` validates `problems` using a legacy `ProblemSchema` that expects very different fields (e.g., `problem_statement`, `problem_domain`, etc.). This can cause runtime validation failures.

### Trend Evaluator (ReAct)

- System prompt lives in `packages/data-pipeline/src/core/gemini-reasoning.ts` (`buildSystemPrompt` + context/reflection builders).
- It enforces single-keyword `keyword_trend` actions and a high-level order, but lacks explicit pivot rules when trend data is missing or low.
- Orchestrator (`react-orchestrator.ts`) contains completion checks in `generateFinalResult`, but the `finish_evaluation` handler can mark completion even when inputs are weak or incomplete.

## Problems Identified

- Extraction drift: Higher temperature and broad instructions lead to verbose or non-software problems.
- Evidence weakness: Snippets aren’t required to be verbatim, reducing traceability.
- Keyword quality: No head vs symptom guidance; risk of long/jargon phrases.
- JSON fragility: The prompt doesn’t enforce JSON-only output; parser uses a broad brace match.
- ReAct resilience: Lacks explicit keyword pivot heuristics on "No data"/errors.
- Premature finish: `finish_evaluation` can mark completion even if trend data/score are insufficient.
- Schema mismatch: The runtime object shape doesn’t match the legacy Zod schema.

## Proposal

### 1) Problem Finder – Prompt Update

Replace the existing prompt text with the following (keeps output fields identical; safer JSON discipline):

```
You are a business problem extraction specialist. Return ONLY a single JSON object (no prose). From the book transcription, identify concrete, actionable problems and unmet needs that are solvable by a software product or a service (e.g., app, SaaS, platform). Exclude vague, purely mindset, or offline-only operational issues.

Requirements:
- Extract 5–12 distinct problems. Make them non-overlapping across persona, trigger, or constraint.
- Do not propose solutions. Focus on the negative outcome, cause, or constraint.
- Use short, specific language reflecting real-world pain (not slogans).

For each problem, return these fields only:
1. description: One-sentence problem statement including persona and trigger if possible.
2. severity: 1–5 (5 = high stakes or frequent and costly; 1 = mild), calibrated to the text.
3. frequency_indicators: 2–5 phrases suggesting the problem is common (e.g., "every day", "constantly", "always", or repeated mentions in the text).
4. context_snippet: 50–100 character verbatim quote from the transcription evidencing the problem. Prefer exact wording, not paraphrase.
5. potential_keywords: 3–5 short search terms users would actually type. Include at least:
   - 1 head term (category, e.g., "email management", "task management")
   - 1 symptom term (pain phrasing, e.g., "video call fatigue", "meeting overload")
   - Keep them short; avoid long phrases and jargon.

Output format:
{
  "problems": [
    {
      "description": "…",
      "severity": 3,
      "frequency_indicators": ["…", "…"],
      "context_snippet": "…",
      "potential_keywords": ["…", "…", "…"]
    }
  ],
  "extraction_confidence": 0.0–1.0
}

Book transcription to analyze:
```

Model settings change:
- Lower `temperature` from `0.7` to `0.2–0.3` for faithful extraction and consistent JSON.

Parser resiliency:
- Prefer fenced JSON blocks if present (```json … ```), else fall back to first `{…}`. Fail clearly if no JSON is found.

### 2) Trend Evaluator – Prompt Updates

System prompt (`buildSystemPrompt`) – revised language:

```
You are a senior market research analyst specializing in business opportunity evaluation using a ReAct loop. Your job: determine if a problem shows evidence of demand through search trends and produce a clear, data-backed go/no-go signal.

ReAct format:
1) THOUGHT: Outline 2–3 candidate keywords (head, symptom, or adjacent term) and select ONE to try first. If a prior attempt had no data or errors, pivot to the next simplest candidate.
2) ACTION: Use exactly one of:
   - keyword_trend {"keywords": ["single search term"]}
   - calculate_trend_score
   - finish_evaluation

Tool rules:
- keyword_trend: Use only ONE short, simple keyword that people actually type (e.g., "email management", "parental control", "task management", "video call fatigue"). Avoid long phrases, jargon, or multi-clause text.
- If observation contains "No trend data", "No data available", or an error, immediately try a different, simpler keyword (e.g., move from solution or brand terms to a category or symptom term).
- Aim to collect ≥6 months of data before scoring; ≥12 months preferred. If <6 months, acknowledge lower confidence.

Scoring and finish:
- Only call calculate_trend_score after at least one successful keyword_trend returned monthly data.
- Only call finish_evaluation once you have both: trend data and a calculated trend score. Then synthesize the business potential based on the score and data quality.

Think in the configured market context (geo targets are predefined; assume US if unspecified). Be precise and pragmatic.
```

Context prompt (`buildContextPrompt`) – additions:
- If last observation included "No trend data" or an error, append: `NEXT ACTION: Try 'keyword_trend' with a simpler head or symptom keyword.`
- If collected data < 6 months, append: `NEXT ACTION: Continue keyword iterations to reach ≥6 months of data before scoring.`
- Display configured `geo_targets` to reinforce market context.

Reflection prompt (`buildReflectionPrompt`) – revised framing:
- Ask to reflect on demand signal (volume, momentum, sufficiency of months), whether to pivot the keyword, and confidence given geo context.

### 3) Minimal Code Changes

Scope: focused, backward-compatible where possible.

1. Align schemas with actual output shape
   - Add a new Zod schema matching the extracted problem shape:
     - `ExtractedProblemSchema` with fields: `id (uuid)`, `description (string)`, `severity (1–5)`, `frequency_indicators (string[])`, `context_snippet (string)`, `potential_keywords (string[])`.
   - Update `RawProblemsSchema.problems` to use `ExtractedProblemSchema` instead of the legacy `ProblemSchema`.
   - Keep `ProblemSchema` for legacy datasets and imports.

2. Problem Finder generation settings
   - In `packages/data-pipeline/src/scripts/problem-finder.ts`, set `temperature` to `0.2–0.3`.
   - Add JSON-only reminder at the start and end of the prompt.

3. JSON parsing hardening (Problem Finder)
   - Prefer fenced JSON block extraction (```json … ```), else use the first balanced `{…}` span; throw a descriptive error if not found.

4. Finish gating (Trend Evaluator)
   - In `handleFinishEvaluationAction`, only set `is_completed = true` if both `trend_score` and `collected_trend_data.size > 0` are present. Optionally ensure ≥6 data points for higher confidence; otherwise, return a reflection advising more data.

5. Action JSON parsing (TrendResearchTool)
   - Replace the regex-only extraction with a safer approach: extract the substring between the first `{` and last `}`, then `JSON.parse`, validate `keywords` array, and take the first keyword.

6. Context clarity
   - In `buildContextPrompt`, include `geo_targets` from config in the status block.

### 4) Backward Compatibility

- Keep legacy `ProblemSchema` for older JSONL files and import tools.
- Update only the validator used by the new pipeline writes (`RawProblemsSchema`) to reference the new extracted shape.
- Web viewer and downstream processors that rely on `description`, `severity`, etc., will work unchanged (they use the new shape already).

### 5) Rollout Plan

1. Land prompt text updates (no runtime behavior change risk) behind a minor version bump of data-pipeline.
2. Lower Problem Finder temperature and add JSON parsing hardening.
3. Ship schema alignment in `@idea-extraction/shared`; validate on baselines.
4. Tighten finish gating and keyword pivot logic messaging; verify with mock reasoner runs.
5. Monitor metrics; if parse failures or completion rates regress, rollback prompt changes only.

### 6) Validation & Metrics

- Problem Finder
  - JSON parse failure rate (<1%).
  - Avg. unique problems per transcription (post-dedup) — target stable or higher with less overlap.
  - Share of problems with valid verbatim quotes (>95%).

- Trend Evaluator
  - % of runs pivoting to a second keyword upon "No data" (as needed).
  - % of evaluations finishing with both trend data and a score (>95%).
  - Avg. iterations until finish (target 2–3 with valid data).

### 7) Risks & Mitigations

- Stricter JSON-only instruction may reduce model verbosity but increases reliability — mitigated by including clear format and examples.
- Lower temperature could under-extract edge cases — mitigated by allowing up to 12 items and diversity guidance.
- Schema change could break old consumers — mitigated by keeping the legacy schema and updating only the writer validation.

### 8) Alternatives Considered

- Keep prompts unchanged and harden parsing only — does not address upstream quality.
- Add more complex solution fields to the problem output — out of scope for minimal change.

### 9) Open Questions

- Do we want to formally union-validate `RawProblemsSchema.problems` against both legacy and new shapes for a transition period?
- Should we enforce ≥6 data points as a hard requirement for scoring, or treat it as a confidence downgrade only?
- Should we add a lightweight keyword-candidate memory across iterations to avoid retrying the same failed term?

## Appendix: Suggested Code Diffs (Illustrative)

> Note: These are indicative snippets; actual implementation will follow repository style.

1) Problem Finder model settings (lower temperature)

```ts
// packages/data-pipeline/src/scripts/problem-finder.ts
generationConfig: {
  temperature: 0.2,
  topK: 40,
  topP: 0.95,
  maxOutputTokens: 8192,
}
```

2) Safer action JSON parsing

```ts
// packages/data-pipeline/src/evaluation/tools/trend-research-tool.ts
const jsonStart = action.indexOf('{');
const jsonEnd = action.lastIndexOf('}');
if (jsonStart === -1 || jsonEnd === -1 || jsonEnd <= jsonStart) {
  throw new Error('Invalid action format: missing JSON payload.');
}
const payload = JSON.parse(action.slice(jsonStart, jsonEnd + 1));
const [first] = (payload.keywords || []).map((k: string) => String(k).trim()).filter(Boolean);
if (!first) throw new Error('Invalid action payload: keywords must be a non-empty array of strings.');
return [first];
```

3) Finish gating guard

```ts
// packages/data-pipeline/src/evaluation/react-orchestrator.ts
if (!this.state.trend_score || this.state.collected_trend_data.size === 0) {
  return 'Cannot finish: missing trend data or score. Try another keyword or calculate_trend_score.';
}
// Only then set is_completed = true
```

4) New extracted problem schema

```ts
// packages/shared/src/types/problems.ts
export const ExtractedProblemSchema = z.object({
  id: z.string().uuid(),
  description: z.string().min(10).max(500),
  severity: z.number().int().min(1).max(5),
  frequency_indicators: z.array(z.string().min(2).max(100)).min(1).max(5),
  context_snippet: z.string().min(20).max(200),
  potential_keywords: z.array(z.string().min(1).max(60)).min(3).max(6),
});

export const RawProblemsSchema = z.object({
  // …
  problems: z.array(ExtractedProblemSchema),
  // …
});
```

