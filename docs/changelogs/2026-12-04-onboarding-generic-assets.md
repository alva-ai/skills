# Use generic investment-asset guidance in onboarding

## 1. Request and problem

Alan requested removal of the detailed BTC example from the public Alva Skill.
The current example hard-codes Bitcoin and three security-provider tickers.

## 2. Approved behavior

B1: Keep the distinction between a story's background subject and the actual
investment assets. F1: Remove the specific BTC/security-provider example.
Existing numbered viewpoints, localized actions and publication consent remain.

## 3. Design and risks

Replace the example with a generic background-versus-investment distinction.
Do not alter identity selection, research permissions or publication semantics.
The suggested bull/bear action copy was discussed separately; it is not adopted
by this removal. This remains part of unpublished version v1.49.0 in PR #730.

## 4. Implementation

Edit only `skills/alva/references/thesis.md` and this change record.

## 5. Verification plan

Run the existing full documentation regression. Review the complete PR diff and
the focused removal, verify publication/number-to-view guards remain intact,
and run whitespace and secret scans. Current-head CI runs the full mutation
and script suites. E2E Required: no; no paid replay or deployment requested.

## 6. Implementation checklist

- [x] B1: Preserve generic investment-asset and consent guidance.
- [x] F1: Remove the detailed BTC example without unrelated edits.

## 7. Outcome and evidence

Removed the specific example and retained the generic distinction. The existing
full documentation regression passed 150/150 cases and 2079/2079 checks:
`node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`.
The canonical Thesis reference contains none of the example's Bitcoin/BTC or
NET/LAES/ARQQ names. Six review passes covered scope, canonical ownership,
regression coverage, asset/consent boundaries, operations and documentation;
no actionable findings remain. The mutation targets and action wording did not
change. The previous head's 227 mutation and 21 script passes remain historical
evidence; the new head's full suites are checked through CI after push.

## 8. Remaining work

Observe current-head CI and review feedback after updating the existing PR.
Live model output is unverified. Human merge/deployment are separate actions.
