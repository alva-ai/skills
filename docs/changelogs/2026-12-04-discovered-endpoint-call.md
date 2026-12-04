# feat(alva): one call script for discovered endpoints, without runtime reads (v1.47.0)

## Why

In the v1.46.0 A/B run, three long-tail questions (AAPL dividend, BTC funding
rate, US CPI) got a complete endpoint document from endpoint discovery, then
read `jagent-runtime.md` and `operational-pitfalls.md` and computed timestamps
in a separate Python step before the first data call: two extra steps, about
13 s. `SKILL.md` exempted only common recipes from the runtime and pitfalls
reads, so a call to a discovered endpoint counted as new runtime code. The
scripts those runs then wrote matched the ones written without the reads
(MSFT revenue, ARKK holdings), and `data-skills.md` had no complete script for
calling a discovered endpoint, only a four-line fragment.

## What changes

- `references/data-skills.md`, Calling Arrays: a complete read-only GET script
  (path and params from the endpoint document, times written in `params` with
  `Date.parse` / `Date.now()`, status and response-shape checks), with notes
  for POST endpoints, 401 and other errors. It needs no runtime or pitfalls
  read; saving results, feeds, schedules, charts or further computation still
  read them first.
  The script repeats the key for an array value, drops empty values, joins
  onto a path that already has a query, and returns
  `{ count, pagination, rows }` so a cut list or a first page is not read as
  complete; when more pages exist and the answer needs them, fetching the rest
  is a paginated script.
- The exemption covers that read-only GET only: a POST follows its own
  document (fields in the JSON body; one that creates, changes or bills is not
  a read-only call); paginated or multi-step scripts and other runtime modules
  still read the runtime documents; `ARRAYS_JWT` goes only to
  `data-tools.prd.arrays.org`.
- Errors from the data call have their own rules (401 retry once then report,
  400 fix, 429 one wait-and-retry, 502/503/no response retry once then report;
  403/404/empty/unexpected shape go to Failure And Fallback). The Endpoint
  discovery status rules apply to the discovery call only.
- Endpoint discovery `MATCH`: write the call with that script.
- `SKILL.md` and the `operational-pitfalls.md` table: the runtime-document and
  pitfalls exemptions name the Arrays call script beside the common recipes.

## Evals

- New case `target.discovered-call`; ten mutations (runtime read required
  again, `SKILL.md` exemption dropped, `MATCH` no longer pointing at the
  script, times computed in a separate step, feeds exempted, POST exempted,
  discovery status rules reused for data calls, JWT host limit dropped,
  pagination dropped, first page taken as complete) each fail it. Doc eval
  150/150, mutation smoke 222/222, recipe script tests 16/16.
- `recipe-scripts.test.mjs` runs the new script against the fake runtime (URL,
  query parameters, in-script times, auth header, 400/502/bad-shape errors);
  the script extractor no longer needs a trailing `--args`.
- The script was also run once against PRD Arrays through `alva run` (AAPL
  dividends; a missing `time_type` returned the 400 detail).

## Release

Version v1.47.0, stacked on #727 (v1.46.0). Release owners: GitHub Release
`v1.47.0`, sdk-monorepo `alva-skill-sync -f tag=v1.47.0`, then infra-gitops
`CUBESANDBOX_SKILL_RELEASE` on STG, then PRD.
