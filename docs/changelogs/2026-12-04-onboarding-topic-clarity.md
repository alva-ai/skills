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
from beneficiaries, and requires two opposing views numbered 1 and 2 after
analysis, each naming its investment assets and direction. Exactly two localized
presentation actions follow: Agree with view 1 and Agree with view 2 (认同1/认同2 in
Chinese). Each prompt carries the matching number, exact assets, direction and
previously explained case. The body invites directly typed views without a third
button. The task589 amendment is limited to the first-Thesis onboarding turn;
ordinary Thesis creation is unchanged. A selected view immediately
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
previously passed 149 cases / 2060 checks for task588; task589 is revalidated below.
`node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`
previously passed all 216 mutations for task588, including dropped stance buttons, an extra required
question, accidental headline adoption and attaching every topic ticker.
`node --test evals/alva-skill-docs/durable-agent.test.mjs` passed 5 tests.

Six review passes covered scope, architecture, test quality, security and
compatibility, operations, and documentation. This changes guidance and its
regression contract; static checks do not prove a model will call the tool.
The own-view branch names only unambiguous assets; unclear asset identity asks
one question rather than assuming every ticker or the background asset.
No API, dependency, schema, migration or deployment change.

Task589 adds guards for numbered viewpoints, explicit assets in each view,
the two exact localized labels and number-to-case action mapping. The numbered-view
amendment before the English-label follow-up passed the same commands above: 149/149 cases and 2063/2063 checks,
217/217 mutation regressions, and 5/5 Durable Agent tests. This includes the new
numbered-view mutation and preserved third-button, asset-identity and preview
guards. All six review passes were repeated against the complete final net diff;
no actionable findings remain. Static policy checks do not prove live output.

Copy follow-up (Alan, Dec4 07:12UTC): keep 1/2 and Chinese 认同1/认同2; use
Agree with view 1 / Agree with view 2 in English. Only the canonical labels,
matching existing documentation guard and companion reminder/card prompt change.
Recheck the documentation evaluation; the 217-mutation and Durable Agent suites
above are prior-head evidence and are not repeated locally for this mechanical
label edit. The updated documentation evaluation passed 149/149 cases and
2063/2063 checks. Six review passes confirmed number-to-view mapping, existing
onboarding scope, asset identity and preview confirmation remain unchanged.
Current-head CI is monitored separately.

## 8. Remaining work

Verify real model presentation and the complete tapping journey on STG after
the companion changes are available. No paid replay, publication, release or
production write was performed or requested. E2E Required: no.
