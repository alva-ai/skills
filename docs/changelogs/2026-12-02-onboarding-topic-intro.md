# feat(alva): first-Thesis onboarding explains a topic before asking, and talks plainly (v1.41.0)

Local record. Primary record: alva-backend
`docs/changelogs/2026-12-02-first-thesis-copy-and-language.md`.

## Why

Stg walkthrough on 12-02 with v1.40.1 (product review):

- Every turn opened with "I'll use the Alva skill / first-Thesis workflow to
  …", and later turns with "I'll keep… / I'll publish…".
- A tapped topic card got only "Where do you stand, and why? One sentence is
  enough.", though the user may not know the story; "one sentence is enough"
  reads as stiff.
- All of the card's tickers were attached (ASML and NET with no direction
  next to the user's PLTR call).
- The preview listed Visibility, Positions, the Thesis return warning,
  Signals and Notes, and offered "Turn off return and publish".
- The post-publish sentence was paraphrased.

## What changes

`references/thesis.md`, "Onboarding first Thesis":

- Talk plainly: reply in the App's language the reminder names (alva-backend
  now adds it); no announcing steps, no naming the skill, workflow, tools or
  reference; no lead-in before the preview; never set an answer length.
- Draft as soon as the user states a view or leaning.
- A link: read it, ask which point the user agrees with; the article is not
  the user's view.
- Market topics: explain the topic in two or three sentences from the card,
  with no added figures, dates or claims; one line each on the two sides;
  then ask “你怎么看？更认同哪一边，还是有别的想法？” / "What do you think? Which
  side are you closer to, or do you see it differently?". With no view, ask
  once which side they lean toward. Attach only the tickers the user's view
  is about (the topic's when it names none).
- Preview: the body and one direction line only (none without an asset);
  Notes only for a relative call or a call with no direction; only Publish /
  Change something; publish with the return on.
- After publishing: the completion sentence word for word; no fallback
  Thesis link when the version number is unknown.

Version v1.41.0 (`SKILL.md`, the version assertion in `cases.json`).

## Verification

- `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`:
  63/63 cases, 1038/1038 checks; `target.thesis-onboarding-first-thesis`
  asserts the new rules.
- `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`:
  168/168 mutations caught; `thesis-onboarding-topic-skips-the-question` is
  replaced by `thesis-onboarding-topic-skips-the-introduction`, and
  `-attaches-every-topic-ticker`, `-offers-turn-off`, `-announces-steps` are
  new.
- `node --test evals/alva-skill-docs/durable-agent.test.mjs`: pass.

## Risks

- "Do not announce what you are about to do" fights a platform-wide habit;
  retest on stg after release.
- Open PR #717 also targets v1.41.0; whichever lands second bumps.
