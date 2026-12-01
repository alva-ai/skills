# feat(thesis): emit reference-only Thesis preview blocks

Local record. Primary record (design, behaviors, decisions, plan): alva-gateway
`docs/changelogs/2026-11-30-thesis-card-from-version.md`. Issue:
alva-ai/alva-backend#4052.

## 1. Background and Current State

- `skills/alva/references/thesis.md`, "Created Thesis preview" (#636), tells
  the Agent to copy `thesis get` fields into a v1 block:
  - the author;
  - the body, byte for byte after one XML decode;
  - each asset's id, symbol and logo, in GET order.

  The Agent must also reject incomplete data and fall back to a plain Thesis
  link. `SKILL.md` routes publication to it ("return the GET-backed
  `<thesis-preview>`"). `evals/alva-skill-docs` assert the block.
- The section also checks each asset's stance against the confirmed
  directions after publishing. That check verifies the publication and is
  separate from the card.
- sandbox-agent-ts `CHANNEL.md` relays blocks from task results unchanged.

## 2. Problem Model and End-to-End Behavior

Step 3 of primary D6. The PR merges only when two conditions hold:
- App versions with the v2 parse carry at least 95% of App requests over 7
  days;
- the web serves step 2.

Skills main is read by external Agents as soon as it merges.

- **B1.** After a create or an Update, the Agent emits
  `<thesis-preview schema-version="2" thesis-id="<number>"
  version-id="<currentVersion.number>"></thesis-preview>` on its own lines,
  after the result sentence, as now. The close tag is required.
- **B2.** The Agent copies no author, body or asset data into the block.
- **B3.** The post-publish stance check stays.
- **B4.** A plain Thesis link is used only when the numbers are unknown.

## 3. Research, Findings, and Architecture Decision

- **D1.** Replace the copy rules with the two-number block (primary D5),
  update `SKILL.md`'s route wording and the evals, keep the stance check, and
  bump the version per the release process.
- **D2.** sandbox-agent-ts relays blocks verbatim; no change.

## 4-6.

See the primary record, sections 4-6 (skills: checklist item 8).

**Implementation (item 8), v1.39.0.**
- `references/thesis.md`, "Created Thesis preview":
  - the block is `<thesis-preview schema-version="2" thesis-id
    version-id></thesis-preview>`, from `number` and
    `currentVersion.number`;
  - the copy and validation rules for author, body and assets are gone;
  - the post-publish stance check and the open_url offer stay;
  - the plain link applies only when the version number is unknown.
- The publication paragraph and the `SKILL.md` route name the block "naming
  the published Update" instead of "GET-backed".
- `SKILL.md` goes to v1.39.0 (a new output contract), with its literal eval
  assertion.
- `evals/alva-skill-docs/cases.json`:
  - `target.thesis-create-preview-card` asserts the v2 block, the closing
    tag, the no-copy rule and the stance check, and excludes
    `schema-version="1"`;
  - `target.slim-integration-route-boundaries` asserts the new route
    wording;
  - the existing `thesis-preview-opaque-ids` mutation still applies.
- Reports regenerated:
  - `baseline-report.md` (origin/main): 142/145 cases;
  - `final-report.md`: 145/145 cases, 1915/1915 checks.

**Checks (2026-11-30).**
- `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`:
  145/145 cases, 1915/1915 checks.
- `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`: all
  164 mutations failed as expected.

**Merge gate.** Merge only when primary D6 holds. Skills main is read by
external Agents as soon as it merges.

## 7. Outcome and Evidence

- **Behavior.** After a create or an Update the Agent emits the two-number
  block and copies no author, body or assets (B1, B2). The post-publish
  stance check stays (B3). The plain link applies only when the version
  number is unknown (B4).
- **Evals.**
  - `skill-doc-eval`: 145/145 cases, 1915/1915 checks.
  - `mutation-smoke`: 164/164.
  - The baseline report (origin/main) fails three of the new assertions,
    which shows they detect the change.
- Full reconciliation: primary record, section 7.

## 8. Remaining Work

- Merge only when primary D6 holds:
  - App versions with the v2 parse carry at least 95% of App requests over
    7 days;
  - the web serves the v2 parse.

  Then release v1.39.0 per the skills release process, and check on STG
  that a Create with Alva publish shows the skeleton, then the filled card.
