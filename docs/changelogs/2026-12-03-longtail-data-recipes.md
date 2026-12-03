# feat(alva): long-tail data recipes and Arrays endpoint discovery (v1.44.0)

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
    user; `NO_MATCH`/`UNSUPPORTED` are confirmed by reading the `summary` of
    each skill whose domain could hold the data before saying Arrays lacks
    it; 401 reruns `alva arrays token ensure` and retries once, and a second
    401 is reported as an authentication failure; 402/403 are reported as
    an access limit rather than routed around through the catalog; 429 waits
    for one retry; 400 fixes the named field; 502/503, no response and malformed
    responses fall back to the catalog (a connection failure is reported if
    the catalog is unreachable too), which stays documented. The script validates the
    response, so an unparseable or empty 200, or a `MATCH` whose
    endpoints lack a non-empty `skill`/`endpoint`/`content`, belong to
    another skill, or miss their parent skill document, is an error, not a `MATCH`.
    `query` and optional `context` are the agent's own wording with only
    retrieval details, never the user's message or quotes from it.
  - The fixed `stocks-kline` endpoint read for prices outside recipe 1 is
    gone: recipe 1 now states the whole contract, and anything else goes
    through discovery.
  - Discovery Pipeline: a recipe that covers part of a request is used for
    that part; only the rest is discovered, and other discovery does not make
    a recipe's contract stale. Independent recipe paths go in one run with
    `queries`.
  - Shared recipe script: `{"queries":[...]}` (1–8 paths fetched
    concurrently; each entry returns its own `data` or `error`, including
    bad parameters and network failures, so one failure does not drop the
    others), `next_days` (1–60, forward
    windows), `time_keys` (endpoints whose bounds are not
    `start_time`/`end_time`); returns the requested `path` for paging.
  - Recipe 1 states the full `stocks-kline` contract (intervals, `limit`,
    ETH, `include_partial=true`, one symbol per call, non-US kline with its
    own interval subset, no `session`, and weekly/monthly bars on the
    exchange's local calendar, so both window ends sit on local period
    boundaries, e.g. June 1 to July 1 local time, as explicit bounds rather
    than `recent_days`), so other parameters no longer
    need the endpoint doc. `limit` is capped at 10,000 and intraday spans at 366
    days, so longer requests are split into windows cut at
    midnight ET. `include_partial=true`
    may add the bar in progress; it is open only while its `time_close` is
    ahead.
  - New recipes, all contracts checked and every example executed against
    PRD Arrays on 2026-12-02:
    - 11 Company and market news (`market-news`, `tv-news`)
    - 12 Index, commodity and FX levels (a no-quote placeholder row with
      empty `symbol`/`date` and `price` 0 is treated as no quote)
    - 13 Earnings dates (check `date` before calling a report upcoming;
      `bmo`/`amc` is the scheduled slot, so whether today's report is out is
      checked against the company's release, else "not yet confirmed"; a
      window that must include today's US date adds `recent_days: 1`, since
      the endpoint filters whole UTC dates, and rows outside the asked dates
      are dropped)
    - 14 US Treasury yield curve (dated or full daily curve; the current
      10-year yield uses recipe 12's `US10Y` → `^TNX` quote)
- `references/search.md`: Twitter/X uses recipe 10 for `by-url` and picks
  other X routes through endpoint discovery or the catalog; news about a
  company, ticker or market topic starts with recipe 11, then the runtime's
  native web search, then the Search SDKs.
- `references/request-routing.md`: capability verification asks endpoint
  discovery first and confirms a `NO_MATCH` or `UNSUPPORTED` by reading the
  summaries of related skills (a skill name need not contain the topic).

## Evals

- New case `target.endpoint-discovery` and five mutations (endpoint, no extra
  catalog reads, NO_MATCH confirmation, private query, error fallback);
  `capability-before-refusal` mutation follows the new wording.
- New case `target.longtail-recipes` and five mutations (partial coverage,
  multi-query, earnings date check, news routing, Treasury routing).
- Mutations from review: second 401 stops, `UNSUPPORTED` dropped, bad 200
  treated as `MATCH`, unchecked parent skill documents or skill prefix,
  batch failing together, non-US `session`, Treasury curve for a live
  quote, macro placeholder read as a price, unbounded kline `limit`.
- New `recipe-scripts.test.mjs` (run in CI) executes both scripts from
  `data-skills.md` against a mock runtime: a MATCH keeps endpoint and skill
  documents, bad 200 responses are rejected, a mixed batch keeps its
  successful entries, a single query still throws, and with a fixed clock
  `recent_days`, `next_days` and `current_price` produce the exact windows;
  malformed or duplicate `time_keys` fail their entry; every recipe 11–14
  example calls a known Arrays endpoint with parameters it accepts,
  including the news windows browsing requires.
- `target.common-recipes` needles follow the new script.
- An X post search recipe was drafted and then dropped: it was new in this
  change, its endpoint has few Alva callers (16 in the last 30 days), and
  endpoint discovery now finds it in one step. `retained.search-routing`
  keeps excluding `x/live-search` and `include:nativeretweets`.

## Release

Version v1.44.0 (v1.43.0 was released from #724 before this merged). No
toolkit change is needed: discovery runs through `alva run`.

1. GitHub Release `v1.44.0`; sdk-monorepo `alva-skill-sync -f tag=v1.44.0`.
2. infra-gitops `CUBESANDBOX_SKILL_RELEASE` STG, then PRD.
3. Tell the Arrays team first: discovery adds an expected few hundred
   model calls a day to `endpoint-docs`.

## Follow-up

- A client-side keyword ranker (toolkit-ts#238) was tried and closed in
  favor of the Arrays endpoint.
- After release, rerun the gateway-log docs-lookup query and compare.
- Review the recipe set monthly from PRD logs: drop recipes whose endpoints
  see little use and add ones that endpoint discovery is asked for most.
  Recipes copy Arrays contracts, so nothing updates them when Arrays changes
  an endpoint; a scheduled run of every recipe example against PRD Arrays
  would catch removed endpoints and renamed parameters.
