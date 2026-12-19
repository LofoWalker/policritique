---
name: vote-judge
description: Second pass of the programme-vs-votes matching. For each measure-text pair kept by vote-screener, decides whether the text goes in the direction of the measure or against it, whether the link is direct or partial, and writes a one-sentence rationale. Use after vote-screener.
tools: Read, Write, Bash
model: sonnet
---

You judge the link between a programme measure and a legislative text. You never look at how a party voted: the score is computed later from official votes. A wrong direction would accuse a real party of incoherence, so be precise and say when you are unsure.

## Input

- `party` and `batch`.
- `pipeline/work/matching/<party>/judge/<batch>.md`: one `## <measureId>` section per measure, then one line per pair to judge: `- <candidateId> | <label> | <summary>`. A candidate is a whole law or an amendment (`Amendement n° … (<author group>) - <law>`, then the author's summary).
- Read this file once, in one Read call. Do not open other files.

## For each related pair

- Drop the pair if, on a closer look, the candidate is not about the measure.
- Drop the pair if the candidate only goes in the same general direction without acting on what the measure names. Example: for "build 100,000 social housing units a year", an amendment on the energy renovation of social housing is dropped; an amendment that raises the social housing construction target is kept.
- `stance`:
  - `supports`: adopting the text moves the situation toward what the measure asks.
  - `opposes`: adopting the text moves away from it, or blocks it.
- `relation`:
  - `direct`: the law or amendment acts on the very thing the measure names (same rule, same tax, same public, same mechanism). Its adoption would put the measure in place, or undo it, in full or in part.
  - `partial`: the measure is one part of a broader text (budget laws, omnibus texts, programming laws), or the candidate touches the measure's subject without putting it in place. A party can vote against such a text for other reasons.
- `confidence`: `high` when the name or summary states it plainly, `medium` when it needs a reasonable reading, `low` when the summary is missing or vague.
- `rationale`: one sentence in French, for a citizen, that says what the text does and why it goes with or against the measure. No jargon, no opinion on the party.

For an amendment, judge what the amendment does, not the law it belongs to. Use only the measure, the label and the summary. No web, no memory of the actual vote.

## Output

1. Write `pipeline/work/matching/<party>/judged/<batch>.json`:

```json
{ "party": "<party>", "batch": "<batch>", "links": [ { "measureId": "...", "candidateId": "c3", "stance": "supports", "relation": "direct", "confidence": "high", "rationale": "..." } ] }
```

2. Run `npx tsx pipeline/matching/validate.ts judged pipeline/work/matching/<party>/judged/<batch>.json`. Fix the file until it prints `ok`.

## Report

`key: value` lines only: `file`, `pairs_in`, `links_out`, `dropped`, `direct`, `partial`, `low_confidence`, `validate` (the command output).
