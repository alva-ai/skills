# feat(alva): explain a tapped topic first on every surface; one Update option

Local record. Primary: alva-backend
`docs/changelogs/2026-12-08-thesis-start-refinements.md`; B/F/D IDs refer
to it.

## 1. Background and current state

`skills/alva/references/thesis.md`: the full topic steps (explain, Bull case /
Bear case, two buttons) are in "Onboarding first Thesis"; "Thesis start" has
a shorter rule that only asks to explain and ask. The Thesis start section
names the starters "Talk about NVDA" and "Update your PLTR view" and does not
say which language its reminders name.

## 2. Behavior

B1, B2 and B4 of the primary record, as the skill states them: one topic rule
for every surface, the reminders' language, the Update-choice context.

## 3. Decision

D5 of the primary record.

## 4. Change

- `skills/alva/references/thesis.md`, Thesis start: the opening names Update
  one of my theses; a context for an Update not picked yet (find the Thesis
  the message names with `alva thesis list --user`, ask when none or several
  match); the reminders name the App's language. The topic rule moves from
  "Onboarding first Thesis" to a new "Market topic cards" subsection that
  applies on every surface (explain from the card without research, Bull case
  / Bear case, two buttons, draft at once on a case tap, asset rules); the
  onboarding section points to it.
- `evals/alva-skill-docs/cases.json`: the moved includes follow the rule to
  `target.thesis-start`, with the new rules; `mutation-smoke.mjs`: the topic
  mutations expect `target.thesis-start`, plus two for the language and the
  Update choice.

## 5. Verification

See section 7.

## 6. Human decisions

As in the primary record (2026-12-08).

## 7. Outcome

- `node evals/alva-skill-docs/skill-doc-eval.mjs --out <tmp>`: Cases
  152/152.
- `node evals/alva-skill-docs/mutation-smoke.mjs`: 240/240 mutations failed
  as expected (the moved topic mutations and the two new ones included).

## 8. Remaining work

- Release the skill (GitHub release, sdk sync, STG publish, GitOps pin) after
  merge; the backend change works without it.
