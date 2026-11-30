# fix(alva): the skill no longer mentions the Thesis summary or title flags

Local record. Follows alva-ai/skills#706
(`docs/changelogs/2026-11-26-thesis-summary.md`).

## Change

- The CLI has no flag for a Thesis's summary or title, so the skill does not
  name one. Telling the Agent which flags not to pass only puts those flags
  in its context.
- `references/thesis.md`, "Summary": drops the sentence telling the Agent not
  to pass the summary flag or offer a name. What remains: the summary is the
  Thesis's name, Alva generates it and no one can set or change it, a rename
  request is answered with that, it may be briefly empty after publishing or
  a body change, and Thesis reads return it.
- `references/thesis.md`, the `update` bullet: drops "the summary is not a
  field you send".
- Evals: `target.thesis-summary` asserts the new Summary text and no longer
  excludes any flag text. The six mutations built on the summary or title
  flags are removed; the four that remove or contradict the Summary rules
  (preview shows a summary, empty-state note dropped, summary proposed in
  Notes, rename answer dropped) stay, with anchors on the reflowed text.

No version bump in this change.

## Verification

`node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva` (no
failed cases), `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir
skills/alva` (164/164), `node --test evals/alva-skill-docs/durable-agent.test.mjs`
(5/5); alva-skill-standard `audit.sh` (no broken links or orphans) and a cold
subagent pass (applied: a reflowed line and a description comma splice; not
applied: keeping flag excludes, which the owner asked to remove).
