# docs(alva): check an Arrays endpoint's Backtest line before a backtest uses it

Related: alva-ai/arrays-skills#31 (in the live docs since v1.1.27), alva-ai/arrays-core#311.

## Problem

Every checked Arrays endpoint document now starts with a **Backtest** line: whether the
endpoint can be used in a backtest, which time parameters to pass and from which date. An agent
using a common recipe never saw it, because recipes skip the endpoint document. The Altra
guide also told agents not to use a crawl time for `availableAt`, which could be read as ruling
out `observed_at`, the first time Arrays had the row.

## Change

- `data-skills.md`: new section "Data For A Backtest". A backtest reads the endpoint document
  first, recipes included, and follows its Backtest line. Names the recipes that need care.
- `altra-trading.md`: `availableAt` is `observed_at` for Arrays data, with four exceptions
  (content usable later, versioned or untimed rows, overwritten values, estimated times); the option contract list
  is current state only; results name the limited endpoints they used.
- `altra-v1-legacy.md`: raw data from Arrays follows the same section. The open-interest
  example is corrected: seconds, `observed_at`, oldest first, an explicit row limit, and no
  `sum_open_interest`, which the endpoint does not return (checked in production).
- `request-routing.md`: the backtest gate links to the new section.

The endpoint list stays in the Arrays documents, so a status change needs no skill change.

## Verification

Doc evals (new case `target.backtest-data`), mutation smoke and the three example test files
pass. `alva data-skills endpoint` returned the Backtest line from production for `stocks-kline`,
`earnings-calendar` and `company-detail`. No agent run was made.
