# Preserve onboarding guidance on the latest public Alva Skill (v1.49.0)

## 1. Request and problem

Alan requested conflict resolution in existing Skills PR #730 and canceled the
separate short-title rewrite. Main advanced through v1.48.0 while this PR still
claimed v1.47.0, conflicting in the Skill version and matching eval assertion.

## 2. Approved behavior

- B1: Preserve main's endpoint-call recipes, notification-source documentation
  and Thesis research-coverage help.
- B2: Preserve the approved onboarding investment-asset explanation, numbered
  opposing views and exactly two localized actions, followed by explicit
  publication confirmation. Ordinary Thesis creation stays unchanged.
- F1: Resolve the version collision without rewriting shared branch history.

## 3. Design and risks

Merge main into the existing feature branch and advance the Skill and matching
assertion to v1.49.0. Keep the merge additive. Do not implement the canceled
card-title rewriting proposal or change any API, runtime, dependency or schema.
Static documentation tests prove guidance structure, not live model behavior.

## 4. Implementation

Merged main a98180d. Resolved only the two conflicting version lines. The Thesis
reference and mutation definitions merge automatically, retaining both main's
research/notification guidance and this PR's approved onboarding instructions.
Updated the companion record's release version; no other repository changed.

## 5. Verification plan

Run doc regression, mutation smoke, Durable Agent and recipe-script tests;
inspect the complete net diff against main; perform six review passes, whitespace
and secret scans. E2E Required: no. No paid model replay or deployment requested.

## 6. Implementation checklist

- [x] B1: Main is a merge parent and its files remain intact outside this PR's scope.
- [x] B2: Existing onboarding guidance, tests and consent boundaries retained.
- [x] F1: Conflict markers removed; version/assertion agree at v1.49.0.
- [x] Canceled title rewrite excluded.

## 7. Outcome and evidence

The merged tree passed all planned local checks:

- `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`:
  150/150 cases and 2079/2079 checks.
- `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`:
  227/227 mutations detected.
- `node --test evals/alva-skill-docs/durable-agent.test.mjs
  evals/alva-skill-docs/recipe-scripts.test.mjs`: 21/21 tests passed.
- Six review passes and whitespace/secret scans passed. The onboarding section
  is byte-identical to the approved feature head before this merge, and the
  complete net diff is confined to this PR's guidance, regressions and records.

B1/B2/F1 are complete locally. Current-head GitHub checks are verified after push.

## 8. Remaining work

Update the existing PR and verify its current-head CI and feedback. Human merge
and any deployment remain separate actions. Live model/tool output is unverified.
