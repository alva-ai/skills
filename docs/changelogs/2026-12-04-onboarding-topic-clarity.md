# Onboarding topic clarity and clickable stance selection (v1.47.0)

Local record. Primary: alva-backend
`docs/changelogs/2026-12-04-onboarding-topic-clarity.md`.
App companion: frontend-monorepo record with the same name.

The reported onboarding example explained cryptography risk to BTC but never
named the topic's related investment assets NET/LAES/ARQQ or offered stance
buttons. The topic summary was correctly treated as background, not publication
consent; keep that authorship boundary.

In `references/thesis.md`, Onboarding first Thesis now explains the evidenced
relationship to the actual named assets, distinguishes the background asset
from beneficiaries, and requires three localized presentation actions after
analysis: Bullish, Bearish and My own view. Each directional prompt carries
its exact assets and previously explained case. A selected direction immediately
produces a draft, then the existing Publish/Change actions: typing is optional.
No stance is adopted before selection, no research is started, and publication
still requires the user's confirmation of the full preview. When presentation
is unavailable the Skill must describe choices honestly, not claim buttons.

Backend owns feed-text localization and language reminders; App owns the related
assets label. This is the public Alva Skill source, not Slim or the SDK mirror.
No release/deployment is part of this PR.

Validation: documentation evaluations and mutation smoke, plus scope review of
asset identity, stance consent, optional custom branch and publication preview.


App companion: https://github.com/alva-ai/frontend-monorepo/pull/5902

## 7. Outcome and evidence

`node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`
passed 149 cases / 2060 checks.
`node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`
passed all 216 mutations, including dropped stance buttons, an extra required
question, accidental headline adoption and attaching every topic ticker.
`node --test evals/alva-skill-docs/durable-agent.test.mjs` passed 5 tests.

Six review passes covered scope, architecture, test quality, security and
compatibility, operations, and documentation. This changes guidance and its
regression contract; static checks do not prove a model will call the tool.
The own-view branch names only unambiguous assets; unclear asset identity asks
one question rather than assuming every ticker or the background asset.
No API, dependency, schema, migration or deployment change.

## 8. Remaining work

Verify real model presentation and the complete tapping journey on STG after
the companion changes are available. No paid replay, publication, release or
production write was performed or requested. E2E Required: no.
