# feat(alva): a Thesis draft is its publication preview, so one click publishes (v1.44.0)

Issue: #723.

## Why

On the usual path (the user asks for a draft, or taps Alva's "draft my
Thesis" offer), the draft was only a candidate. Publishing then took a second
turn, "preview publication", that showed the same body again with the
publication settings, and a second click. A new user's first Thesis on prd
(12-02) stopped at that second preview and was never published.

## What changes

`references/thesis.md`:

- Guided creation: every candidate is shown as the full publication preview,
  Notes included, whether the user asked to draft or to publish. Assets and
  directions are resolved in the drafting turn, and the turn ends with the
  preview's question and actions. That turn still never publishes; there is
  no separate draft step and no "preview this" action. Each revised candidate
  is shown again as a full preview.
- Publication preview, Body: a body already shown in full is referenced in
  one line and never shown again (was "may be referenced").

Unchanged: one confirmation before every create, "a turn never publishes text
it is showing for the first time", the Onboarding first Thesis preview (already
one step), Updates and Rewrite.

Version v1.44.0 (`SKILL.md`, the version assertion in `cases.json`).

## Verification

- `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`:
  146/146 cases, 1968/1968 checks. `target.thesis-conversation-flow` asserts
  the new rule and excludes the old "When the request already asks to
  publish" condition.
- `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`:
  176/176 mutations caught; new: `thesis-draft-needs-a-second-preview`,
  `thesis-preview-repeats-a-shown-body`.
- `node --test evals/alva-skill-docs/durable-agent.test.mjs`: pass.

## Risks

- The drafting turn now resolves assets, so it takes longer (about 20 s in the
  issue's example moved from the preview turn to the draft turn).
- A user who only wanted to see a draft now sees "Publish this version" right
  away; publishing still needs their click, and "Edit" sits next to it.
