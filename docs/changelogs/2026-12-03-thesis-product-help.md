# Explain Thesis and its notifications when asked

## 1–3. Context, behavior and design

Primary design: Backend `docs/changelogs/2026-12-03-thesis-help-context.md` (related PR to be linked). Alan approved on-demand Thesis lifecycle explanation using actual user evidence and minimal notification source linkage; he explicitly rejected proactive introductions after creation. Reuse existing Thesis commands and ALFS reads. A general product question needs no personal read; a personal question needs actual state, and a past notification needs its frozen context rather than today's follows.

## 4–6. Implementation, verification and decisions

Add a discoverable route and focused reference for product explanation, live Thesis/research/Signal/version/watchpoint reads, and optional Backend alerts.json context pointers. Keep missing/legacy context explicit; never fabricate ranking reasons, follow relationships, automatic edits or phone delivery. Do not mutate user resources to explain them. Existing documentation eval and relative-link verification; no E2E/paid model evaluation requested. Backend deploy precedes full pointer availability; fallback to supplied content and existing facts remains safe.

## 7. Outcome and evidence

Implemented the requested explanation route and focused `references/thesis-help.md`; reused existing commands rather than duplicating APIs. Personal answers use actual Thesis/version/evidence and exact owner notification context. Missing context, mutable files, incomplete selection reasons and phone-delivery uncertainty are explicit. No unsolicited creation introduction or user-resource mutations.

Verification: `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva` PASS after Dec4 main sync (149 cases, 2054 structural checks); `node --test evals/alva-skill-docs/durable-agent.test.mjs evals/alva-skill-docs/recipe-scripts.test.mjs` PASS (16 tests); `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva` PASS after Dec4 sync (212/212 mutations); 148 local Markdown links/anchors checked after main sync; `git diff --check` PASS. Initial publication advanced v1.45.0 → v1.45.1. On Dec4, sync with main’s Arrays route-order release v1.46.0 retains that content and advances this change to v1.46.1; the pinned-version case follows it. No Makefile/lint target in this repository; no invented linter. Six main-agent net-diff review passes completed with no unresolved finding. E2E Required: no.

Merge Backend first for exact context availability; existing content/current-fact fallback tolerates older responses. Related PR links are recorded in the PR descriptions.

## 8. Remaining work

No release authorized. Prompt behavior is documented and structurally checked; not measured with live model calls.
