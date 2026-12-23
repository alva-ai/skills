# A Remix of one's own Thesis

## Problem

The Remix button works on one's own Thesis since alva-ai/alva-backend#4507, and the backend no
longer returns `THESIS_REMIX_OWN`. `thesis.md` still told the agent that such a Thesis is not
remixed. On STG, Remix on one's own Thesis opened normally, then "Use as is" was answered with
"This Thesis is already yours, so it can't be remixed" and an offer to preview an Update.

## Change

- `thesis.md`: one's own Thesis is remixed the same way, into a new Thesis, and is named
  "your earlier thesis" instead of by its author. The `THESIS_REMIX_OWN` branch is gone.
- `SKILL.md`, `request-routing.md`: the route covers any Thesis, not only someone else's.
- `cases.json`: `target.thesis-remix` checks the new rule.

## Release

An environment needs a backend with #4507 before it uses this skill version. An older backend
refuses the publication with `THESIS_REMIX_OWN`.
