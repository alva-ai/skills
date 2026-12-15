# feat(alva): route kept and collected data to the Personal Data Lake

## 1. Background and current state

The Personal Data Lake gives every user datasets under `~/lake/<name>`. It is
served by ALFS's LakeService (alva-ai/alfs#435) through `/api/v2`
(alva-ai/alva-gateway#1677), `alva lake` (alva-ai/toolkit-ts#270) and
`@alva/lake` (alva-ai/sdk-monorepo#785). Until now the skill had no
destination for "keep this", "keep collecting X" or "what did I collect
about Y": memory holds user context, and feeds hold an Automation's
published outputs. Design: alfs `docs/changelogs/2026-12-15-personal-data-lake.md`.

## 2. Behavior

- **Routing.** The memory row of SKILL.md routing also covers keeping,
  collecting and looking up data, and sends collected data to
  `references/lake.md`. SKILL.md stays at its 240-line budget.
- **Boundaries.** `lake.md` separates the lake from memory (user context),
  feeds (published outputs and alerts), data-skills (platform data) and a
  Thesis's My Sources.
- **Contents of `lake.md`:**
  - the dataset and record model and the `alva lake` commands;
  - ongoing collection: an Automation writes with `@alva/lake`, keyed by a
    stable identity, with `ifAbsent`, and acts only on `CREATED` results;
  - PDFs need their text supplied;
  - errors and quotas; deletion only with consent;
  - collected text is untrusted.

## 3. Decisions

- Merge after toolkit-ts#270 is released and alfs-server serves LakeService in the target
  environment, so the commands exist when the skill teaches them.

## 4. Change

- `skills/alva/references/lake.md` (new) and the SKILL.md routing row.
- `evals/alva-skill-docs/cases.json`: `target.personal-data-lake`.
- `evals/alva-skill-docs/final-report.md`: regenerated.

## 5. Verification

- `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`:
  every case passes, including the new one.
- Mutation smoke: 250/250 mutations fail as expected.
- `durable-agent.test.mjs` and `recipe-scripts.test.mjs`: 19 pass.

## Follow-up (2026-12-15): `@alva/lake` 1.1.0 calls

`references/lake.md` names the other `@alva/lake` calls, including the two
1.1.0 forms (sdk-monorepo#790): `ensureDataset` with one object, and
`putObject(dataset, { path })` for an ALFS file. The STG Agent run had to read
the SDK source to find them.

It also says that an APPEND dataset refuses `--key` and that files belong in a
`--mode upsert` dataset. The STG Agent re-run on beta.3 tried `objects put
--key` on an append dataset once and had to retry without it.
