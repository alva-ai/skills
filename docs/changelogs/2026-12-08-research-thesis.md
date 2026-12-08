# feat(alva): research Theses in the Thesis reference

Local record. Primary: alva-backend
`docs/changelogs/2026-12-08-research-thesis.md` (B5, B6, B9, D9; checklist
step 10); B/F/D IDs refer to it.

## 1. Background and current state

`skills/alva/references/thesis.md` assumes every Thesis states a direction:
the first line names it, a user with no view is asked which side they lean,
`returnPreview.tracking` `OFF` is permanent, and the turn-off preview says the
return can never be turned on again.

## 2. Behavior

- B9: a user who wants to follow a subject without a view is offered a
  research Thesis and not pushed to pick a side (Thesis discussion, market
  topic cards, Thesis tracking, the `SKILL.md` discussion route).
- B9: `returnPreview.research` says the draft makes or keeps a research
  Thesis. Its preview names the tickers with no direction label, adds
  "Return: not tracked (research Thesis)", and an `UNKNOWN` stance does not
  stop publication.
- B5: an Update to a research Thesis carries the Notes line that it records
  no direction and that its return can be turned on.
- B6: when the author states a view or asks for a return, the agent offers
  an Update with `--track-return true` ("Return: starts with this Update");
  the return cannot be turned off again. A new draft with a view simply
  previews as an ordinary Thesis.
- The turn-off preview drops "can't be turned on later" and says the Thesis
  records no direction; turning the return on or off is part of the
  confirmed payload; a turned-on Thesis's return starts with that Update; a
  research Thesis's Signals carry no stance.

## 3. Decision

One `#### Research Theses` section under Directions and the Thesis return
holds the class, the preview lines and the upgrade; other sections link to
it. No CLI surface changes beyond the toolkit's agent help
(alva-ai/toolkit-ts#248).

## 7. Outcome and evidence

- 2026-12-08: `node evals/alva-skill-docs/skill-doc-eval.mjs`: 153/153 (new
  case `target.thesis-research`; two cases re-synced to the new wording).
  `node evals/alva-skill-docs/mutation-smoke.mjs`: 240/240.
  alva-skill-standard `scripts/audit.sh`: no broken links or orphans.
- Independent cold-read audit (subagent, alva-skill-standard step 5):
  applied the Thesis start and onboarding preview exception, the third way a
  research Thesis is made (turning the return off), the turn-on flow for a
  new draft, the broader Update Notes line, turning the return on as part
  of the confirmed payload, the routing example (news, not a price alert),
  the no-view question, the return start, research Signals in tracking, the
  label wording, the `tracking` bullet and the "Not have a return" line.
  Kept "publish with the return on" in onboarding (a mutation pins that
  onboarding never offers the turn-off). Left `agent-routine.md` as is.

- PR review (alva-bot01, gemini): the `UNKNOWN` exception now holds only
  when `research` is true and the return stays off, and never for a failed
  or rate-limited call; the create payload accepts `UNKNOWN` there and the
  template shows `--track-return <true|false>`; turning the return on (a new
  draft without a direction via `create --track-return true`, or an
  Update) previews directions and Positions like any Thesis; onboarding
  publishes a research draft without `--track-return`. A second cold-read
  audit's four findings were applied. `skill-doc-eval` all pass,
  `mutation-smoke` 240/240, `audit.sh` clean.

- Second PR review round (alva-bot01): an `UNKNOWN` stance is allowed
  whenever `research` is true, including turning the return on without a
  direction (its return line says it starts once the Thesis has a long or
  short); a write that leaves the return off (`research` true, or
  `--track-return false`) is verified as `UNKNOWN` on readback, not as the
  classifier's stances. Evals: all pass, mutation-smoke 240/240, audit
  clean.

## 8. Remaining work

- Release with the toolkit after the gateway deploys `research`. Where
  Backend's research switch is still off, the turn-off Notes line ("records
  no direction") is not yet true: release the skill to an environment once
  its research switch is on.
