# feat(alva): ask a first-Thesis topic card's stance before drafting (v1.40.0)

Local record. Primary record: alva-backend
`docs/changelogs/2026-12-01-onboarding-hot-topics.md`
(https://github.com/alva-ai/alva-backend/pull/4076).

## What changes

- The first-Thesis onboarding chat now opens with two options; Show me
  today's topics shows topic cards (a Market Backdrop theme's headline and
  tickers). A card's message starts "I picked this market topic for my first
  Thesis." and carries the headline, summary, tickers and source.
- `references/thesis.md`, "Onboarding first Thesis": the "Examples" rule
  (the greeting's examples option, removed in alva-backend#4054) becomes
  "Market topics": reply with only “你怎么看？为什么？一句话就够了。” / "Where do
  you stand, and why? One sentence is enough.", then draft from the answer,
  with the topic's tickers as candidate assets in the direction the stance
  implies; the topic's summary is never published as the user's view.
- Version v1.40.0 (`SKILL.md`, the version assertion in `cases.json`).

## Verification

- `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`:
  pass, including `target.thesis-onboarding-first-thesis` with the new rule.
- `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`:
  165/165 mutations caught, including the new
  `thesis-onboarding-topic-skips-the-question`.
- `node --test evals/alva-skill-docs/durable-agent.test.mjs`: pass.
