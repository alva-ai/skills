# feat(alva): recipe index and a fixed route order for Arrays data (v1.46.0)

## Why

A local A/B run of v1.45.0 (#722) against the previous skill (10 questions,
Codex, one run each) halved the median time to first data (47 s → 26 s), but
three questions still took the long way, and each for a reason in the text:

- MSFT reported revenue (q02): the agent guessed an endpoint file from memory
  (`equity-fundamentals income-statement`), got an error, then read the
  summary and the endpoint doc; first data at 45 s. It never called endpoint
  discovery.
- US CPI (q04): the agent started from `alva data-skills list`, then summary,
  then endpoint; first data at 46 s.
- TSLA news (q09): the agent read the whole 643-line file, looked for news in
  recipes 7–9, grepped for "news" and only then read recipe 11; first data at
  62 s (51 s before #722).

The Discovery Pipeline said "use the recipes when they cover the request …
otherwise fetch the current endpoint contract", which left endpoint discovery
and the catalog as equal choices; the recipes had no index, and their titles
are spread over 500 lines.

## What changes

- `references/data-skills.md`, Discovery Pipeline: take the first route that
  covers the need, in order: (1) the recipe the new index names; (2) endpoint
  discovery, without guessing a skill id or file from memory and without
  starting from `alva data-skills list`; (3) the catalog only where a
  discovery result sends you there. The partial-coverage and `queries` rules
  are unchanged.
- Recipe index: one row per kind of need, linking recipes 1–14; needs not
  listed (reported revenue, CPI, dividends, insider trades) start at endpoint
  discovery.
- Failure And Fallback step 2: a guessed skill id is recovered through
  endpoint discovery, or `list` when discovery cannot answer.
- `references/search.md`, Twitter/X: endpoint discovery first; the
  `summary` → endpoint doc path only as its fallback.

## Evals

- New case `target.route-order`; four mutations (catalog-first wording,
  a dropped index row, X catalog as an equal choice, guessed id back to
  `list`) each fail it.
- Doc eval 149/149 (2045/2045 checks); mutation smoke 208/208; recipe script
  tests 11/11.

## Release

Version v1.46.0. Release owners: GitHub Release `v1.46.0`, sdk-monorepo
`alva-skill-sync -f tag=v1.46.0`, then infra-gitops `CUBESANDBOX_SKILL_RELEASE`
on STG, then PRD. v1.44.0 (#725) and v1.45.0 (#722) are not released yet;
they can ship together with this one.
