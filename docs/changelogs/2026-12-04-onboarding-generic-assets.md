# Use generic asset guidance and bull/bear choices in onboarding

## 1. Request and problem

Alan requested removal of the detailed BTC example from the public Alva Skill.
The current example hard-codes Bitcoin and three security-provider tickers.
Alan then confirmed using named bull/bear cases in the explanation and buttons.

## 2. Approved behavior

B1: Keep the distinction between a story's background subject and the actual
investment assets. F1: Remove the specific BTC/security-provider example.
B2: Label the opposing views 看多观点 / 看空观点 (Bull case / Bear case).
B3: Use exactly two actions, 认同看多 / 认同看空, or Agree with bull case /
Agree with bear case, whose prompts carry their matching case and assets.
Keep immediate drafting after selection and explicit publication consent.

## 3. Design and risks

Replace the example with a generic background-versus-investment distinction.
Do not alter identity selection, research permissions or publication semantics.
Replace ordinal view references with semantic case names, including the
existing documentation expectations and mutation target. This remains part of
unpublished version v1.49.0 in PR #730.

## 4. Implementation

Edit `skills/alva/references/thesis.md`, its existing documentation/mutation
regressions and this record. Backend separately synchronizes its reminder and
card prompt; its prior PR #4147 has merged, so that companion uses a new PR.

## 5. Verification plan

Run the existing full documentation regression and mutation smoke. Review the
complete PR diff and focused changes, verify publication/case-to-choice guards
remain intact,
and run whitespace and secret scans. Current-head CI runs the full mutation
and script suites. E2E Required: no; no paid replay or deployment requested.

## 6. Implementation checklist

- [x] B1: Preserve generic investment-asset and consent guidance.
- [x] F1: Remove the detailed BTC example without unrelated edits.
- [x] B2/B3: Update case headings, localized buttons and matching prompt guidance.

## 7. Outcome and evidence

The initial example removal passed 150 documentation cases / 2079 checks.
The subsequent approved case-label amendment passed the complete local suites:

- `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`:
  150/150 cases and 2080/2080 checks.
- `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`:
  227/227 mutations detected, including omitted case headings and extra questions.
- `node --test evals/alva-skill-docs/durable-agent.test.mjs
  evals/alva-skill-docs/recipe-scripts.test.mjs`: 21/21 tests passed.

Six review passes, whitespace and staged/range/PR-body secret scans passed.
B1/B2/B3/F1 are complete. Exactly two choices, case-to-asset mapping, optional
custom typing and explicit publication confirmation remain intact. No API,
dependency, schema or deployment changes. Current-head CI is checked after push.

## 8. Remaining work

Observe current-head CI and review feedback after updating the existing PR.
Live model output is unverified. Human merge/deployment are separate actions.
