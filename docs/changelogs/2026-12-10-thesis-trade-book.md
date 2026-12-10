# feat(alva): present Alva's rebalances as trades, not rebalance Updates

Local record. Primary: alva-backend
`docs/changelogs/2026-12-10-thesis-trade-book.md`; B/F/D/R IDs refer to it.

## 1. Background and current state

`skills/alva/references/thesis.md` "Conditions and rebalances" describes an
executed proposal as a rebalance Update that publishes on the author's
Thesis and notifies followers, and tells the Agent to present an Update with
`rebalance` set.

## 2. Behavior

B1, B3 and R1 of the primary record as the skill states them: an executed
proposal is a trade (state `APPLIED` or `ACCEPTED`) that publishes no Update;
the return and `return.allocation` hold it; an Update after trades keeps every
traded position it repeats from the author's previous Update, and only a
different direction or share changes it.

## 3. Decision

D1, D14 of the primary record. No CLI surface changes: the trade is read
through `proposals list` and `return --detail`.

## 4. Change

- `skills/alva/references/thesis.md`: Trade mode, Answering a proposal, the
  "Rebalance Updates" section becomes "Trades" (with the merge rule and R10's
  answer), and the Thesis return definitions name trades.
- `skills/alva/SKILL.md`: the routing row says "proposed or traded".
- `evals/alva-skill-docs/cases.json` (`target.thesis-watchpoint-conditions`)
  and `mutation-smoke.mjs` (retargeted mutation, plus
  `thesis-trade-undone-by-a-repeat`).

## 5. Verification

- `node evals/alva-skill-docs/skill-doc-eval.mjs --out <tmp>`: Cases 155/155.
- `node evals/alva-skill-docs/mutation-smoke.mjs`: 246/246 mutations failed
  as expected.

## 6. Human decisions

As in the primary record (2026-12-10).

## 7. Outcome

See section 5.

## 8. Remaining work

Release the skill after the Backend is on STG; the text is wrong for a
Backend that still publishes rebalance Updates.
