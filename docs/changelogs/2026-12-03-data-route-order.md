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
- Recipe index: one row per kind of need (recipe 3 also names the actual
  release date of a reported fiscal period), linking recipes 1–14, each with the
  market, venue, price basis and window its recipe covers (Binance USDT
  crypto, US-listed valuation metrics, commodity futures, US earnings dates
  from 2025). The answer states that basis (a plain gold price is the futures
  price); reported revenue, CPI, dividends, insider trades, a non-US P/E, or a
  basis the user explicitly asks for that the recipe's contract does not
  provide (Coinbase BTC/USD, spot gold) start at endpoint discovery.
- The catalog limit applies to choosing a route; after a failed call,
  Failure And Fallback still reads the same skill's `summary` directly.
- Failure And Fallback step 2: a guessed skill id is recovered through
  endpoint discovery; `list` only where discovery's status rules send you to
  the catalog, so 402/403 and repeated 401/429 keep their own handling.
- `references/search.md`, Twitter/X: a known post URL goes straight to
  recipe 10; other X requests that need an Arrays endpoint use endpoint
  discovery first, with the
  `summary` → endpoint doc path only as its fallback.

- Recipe 1, non-US kline: read each bar's `quote_currency`; `*.L` (GBp),
  `*.TA` (ILA) and `*.JO` (ZAc) are minor units, divide by 100 (the Arrays
  endpoint doc's first warning; without it 72.5 GBp is quoted as £72.50).
- Recipe 13: the AVGO example adds `"recent_days":1`, matching the rule below
  it, so a report after today's US close is not filtered out on a US evening.

## Evals

- New case `target.route-order`; six mutations (catalog-first wording, a
  dropped index row, the basis rule removed, X catalog as an equal choice, an
  X post URL sent through discovery, guessed id back to `list`) each fail it.
- Doc eval 149/149 (2054/2054 checks); mutation smoke 212/212; recipe script
  tests 11/11.

## Release

Version v1.46.0. Release owners: GitHub Release `v1.46.0`, sdk-monorepo
`alva-skill-sync -f tag=v1.46.0`, then infra-gitops `CUBESANDBOX_SKILL_RELEASE`
on STG, then PRD. v1.44.0 (#725) and v1.45.0 (#722) are not released yet;
they can ship together with this one.
