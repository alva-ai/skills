# fix(alva): read the Thesis allocation under `return` (v1.40.1)

## What changes

- Toolkit 1.0 `alva thesis return --id <id> --detail` prints
  `ThesisReturnInfo`: `{return: {allocation, updates: [{positions}]},
  tracking}` (toolkit-ts `v1.0.0`, `src/resources/theses.ts`
  `thesisReturn`). The "Thesis return" section already names
  `return.allocation` and `return.updates[].positions`, but two older
  `references/thesis.md` passages still read a top-level `allocation`:
  - "Positions", the Update preview: the current shares come from
    `return.allocation`; while archived, the pre-archive shares are the last
    Update's `positions[].weight` in `return.updates`; with no
    `return.allocation`, the current shares cannot be read.
  - "Existing Thesis lifecycle", Know the current position: read
    `return.allocation`.
- An agent following the old paths found no `allocation` and could report
  that the current shares were unavailable, or preview a resize without them.
- Found by Codex review on the v1.40.0 sync,
  https://github.com/alva-ai/sdk-monorepo/pull/632#discussion_r4763702490.
- Version v1.40.1 (`SKILL.md`, the version assertion in `cases.json`); the
  case assertions follow the new wording and now also require the Update
  preview's `return.allocation`.

## Verification

See the PR description for the eval results.
