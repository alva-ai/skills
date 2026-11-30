# feat(alva): the Thesis summary is its generated name; no Thesis title

Local record. The CLI side is alva-ai/toolkit-ts#229
(`docs/changelogs/2026-11-26-thesis-summary.md` there), which removes
`--title` and reads `summary` from every Thesis response.

## Change

- Product decision: a Thesis's `summary` is its one-line name, and Alva
  always generates it. No one can set it, and the CLI has no `--summary`.
- `references/thesis.md` gains "Summary" under Authorship, the one place the
  rule lives: the summary is the Thesis's name, shown on its card next to the
  author; Alva generates it automatically after publishing and no one can set
  or change it; the Agent passes no `--summary` on create or update, never
  offers to write, propose or rename it, and says Alva generates the name when
  the author asks to rename a Thesis; right after publishing and after a body
  change it may be briefly empty while Alva generates it, which is not a
  failure; Thesis reads such as `alva thesis get` return it. The Update
  bullet points there: the summary is not a field you send.
- The skill names no Thesis title at all: Alva no longer stores or returns
  one, and the CLI has no `--title` (alva-ai/toolkit-ts#229). Every former
  title mention is removed: Authorship ("may propose a title"), Guided
  creation step 4 ("optional title"), the verbatim-body rule ("generate a
  title"), the preview field list, what voids a confirmation, the optional
  fields list ("Tickers and entity IDs are optional"), and the 500-byte title
  limit. After merging main's toolkit 1.0 text (#693), `--title` is also
  dropped from the Update rule's list of omitted flags that carry over. The
  `create` command line gains no summary flag, and that Update rule has no
  summary exception.
- Evals: new `target.thesis-summary` case. It asserts the Summary text and
  excludes the flag in value or list form, proposing, previewing or resending
  a summary, and every title mention. Mutations that fail it: a summary the
  Agent may propose and pass; `--summary` on the create line; `--title` on the
  create line; an Update exception that resends the summary; `--summary` in
  the Update send list; `--title` back in the Update carry-over list; a
  summary proposed in Notes; the rename answer
  dropped; a summary field in the preview; the empty-state note dropped.
  "A single newline after the summary" in the link layout now says "after the
  reporting sentence", so "summary" means only the name, and a pasted "titled
  view" in Thesis discussion is now "a view with a heading". The `thesis-create-omits-visibility`
  mutation anchor keeps main's create line.

No version bump in this change.

## Rollout

Ship this skill in an environment only after both of these are out there:

1. the toolkit release that contains alva-ai/toolkit-ts#229 (on top of
   toolkit 1.0, alva-ai/toolkit-ts#215), and
2. the matching SDK Dispatch release in that environment. Publishing the npm
   package does not update the embedded Dispatch (ALPI), and sdk-monorepo
   main still pins the Dispatch submodule to toolkit 0.39.0 (`6ab40b8`).

Before those releases the CLI does not return the summary this skill tells
the Agent to read, and still offers the `--title` the skill no longer names
(toolkit 1.0 alone still has `--title` on `thesis create` and `update`).
toolkit-ts#229 itself requires alva-ai/alva-backend#3996 to be deployed first.

## Verification

`node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva` (no
failed cases), `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir
skills/alva` (154/154), `node --test evals/alva-skill-docs/durable-agent.test.mjs`
(5/5); alva-skill-standard `audit.sh` (no broken links or orphans) and a cold
subagent judgment pass, whose findings are applied.
