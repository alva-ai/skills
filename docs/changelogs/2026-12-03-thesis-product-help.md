# Explain Thesis and its notifications when asked

## 1–3. Context, behavior and design

Primary design: Backend `docs/changelogs/2026-12-03-thesis-help-context.md` (related PR to be linked). Alan approved on-demand Thesis lifecycle explanation using actual user evidence and minimal notification source linkage; he explicitly rejected proactive introductions after creation. Reuse existing Thesis commands and ALFS reads. A general product question needs no personal read; a personal question needs actual state, and a past notification needs its frozen context rather than today's follows.

## 4–6. Implementation, verification and decisions

Add a discoverable route and a section in the existing `references/thesis.md` for product explanation, live Thesis/research/Signal/version/watchpoint reads, and optional Backend alerts.json context pointers. Keep missing/legacy context explicit; never fabricate ranking reasons, follow relationships, automatic edits or phone delivery. Do not mutate user resources to explain them. Existing documentation eval and relative-link verification; no E2E/paid model evaluation requested. Backend deploy precedes full pointer availability; fallback to supplied content and existing facts remains safe.

## 7. Outcome and evidence

Implemented the requested explanation route within `references/thesis.md`; the initially separate `thesis-help.md` was consolidated there on Dec4 at Alan’s request. Reused existing commands rather than duplicating APIs. Personal answers use actual Thesis/version/evidence and exact owner notification context. Missing context, mutable files, incomplete selection reasons and phone-delivery uncertainty are explicit. No unsolicited creation introduction or user-resource mutations.

Verification: `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva` PASS after Dec4 main sync (150 cases, 2070 structural checks); `node --test evals/alva-skill-docs/durable-agent.test.mjs evals/alva-skill-docs/recipe-scripts.test.mjs` PASS (21 tests); `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva` PASS after Dec4 sync (222/222 mutations); 149 local Markdown links/anchors checked after main sync; `git diff --check` PASS. Initial publication advanced v1.45.0 → v1.45.1. On Dec4, first sync with main’s Arrays route-order release v1.46.0 advanced this change to v1.46.1. Main then advanced to v1.47.0 (discovered-endpoint call script) during validation; a second sync retains both upstream releases and advances this change to v1.47.1 with the pinned-version case aligned. No Makefile/lint target in this repository; no invented linter. Six main-agent net-diff review passes completed with no unresolved finding. E2E Required: no.

Merge Backend first for exact context availability; existing content/current-fact fallback tolerates older responses. Related PR links are recorded in the PR descriptions.

## 8. Remaining work

No release authorized. Prompt behavior is documented and structurally checked; not measured with live model calls.
