# Thesis notification facts and retained context

## 1–3. Context, behavior and design

Primary design: Backend `docs/changelogs/2026-12-03-thesis-help-context.md`, [PR4138](https://github.com/alva-ai/alva-backend/pull/4138). Existing `references/thesis.md` already covers Thesis definition, publication, managed research, Signals, watchpoints, returns, maintenance, permissions and consent. Alan originally approved on-demand explanations and minimal notification linkage, rejected unsolicited introductions, then clarified on Dec4 that this Skill change should add only missing facts in the existing reference, leaving answer synthesis to the model.

The original separate help reference was consolidated into `thesis.md`, then its duplicate explanations and answer procedures were removed after a complete read. The final addition is a factual subsection under Thesis tracking: the relation between research, reminders and Today, plus the existing notification view and its optional run-context fields. No independent help route or reference remains.

## 4–6. Implementation, verification and decisions

Retain existing Thesis instructions and routes unchanged. Add `Notifications and Today` under `Thesis tracking`, covering nonexclusive content sources, notification records, owner-scoped optional `context`, Today/Immediate material locations and fields, and retention/selection/delivery limits. Backend deploy supplies the optional mapping. Reuse existing ALFS reads; no new command, account scan, write or generated answer.

Keep the Skill version and pinned assertion at v1.47.1 after additive sync of main's v1.46.0 and v1.47.0 releases. Verification uses the existing doc eval, durable-agent/recipe tests, mutation smoke, relative-link check, diff check and secret scan. No Makefile/lint target exists. E2E Required: no; no paid model evaluation requested.

## 7. Outcome and evidence

Compared the complete reference against every proposed addition. Removed repeated definitions, research/Signal/watchpoint reads, version/pagination/status explanations, consent guidance, sample answers and answer workflows. The only product-document addition is the 32-line factual subsection; existing routes are unchanged. Version metadata and its existing assertion remain aligned.

Final reduced-tree verification: `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva` PASS (150 cases, 2070 structural checks); `node --test evals/alva-skill-docs/durable-agent.test.mjs evals/alva-skill-docs/recipe-scripts.test.mjs` PASS (21 tests); `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva` PASS (222/222 mutations). 144 local Markdown links/anchors, `git diff --check`, and staged/range/PR-body secret scans passed. Six main-agent complete net-diff review passes found no unresolved issue. No migration or deployment change.

## 8. Remaining work

Finish current-head publication checks. Static checks do not measure model answer quality. Notification material can be absent or mutable, and Today does not retain every ranking reason. No release authorized.
