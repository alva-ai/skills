# docs(alva): keep the backtest data rules in the Arrays documents

Follow-up to #779.

## Problem

"Data For A Backtest" repeated the shared rules of the Arrays skills and the Backtest lines of
five recipe endpoints, so a status change there would leave this skill wrong. It also sent the
agent to the endpoint document only, while the shared rules are in the skill's `summary`.

## Change

- `data-skills.md`: the section names both documents to read and keeps only what they do not
  say. The per-recipe notes are gone.
- `altra-trading.md`: `availableAt` keeps the two exceptions that change its value; reporting
  estimated times moves to Result Validity.
- `altra-v1-legacy.md`: the open-interest example makes one call and fails at the row limit; the
  PIT checklist names `observed_at`.
- `cases.json`: `target.backtest-data` checks the key rules and links, not each sentence.
