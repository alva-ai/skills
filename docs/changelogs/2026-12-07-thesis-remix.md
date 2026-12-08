# feat(alva): Thesis Remix in the Thesis reference

Primary record: alva-backend `docs/changelogs/2026-12-07-thesis-remix.md`.

## 1. Background and Current State

`skills/alva/references/thesis.md` drives Thesis creation. A quoted Thesis (Ask Alva) is read-only context. The Update opening already arrives as a system reminder that follows a Thesis start option.

## 2. Problem Model and End-to-End Behavior

- B3: a Remix section covering:
  - the Remix opening reminder: "use as is" goes straight to the preview, and "edit" asks what to change, with quick options;
  - what is copied (body, assets and directions, weights when unchanged and marked as from the original) and what takes new defaults (no images, default visibility, return and Signals, a regenerated summary);
  - authorship: no added opinions, and supplements go to Notes;
  - the user's language;
  - the preview shows the source;
  - publish with `alva thesis create --remixed-from <id>`.
- Ask Alva → "write my own from this" switches into the Remix flow with the quoted Thesis as the source.
- F1: Remix of the user's own Thesis is steered to Update. F3: a source that has turned private or been deleted still publishes.

## 3. Research, Findings, and Architecture Decision

The section reuses the Guided creation, Publication preview and Confirmation sections instead of duplicating them.

## 4–8

See the primary record ("skills" checklist item).

## Review against the PRD (2026-12-08)

- Copy follows the PRD: the preview's source line is “改写自 alice 的观点” /
  "Remixed from alice's thesis" (the App's source label), and kept weights
  are marked “沿用原 Thesis” / "kept from the original Thesis".
- The two starts are spelled out (Remix button with its Thesis start
  reminder; a quoted Thesis). Following a request made turns after the
  quote, or asking which of several quotes, is left to the model: no rule.
- "Edit" offers its quick options as actions (PRD: 给几个快捷选项); the draft
  translates a source in another language; weights the user gives win.
- `THESIS_REMIX_SOURCE_NOT_FOUND` no longer says the original was deleted:
  Backend still publishes over a private or deleted source, and the reason
  means the value names no released Thesis (such as a number for the id), so
  Alva re-reads the source and retries once with its id.
- Quoted Thesis context: a Remix still publishes only after its preview is
  confirmed.
- `node evals/alva-skill-docs/skill-doc-eval.mjs`: 152/152 cases, 2121/2121
  checks.
- Trimmed what other rules already cover: the user naming the change
  directly, the user's weights (Positions), and the Authorship restatement
  (one line: copied claims become the user's). Kept the translation line: it
  overrides the body-preservation rule, as the PRD asks.
- Review (alva-bot01): a quote-started Remix copies the quoted version
  (`alva thesis version get --number --version`), keeping the Thesis `id`
  for `--remixed-from`. Evals 152/152, 2121/2121 checks.
