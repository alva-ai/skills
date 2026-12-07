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
