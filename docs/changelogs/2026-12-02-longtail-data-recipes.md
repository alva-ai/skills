# feat(alva): long-tail data recipes and Arrays endpoint discovery (v1.43.0)

## Why

PRD Arrays gateway logs (`observability.api_request_events`, `alva-prd`,
sandbox `Bun/*` docs calls) show that a long-tail docs lookup (catalog →
summary → endpoint) happens in about 7–15% of turns and costs about three
model steps (12–18 s; a Codex step between tool calls is 3.5–5.5 s, while
each CLI call is about 0.2 s). About 70% of those lookups are for news,
index/commodity/FX levels, X search, earnings dates and Treasury yields.
Another 18% are for endpoints that already have a recipe: agents re-read
`stocks-kline` because the skill told them to for any parameter outside
recipe 1, and re-read recipe endpoints whenever another part of the request
needed discovery.

Measured `alva run` overhead in a STG sandbox is about 0.37 s (p50), so the
saving comes from fewer model steps, not from a faster fetch command.

Arrays has served model-based endpoint selection for Alva since 2026-10-08
(`POST /api/v1/alva/endpoint-docs`, arrays-core #1458, enabled on PRD, open to
the free and pro tiers, no Alva credits), but the skill never used it. Given a
one-sentence need, it has a model (deepseek-v4.1-flash) pick the endpoints
from the whole catalog and returns their documents plus the parent skill
rules. A live check on 2026-12-02 picked the right endpoints for 12 of 12
questions in 1.3–2.4 s (one X question 6 s), and returned `NO_MATCH` and
`NEEDS_CLARIFICATION` where expected.

## What changes

- `references/data-skills.md`
  - Endpoint discovery: data outside the recipes is found with one
    `alva run` POST to `endpoint-docs` instead of `list` → `summary` →
    `endpoint`. `MATCH` documents are the endpoint contract (no further
    catalog reads); `NEEDS_CLARIFICATION` restates the query or asks the
    user; `NO_MATCH`/`UNSUPPORTED` are confirmed with `list` before saying
    Arrays lacks the data; 401 reruns `alva arrays token ensure`; any other
    error falls back to the catalog, which stays documented. The query names
    the data needed, not the user's whole message.
  - The fixed `stocks-kline` endpoint read for prices outside recipe 1 is
    gone: recipe 1 now states the whole contract, and anything else goes
    through discovery.
  - Discovery Pipeline: a recipe that covers part of a request is used for
    that part; only the rest is discovered, and other discovery does not make
    a recipe's contract stale. Independent recipe paths go in one run with
    `queries`.
  - Shared recipe script: `{"queries":[...]}` (1–8 paths fetched
    concurrently, per-entry `data` or `error`), `next_days` (1–60, forward
    windows), `time_keys` (endpoints whose bounds are not
    `start_time`/`end_time`); returns the requested `path` for paging.
  - Recipe 1 states the full `stocks-kline` contract (intervals, `limit`,
    ETH, `include_partial=true`, one symbol per call, non-US kline), so
    other parameters no longer need the endpoint doc.
  - New recipes, all contracts checked and every example executed against
    PRD Arrays on 2026-12-02:
    - 11 Company and market news (`market-news`, `tv-news`)
    - 12 Index, commodity and FX levels
    - 13 Earnings dates (check `date` before calling a report upcoming)
    - 14 X post search (`x/live-search`, `since`/`until`, cursor paging;
      `top` pages can carry promoted posts)
    - 15 US Treasury yield curve
- `references/search.md`: Twitter/X points to recipes 10 and 14 and picks
  other X routes through endpoint discovery or the catalog; news about a
  company, ticker or market topic starts with recipe 11.
- `references/request-routing.md`: capability verification asks endpoint
  discovery first and confirms a `NO_MATCH` in the catalog.

## Evals

- New case `target.endpoint-discovery` and five mutations (endpoint, no extra
  catalog reads, NO_MATCH confirmation, private query, error fallback);
  `capability-before-refusal` mutation follows the new wording.
- New case `target.longtail-recipes` and five mutations (partial coverage,
  multi-query, earnings date check, X cursor, news routing).
- `target.common-recipes` needles follow the new script.
- `retained.search-routing` no longer excludes `x/live-search`: the endpoint
  has been published in the social-feeds catalog since arrays-skills
  v1.1.22, and recipe 14 inlines it the way recipe 10 inlines `by-url`.
  `issue710.find-original-document` still excludes `filter:links`; recipe 14
  defers other operators to the endpoint reference.

## Follow-up

- A client-side keyword ranker (toolkit-ts#238) was tried and closed in
  favor of the Arrays endpoint.
- After release, rerun the gateway-log docs-lookup query and compare.
