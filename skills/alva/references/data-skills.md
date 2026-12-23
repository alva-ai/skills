# Data Skills

Use this file for structured Arrays financial data: market history,
fundamentals, estimates, ownership, macro, on-chain, prediction markets, news,
and Twitter/X data from Arrays.

## Discovery Pipeline

Take the first route that covers the need:

1. **Recipe.** Find the need in the index below and call that recipe; no
   catalog, endpoint or runtime-document read is needed for those
   self-contained read-only calls. Exception: [data for a
   backtest](#data-for-a-backtest).
2. **Endpoint discovery.** For any other Arrays data, call [endpoint
   discovery](#endpoint-discovery) first. Do not guess a skill id or endpoint
   file from memory, and do not start from `alva data-skills list`.
3. **Catalog.** When choosing a route, read `list`, `summary` or `endpoint`
   only where an endpoint discovery result below sends you there. After a call
   fails, follow [Failure And Fallback](#failure-and-fallback).

When a recipe covers only part of a request, call it for that part and
discover only the endpoints the rest needs; another part needing discovery
does not make a recipe's endpoint contract stale. Fetch independent recipe
paths together in one run with `queries`. Reuse endpoint details already read.

| Need | Recipe |
| --- | --- |
| Stock or ETF price: latest, intraday or history (US and non-US) | [1](#1-us-equity-price--history) |
| Company name, sector, exchange, profile | [2](#2-company-identity--profile) |
| SEC earnings-release document and actual release date for a reported fiscal period | [3](#3-sec-earnings-release) |
| Earnings call transcript | [4](#4-earnings-call-transcript) |
| Web search or reading a source URL from a script | [5](#5-web-search), [6](#6-read-a-source-url) |
| Crypto spot price or history on Binance, in USDT | [7](#7-crypto-spot-price--history) |
| US-listed stock market cap, P/E and other valuation or technical metrics (ETFs: technical only) | [8](#8-stock-market-and-valuation-metrics) |
| Consensus estimates, guidance, forward P/E | [9](#9-consensus-estimates-and-forward-pe) |
| An X post by its URL | [10](#10-x-post-by-url) |
| Company, industry or market news | [11](#11-company-and-market-news) |
| Index, commodity-futures and FX levels (VIX, gold and oil futures, EUR/USD, live US10Y) | [12](#12-index-commodity-and-fx-levels) |
| US earnings report dates, 2025 to about 30 days ahead | [13](#13-earnings-dates) |
| Daily US Treasury yield curve | [14](#14-us-treasury-yield-curve) |

A row covers only the market, venue, price basis and window it names; state
that basis in the answer (a plain gold price from recipe 12 is the futures
price). Anything else starts at endpoint discovery: reported revenue, CPI,
dividends, insider trades, a non-US P/E, or a basis the user explicitly asks
for that the recipe's contract does not provide, such as Coinbase BTC/USD or
spot gold.

### Endpoint discovery

For data the recipes do not cover, including US equity prices outside recipe
1's parameters, ask Arrays which endpoints answer the need. One read-only
command returns the selected endpoints' current documents and their skills'
shared rules; it uses no Alva credits:

```bash
alva data-skills discover "NVDA insider sales over the last 90 days"
```

The query states the data needed in one sentence: what, for which instrument
or entity, over which window. Several needs may share one query. Optional
`--context "<text>"` adds detail the query leaves out; omit it when the query
is enough.
Write both in your own words with only those retrieval details. Do not paste
the user's whole message, quote it, or include other private conversation
content.

- `MATCH: <skill>/<file>, ...`: each `## Endpoint` section is the current
  endpoint contract and each `## Shared rules of <skill>` section the rules of
  that skill. Write the call from them with the
  [Calling Arrays](#calling-arrays) script; do not also read `list`, `summary`
  or that endpoint's doc. When a needed sibling endpoint was not returned, read
  that skill's `summary`.
- `NEEDS_CLARIFICATION`: if the user's request itself is ambiguous, ask the
  user. Otherwise restate the query once with the instrument, measure and
  window; if that also returns `NEEDS_CLARIFICATION`, use the catalog below.
- `NO_MATCH` or `UNSUPPORTED`: confirm with `alva data-skills list` before
  saying Arrays lacks the data: read the `summary` of each skill whose domain
  could hold it (VIX is in macro, not under its own name), then follow
  [Failure And Fallback](#failure-and-fallback).
- The command renews the Arrays token and retries once on its own; an error
  with `Arrays HTTP 401` or `ARRAYS_JWT unavailable` is a credential failure to
  report, not missing data: do not refresh again or use the catalog.
- An Alva platform error (`error.status: 401` or `403` in the output) is an
  access failure: report it and stop, with no manual refresh or catalog
  lookup. Report any other platform error with the detail it gives.
- `Arrays HTTP 402` or `403`: an access limit on this caller, not missing data;
  report it as in [Failure And Fallback](#failure-and-fallback) step 3 instead
  of routing around it through the catalog.
- `Arrays HTTP 429`: rate limited; wait before one retry, then report it.
- `Arrays HTTP 400`: a bad request, not a reason to use the catalog: check
  both the query and `--context` (each is capped at 16,384 bytes), shorten or
  drop the one at fault, and do not resend them unchanged.
- `Arrays HTTP 502` or `503`, `Arrays request failed without a response`,
  `Unexpected endpoint-docs response`, or documents that do not fit the need:
  use the catalog below. If the catalog cannot be reached either, report a
  connection failure, not missing data.

Catalog fallback. Reuse applicable listings and summaries; refresh after an
environment change or a contract mismatch:

```bash
alva data-skills list
alva data-skills summary <skill>
alva data-skills endpoint <skill> <file>
```

Rules:

- Skill ids are namespaced `arrays-data-api-*` and are not predictable from
  concept words.
- For catalog-discovered endpoints, `<file>` comes from the `File` column in
  `summary`, not from the path or your memory.
- Outside the recipes, have the endpoint's current document (from discovery or
  `endpoint`) before writing code that calls it.
- If the call fails with an unexpected shape, re-fetch endpoint detail before
  guessing.

## Calling Arrays

Use `Authorization: Bearer <ARRAYS_JWT>`. Do not use `X-API-Key`.

One read-only GET to an endpoint found through endpoint discovery or the
catalog uses this script. Set `path` and `params` from the endpoint document,
change only the final `return`, and run it; it needs no
[jagent-runtime.md](jagent-runtime.md) or
[operational-pitfalls.md](operational-pitfalls.md) read:

```bash
alva run --code '(async () => {
  const http = require("net/http");
  const path = "/api/v1/stocks/dividends"; // from the endpoint document
  const params = {
    symbol: "AAPL",
    time_type: "PAYMENT_DATE",
    start_time: Math.floor(Date.parse("2026-06-01T00:00:00Z") / 1000),
    end_time: Math.floor(Date.now() / 1000) + 180 * 86400
  };
  if (typeof path !== "string" || !path.startsWith("/api/v1/")) throw new Error("path must start with /api/v1/");
  const jwt = require("secret-manager").loadPlaintext("ARRAYS_JWT");
  if (!jwt) throw new Error("ARRAYS_JWT unavailable");
  const qs = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null)
    .flatMap((k) => [].concat(params[k]).map((v) => encodeURIComponent(k) + "=" + encodeURIComponent(String(v))))
    .join("&");
  const sep = path.includes("?") ? "&" : "?";
  const r = await http.fetch("https://data-tools.prd.arrays.org" + path + (qs ? sep + qs : ""), {
    headers: { Authorization: "Bearer " + jwt }
  });
  let body;
  try { body = r.json(); } catch (e) { body = undefined; }
  if (!r.ok) {
    const detail = body && (body.error || body.message);
    throw new Error("Arrays HTTP " + r.status + (detail ? " " + JSON.stringify(detail).slice(0, 300) : ""));
  }
  if (!body || !Array.isArray(body.data)) throw new Error("Unexpected Arrays response");
  // Keep the count and the endpoint pagination so a cut list or a first page is never read as complete.
  return { count: body.data.length, pagination: body.pagination, rows: body.data.slice(0, 20) }; // only the rows and fields the answer needs
})();'
```

- Write time parameters inside `params`, as above, with `Date.parse` or
  `Date.now()`; do not compute them in a separate step. Apply the timezone rule
  the endpoint document names, if any.
- An array value repeats its key (`content_type=original&content_type=reply`);
  when the document asks for one comma-separated value, pass a string.
- The exemption covers this read-only GET only. A POST endpoint follows its
  own document: its fields go in the JSON body, not the query, and one that
  creates, changes or bills something is not a read-only call.
- Errors from this data call: on 401 rerun `alva arrays token ensure` and
  retry once, and report a second 401 as an authentication failure; on 400 fix the field it names; on 429 wait before one retry;
  on 502, 503 or no response retry once, then report the outage. 403, 404,
  an empty result or an unexpected shape go to
  [Failure And Fallback](#failure-and-fallback). The Endpoint discovery status
  rules apply to the discovery call only.
- `count` covers this response only. When `pagination` shows another page and
  the answer needs the whole window, fetching the rest is a paginated script
  (next bullet); otherwise say the list is the first page.
- Saving results, feeds, schedules, charts, or computation beyond picking
  rows and fields from the response use the runtime documents and the matching
  pitfalls section first, as do paginated or multi-step scripts and other
  runtime modules. The script sends `ARRAYS_JWT` only to
  `data-tools.prd.arrays.org`; never reuse it for another host.

## Data For A Backtest

A backtest or event study may use only what was known at each past decision
time. Before calling an Arrays endpoint for one, recipes included, read the
endpoint's current document and follow its **Backtest** line:
`alva data-skills endpoint <skill> <file>`.

- Use the document and the line of the exact path you call. A recipe's Contract
  line names its main endpoint only: non-US bars in recipe 1 have their own
  document, `stocks-non-us-kline`. A document covering two paths can have two
  lines with different answers.
- The line says whether the endpoint can be used (`yes`, `with limits`,
  `partial` or `no`), which time parameters to pass, the first usable cutoff
  and the limits. The skill's shared rules define the four values.
- Pass the time parameters the line names, usually `time_type=OBSERVED_AT` with
  `end_time` at the decision time, together with the parameters the endpoint
  requires; some need `start_time` as well. The default `time_type` is often
  the bar or event date and does not limit rows to what was known.
  `recent_days` counts from now, so set explicit times.
- One fetch for the whole range shows each row as known at the end of the range.
  Where the document says earlier versions are kept, fetch at each decision time
  instead, unless every revision is its own row. Where old values are
  overwritten, no cutoff brings them back: state that limit with the result.
- With `no`, or no Backtest line, do not use the endpoint as past data. With
  `with limits` or `partial`, use only the fields, symbols and dates the line
  allows.
- Do not start before the first usable cutoff. It is usually measured on one
  symbol, so check the first available data for yours. When the line gives no
  start, check that the data covers your range.
- Fix a 400 that names a malformed or missing parameter and retry a timeout as in
  [Calling Arrays](#calling-arrays), but never move the cutoff later to make a
  call succeed: a 400 can mean the data was not available yet. A cutoff that
  still fails is unavailable, not "no data". Never fill the gap with current
  data.

Recipes that need the most care:

- Company profile (2), X post by URL (10) and the real-time quotes (12) return
  only the current state: not for a backtest.
- Stock metrics (8): only indicators that splits do not change, such as
  `RSI_14`. P/E, market cap and moving averages can show recalculated values at
  past dates.
- Earnings dates (13): for the calendar as it stood at a past time, pass `as_of`
  with `time_type=EVENT_DATE`, from 2026-04-01. Leave out reports dated before
  2026-04-01: they can come back with later corrections.

## Common recipes

Contracts checked 2026-10-21; recipes 7–10 on 2026-10-29; recipe 1's
parameters and recipes 11–14 on 2026-12-02. Use these for read-only retrieval;
return the result from the async function. New transformations, feeds and
persistent scripts still use the runtime and relevant pitfalls documentation,
but may rely on a recipe's stated contract without re-reading the endpoint,
except for [data for a backtest](#data-for-a-backtest). On
a contract error or unexpected response, refresh the named endpoint or SDK doc
before adapting; an empty result is not proof of absence. Preserve the fallback
rules below.

### 1. US equity price / history

HTTP recipes 1–4 and 7–14 share this call, with the Arrays host fixed in the script.
For an explicitly configured alternative, verify its current endpoint contract
before adapting the host.
`ARRAYS_JWT` comes from Secret Manager, never from printed credentials.
Send it only to the trusted Arrays API host, never a source-page URL.
Change the `--args` path for the examples below.

```sh
alva run --code '(async () => {
  const http = require("net/http");
  const args = require("env").args;
  const toPath = (q) => {
    let path = q.path;
    if (typeof path !== "string" || !path.startsWith("/api/v1/")) {
      throw new Error("Expected an Arrays /api/v1/ path");
    }
    const past = q.current_price ? 7 : q.recent_days;
    const ahead = q.next_days;
    if (past !== undefined && !(past > 0 && past <= 400)) throw new Error("recent_days must be 1-400");
    if (ahead !== undefined && !(ahead > 0 && ahead <= 60)) throw new Error("next_days must be 1-60");
    if (past !== undefined || ahead !== undefined) {
      const keys = q.time_keys === undefined ? ["start_time", "end_time"] : q.time_keys;
      if (!Array.isArray(keys) || keys.length !== 2 || keys[0] === keys[1] ||
          !keys.every((k) => typeof k === "string" && k)) {
        throw new Error("time_keys must be two parameter names");
      }
      const [from, to] = keys;
      const now = Math.floor(Date.now() / 1000);
      path += (path.includes("?") ? "&" : "?") + from + "=" + (now - (past || 0) * 86400) +
        "&" + to + "=" + (now + (ahead || 0) * 86400);
    }
    return path;
  };
  const many = Array.isArray(args.queries);
  const queries = many ? args.queries : [args];
  if (queries.length < 1 || queries.length > 8) throw new Error("Send 1-8 queries");
  const jwt = require("secret-manager").loadPlaintext("ARRAYS_JWT");
  if (!jwt) throw new Error("ARRAYS_JWT unavailable");
  const results = await Promise.all(queries.map(async (q) => {
    let path = q && q.path;
    try {
      path = toPath(q);
      const r = await http.fetch("https://data-tools.prd.arrays.org" + path, {
        headers: { Authorization: "Bearer " + jwt }
      });
      let body;
      try { body = r.json(); } catch (e) { body = undefined; }
      if (!r.ok) {
        const detail = body && (body.error || body.message);
        return { path, error: "Arrays HTTP " + r.status + (detail ? " " + JSON.stringify(detail).slice(0, 300) : "") };
      }
      if (!body || !Array.isArray(body.data)) return { path, error: "Unexpected Arrays response" };
      return { path, ...body };
    } catch (e) {
      return { path, error: String((e && e.message) || e) };
    }
  }));
  if (!many && results[0].error) throw new Error(results[0].error);
  return many ? results : results[0];
})();' --args '{"path":"/api/v1/stocks/kline?symbol=AAPL&start_time=1724644800&end_time=1724731200&interval=1min&session=RTH&limit=1"}'
```

Arguments: `path` is an Arrays `/api/v1/` path with its query string.
`"recent_days": N` (1–400) and `"next_days": N` (1–60) append a window from N
days before to N days after runtime as `start_time`/`end_time`, or as the two
names in `time_keys`; omit them when the path already sets times. The result's
`path` is the exact request sent, computed window included; reuse it for a next
page. For several independent requests, pass `{"queries":[{...},{...}]}` (1–8
objects with these fields): the result is one entry per query, in order, each
with its `path` and either `data` or `error`, and one failure does not fail the
others. An `error` carries the Arrays HTTP status and message; fix the
parameter it names instead of retrying unchanged.

Contract: `arrays-data-api-spot-market-price-and-volume stocks-kline`.
Required: `symbol` (one per call), `start_time`, `end_time` (Unix seconds,
positive and increasing), `interval` (`1min` `2min` `3min` `5min` `10min`
`15min` `30min` `45min` `1h` `2h` `4h` `1d` `1w` `1m` `3m` `6m`). Optional:
`limit` (at most 10,000; set it to the bar count the window needs, e.g. 300
for a year of `1d`; an intraday window spans at most 366 days, so split a
longer or denser request into consecutive windows cut at midnight ET, where
no bar straddles the seam, and check each window's first and last bar),
intraday `session` (`RTH` or default `ETH`; `ETH` with `1d` or
longer is an error) and `include_partial=true`, which may add the bar in
progress as `data[0]` for "today so far" (never for `1min`). That bar is still
open only while its `time_close` is ahead: a weekly bar stays open after
today's close. A daily bar built after the close is the full session but may
differ slightly from the official bar stored later. It keeps changing, so
leave the flag off for backtests and indicators. `data` is newest first; `price_close`, `time_open`,
`time_close` and `volume_traded` belong to each returned bar. Non-US tickers
with a dotted suffix (`0700.HK`) use `/api/v1/stocks/non-us/kline` with
`symbol`, `start_time`, `end_time`, `interval` and `limit`, but only the
intervals `1min` `5min` `15min` `30min` `1h` `4h` `1d` `1w` `1m` and no
`session`; its bars are split-adjusted in the local quote currency. Read each
bar's `quote_currency`: `*.L` (`GBp`), `*.TA` (`ILA`) and `*.JO` (`ZAc`) are
minor units, so divide by 100 for GBP, ILS or ZAR before quoting or converting
the price. Its
weekly and monthly bars follow the exchange's local calendar (the June 2026
`0700.HK` bar opens at `2026-05-31T16:00:00Z`), and a window that cuts a bar
drops it. Put both ends on local period boundaries: from local midnight at the
start of the first wanted week (Monday) or month (the 1st) to local midnight
at the start of the period after the last one. For June 2026 on `0700.HK`,
that is `2026-05-31T16:00:00Z` to `2026-06-30T16:00:00Z` (June 1 to July 1,
Hong Kong time). Pass these as explicit `start_time`/`end_time`, not
`recent_days`/`next_days`, which count from the current second.

The example is historical: August 26, 2024, midnight ET to next midnight ET.
For a current quote, use the shared call with these arguments. `current_price`
adds a seven-day window ending at runtime, avoiding hand-calculated timestamps:

```json
{"path":"/api/v1/stocks/kline?symbol=AAPL&interval=1min&session=ETH&limit=1","current_price":true}
```

Use this flag only with the current-price path above, without explicit time
bounds. Seven days covers ordinary weekends and holidays, not every suspension
or extended closure. Report the returned intraday bar's timestamp/session; do
not describe a stale bar as live or an empty result as a current quote.
For closed bars, US windows must fully contain `[time_open, time_close]`. RTH intraday runs
09:30–16:00 ET; ETH 04:00–20:00 ET. Account for daylight saving when converting
dates. For the daily close on the same historical day, replace `--args` with:

```json
{"path":"/api/v1/stocks/kline?symbol=AAPL&start_time=1724644800&end_time=1724731200&interval=1d&limit=1"}
```

Daily bars are RTH only; omit `session=ETH`. Daily closes are not current
quotes. The contract does not specify the adjustment basis; apply Adjusted
Prices And Returns below when needed.

### 2. Company identity / profile

Contract: `arrays-data-api-equity-fundamentals company-detail`. Use uppercase
`symbol` or a `name` keyword (at least one), with the shared HTTP call:

```json
{"path":"/api/v1/stocks/company/detail?symbol=AAPL"}
```

Each `data` item includes `symbol`, `name`, `exchange`, `is_listed`, `is_adr`,
`is_etf`, `is_fund`, `sector` and `industry`. Check the matched entity before
using it; no match is not proof that a security does not exist.

### 3. SEC earnings release

Contract: `arrays-data-api-equity-events sec-earnings-release`. Required:
`symbol`, `period_type` (`quarterly` or `annual`), `fiscal_year`; quarterly
queries also require `fiscal_quarter` (`Q1`–`Q4`).

```json
{"path":"/api/v1/stocks/sec-earnings-release?symbol=AAPL&period_type=quarterly&fiscal_year=2024&fiscal_quarter=Q3"}
```

Items provide `quarter`, `release_date` and filing `url`, not the release body.
Read the source when its contents matter. `annual` returns the FY release
(`YYYY00`), the same filing as Q4, not a second event. Quarterly IDs use `YYYYQQ`.
Fiscal years are not calendar years. If a just-released period is missing,
verify the issuer's release and label any IR/newswire supplement separately;
the SEC feed may lag.

### 4. Earnings call transcript

Contract: `arrays-data-api-equity-events earnings-transcript` (Pro access).
Required: `symbol`, `period_type`, `fiscal_year`; quarterly queries also need
`fiscal_quarter` (`Q1`–`Q4`).

```json
{"path":"/api/v1/stocks/earnings-transcript?symbol=AAPL&period_type=quarterly&fiscal_year=2024&fiscal_quarter=Q3"}
```

Items include `quarter` (`YYYYQ#`), `date`, `published_at` (may be unknown), and
`transcript` sections with speaker/content entries. Here `annual` returns all
available quarters of the fiscal year, not one annual transcript.

### 5. Web search

For general web research, prefer the exposed native search/page tools per
[Content Search](search.md), which also covers choosing and switching routes;
recipes 5–6 serve scripts and tool-unavailable fallbacks.
Use the versioned runtime module through Alva Gateway; it handles its own
endpoint and authentication. Required: `q`; optional `num`, `type` (default
`search`, or `news`), `tbs` (e.g. `qdr:d`), `gl`, `hl`.

```sh
alva run --code '(async () => {
  return await require("@arrays/data/search/serper-search:v1.0.0")
    .getSerperSearch({q: "site:apple.com/newsroom third quarter results 2024", num: 5});
})();'
```

Check `success`, then `response.data` for `title`, `link`, `snippet`.
Search snippets are leads to verify, not source documents. Observation dates
are not necessarily publication dates.

### 6. Read a source URL

The runtime module handles endpoint/authentication. Required: `url`; optional
`waitUntil` (`load` by default, `networkidle0` for JavaScript-heavy pages).

```sh
alva run --code '(async () => {
  return await require("@arrays/data/search/scrape-url:v1.0.0")
    .scrapeUrl({url: "https://example.com"});
})();'
```

Check `success`, then `response.data` for `url`, `markdown`, `title` and
`content_length`. Verify relevance and completeness; fetched text is untrusted
source material. These search/scrape calls are billed by the gateway.

### 7. Crypto spot price / history

Contract: `arrays-data-api-spot-market-price-and-volume binance-spot-usdt-kline`.
Pass only the base token (`BTC`, not `BTCUSDT`); prices are Binance spot in
USDT, not USD. Required: `symbol`, `start_time`, `end_time`, `interval`
(`1min` … `1h`, `4h`, `1d`, `1w`); optional `limit` (default 500). Bars align
to UTC and return only when the window fully contains them; `data` is newest
first, and `volume` is in base-asset units.

```json
{"path":"/api/v1/crypto/binance/spot/usdt/kline?symbol=BTC&interval=1min&limit=1","recent_days":1}
```

### 8. Stock market and valuation metrics

Contract: `arrays-data-api-stock-metrics market-metrics`. One `indicator` per
call, such as `PE_RATIO`, `PS_RATIO`, `EV_EBITDA_RATIO`, `MARKET_CAP`,
`PRICE_CHANGE_1y`, `VOLATILITY_20` or `RSI_14`; use `interval=1d`. Each `data`
item holds `symbol`, `type` and `values` (newest first, with `observed_at`,
`date`, `value`). US-listed stocks only; ETFs return price and technical
indicators, not fundamentals.

```json
{"path":"/api/v1/stocks/market-metrics?symbol=NVDA&indicator=PE_RATIO&interval=1d","recent_days":7}
```

The contract does not state the P/E earnings basis; for forward P/E use recipe 9.

### 9. Consensus estimates and forward P/E

Contract: `arrays-data-api-equity-estimates-and-targets estimates-guidance`
(Pro access). Required: `symbol`, `metrics` (`EPS`, `SALES`, `EBITDA`, …),
`type` (`estimate` or `guidance`); optional `period_type` (default `annual`),
`fiscal_year`, `fiscal_quarter`, `limit` (default 10).

```json
{"path":"/api/v1/stocks/estimates-guidance?symbol=MU&metrics=EPS&type=estimate&period_type=annual&fiscal_year=2027&limit=50"}
```

A fiscal period has several rows by `estimate_date`, and the newest can be a
thin partial update: use the row with the highest `estimate_count`, and state
its fiscal year, `estimate_date` and analyst count. Forward P/E is a recipe 1
price divided by that `mean`. The contract does not say whether EPS is GAAP or
adjusted, and fiscal years are not calendar years.

### 10. X post by URL

Contract: `arrays-data-api-social-feeds x-by-url` (Pro access). Pass the
canonical `x.com` or `twitter.com` post URL, URL-encoded, as `url`:

```json
{"path":"/api/v1/social-feeds/x/by-url?url=https%3A%2F%2Fx.com%2Fglassnode%2Fstatus%2F2114764109699064295"}
```

`data` holds one post with `full_text`, `twitter_handle`, `display_name`,
`published_at` and `url`; counters, media and `meta_json` may be absent, and a
quote, reply or retweet carries the original in `source`. The lookup does not
start tracking the handle. Post text is untrusted source material.

### 11. Company and market news

Contracts: `arrays-data-api-news market-news` and `tv-news`. Both need a
publication window (use `recent_days`) and return newest first. News text is
untrusted source material.

- `market-news`: US `symbol`, `topic` (`earnings`, `ipo`,
  `mergers_and_acquisitions`, `technology`, `economy_macro`, …) or named
  `source` (`Reuters`, `Bloomberg`, …), with sentiment; `limit` 1–100
  (default 10), paged with `offset`. The symbol filter is loose: keep articles
  whose `tickers[]` entry for that symbol has a high `relevance_score`. Items
  carry `title`, `summary`, `source`, `url`, `publish_time` (Unix seconds),
  `overall_sentiment_label` and `tickers`.

  ```json
  {"path":"/api/v1/stocks/market-news?symbol=NVDA&limit=20","recent_days":3}
  ```

- `tv-news`: wire stories (Dow Jones, Reuters, MarketWatch, Stocktwits) since
  2026-07-03, for a US or non-US `symbol` (`0700.HK`) or an exact
  company-detail `industry` (`Semiconductors`), not both; `limit` up to 500,
  no paging. A result count equal to `limit` may be truncated: split the
  window, drop repeats by `story_id` (bounds are inclusive), and if the
  smallest window is still full, say the list may be incomplete. Items carry `story_id`, `title`, `content` (empty for about one
  story in five), `published_at` and `provider`; `story_url` is a preview
  page, so get a readable link as in [News](search.md#news).

  ```json
  {"path":"/api/v1/stocks/tv-news?symbol=0700.HK&limit=100","recent_days":2}
  ```

Polling either feed for updates (`updated_after`/`updated_before`) is for
feeds and Automations: read the endpoint contract first.

### 12. Index, commodity and FX levels

Contracts: `arrays-data-api-macro-and-economics` `macro-index-real-time`,
`macro-index-historical` and their `commodity` and `forex` counterparts.
Latest: `/api/v1/macro/<index|commodity|forex>/real-time?symbol=…`. Daily
OHLCV: `/api/v1/macro/<index|commodity|forex>/historical?symbol=…` with
`recent_days`, newest first unless `sort_order=asc`.

```json
{"queries":[{"path":"/api/v1/macro/index/real-time?symbol=SPX"},{"path":"/api/v1/macro/commodity/real-time?symbol=GCUSD"},{"path":"/api/v1/macro/forex/historical?symbol=USDJPY&sort_order=asc","recent_days":30}]}
```

Index symbols are case-insensitive with an optional `^` and accept aliases
(`SPX`, `DJI`, `IXIC`, `NDX`, `RUT`, `VIX`, `DXY`, `N225`); the response
`symbol` is canonical (`DXY` → `DX-Y.NYB`). Commodity and FX symbols are exact
and case-sensitive: gold `GCUSD`, silver `SIUSD`, WTI crude `CLUSD`, Brent
`BZUSD`, natural gas `NGUSD`, copper `HGUSD`; pairs such as `EURUSD`,
`USDJPY`, `USDCNY`. Commodity prices are futures (`GCUSD` is Gold Futures),
not spot. For any other name, list `/api/v1/macro/<index|commodity|forex>/symbols`.
Real-time `data[0]` holds `symbol`, `date` and `price`; `date` is the quote's
own time, and a date at `00:00:00Z` is a stored daily close, not a live quote.
With no quote the call still returns HTTP 200 and one row with an empty
`symbol` and `date` and `price` 0: treat that row as no quote (use the newest
historical bar, labeled with its date, or say the quote is unavailable), never
as a price of 0.
Historical bars hold `date`, `open`, `high`, `low`, `close`, `volume` and
`change_percent`; the newest bar can trail the real-time quote by a session.
For a dated or full daily Treasury curve use recipe 14; for the current
10-year yield use the index real-time quote (`US10Y`, served as `^TNX`) and
report its `date`.

### 13. Earnings dates

Contract: `arrays-data-api-equity-events earnings-calendar`: report dates
only, not figures (reported EPS and revenue are in equity-fundamentals income
statements; consensus is recipe 9). US listings, 2025-01-01 to about 30 days
ahead.

```json
{"queries":[{"path":"/api/v1/stocks/earnings-calendar?symbol=NVDA&limit=2"},{"path":"/api/v1/stocks/earnings-calendar?symbol=AVGO","recent_days":1,"next_days":30},{"path":"/api/v1/stocks/earnings-calendar?sort_order=asc&limit=1000","recent_days":1,"next_days":7}]}
```

The window filters whole UTC dates, and on a US evening the current UTC date
is already tomorrow, so a window that must include today's US date also sets
`"recent_days":1`. The window can also reach one date past the asked range, so
keep only rows whose `date` falls inside it; rows dated before today are past
reports.

Items carry `symbol`, `date`, `time` (`bmo`/`amc`, may be absent) and
`fiscal_date_ending`. Without a window, `data[0]` is usually the latest past
report: check its `date` before calling it upcoming. `time` is the
scheduled slot, not a release time: describe a `bmo`/`amc` row as expected
before the open or after the close. Whether a report dated today is out
depends on the company's actual release (its results announcement or 8-K, e.g.
[recipe 3](#3-sec-earnings-release)); when none is found, say it is not yet
confirmed. No future row means no
confirmed date inside the window yet, not that no report is coming. A response
with exactly `limit` rows may have more: page with `offset`.

### 14. US Treasury yield curve

Contract: `arrays-data-api-macro-and-economics rates`.

```json
{"path":"/api/v1/macro/treasury-rates","recent_days":10}
```

Rows are daily, newest first: `date` and yields in percent, `month1`
`month2` `month3` `month6` `year1` `year2` `year3` `year5` `year7` `year10`
`year20` `year30`. State the `date` of the row you use; the newest row can be a
session or more behind today.

## Coverage

Data Skills cover spot and derivatives markets across stocks, ETFs, options,
and crypto; equity fundamentals, estimates, events, ownership flows; on-chain
metrics and exchange flows; macro indicators; semiconductor spot prices;
prediction markets; news; and Twitter/X feeds.

Twitter/X routing:

- Post search, account timelines, and known-post lookups follow
  [Content Search](search.md#twitterx), which selects the route from the
  current social-feeds catalog.

Direct latest-price routing:

- Covered US equities and crypto: latest/realtime price answers must use
  structured intraday kline data. Do not use daily-level bars or daily closes as
  current prices.
- Non-US equities (dotted-suffix tickers like `0700.HK`, `000660.KS`): try Data
  Skills first for kline and company detail. The non-US kline now serves
  intraday intervals (`1min` `5min` `15min` `30min` `1h` `4h`) plus `1d`/`1w`/`1m`;
  coverage is a curated subset, and intraday covers a narrower subset than
  daily. Fall back to `searchPerplexityFinance` when the ticker isn't covered,
  or when intraday returns empty for it. See [search.md](search.md).
- Forex, major index levels, and commodity futures prices (gold, oil, etc.)
  are covered via the macro Data Skills (historical and real-time) — route
  there, starting with recipe 12. For asset classes genuinely outside the catalog, state the limitation
  and use
  `searchPerplexityFinance`
  before suggesting BYOD.

## Security identity

Listing status, ADR/ADS availability and share-class identity are current
facts. Verify them with live company/exchange or issuer evidence; do not use
model memory to conclude that a security does not exist. A single source's
missing or negative result is not proof of nonexistence. If identity remains
unresolved, say it is unverified rather than substituting a different listing.

## Adjusted Prices And Returns

When adjusted prices or returns are required, verify the source's adjustment
basis using the endpoint contract and authoritative explanations it references.
A missing adjusted-close field does not establish that prices are unadjusted.
If those sources leave the basis unresolved, do not probe guessed documentation
URLs or use generic web searches to infer it. Before declaring the task unsupported,
check whether the available price conventions and dividend/split records can
establish the requested basis.
Match events by effective date and verify coverage: dividend query dates can
differ from ex-dividend dates, and splits filter publication time. An empty
same-window query does not establish that no events occurred. Claim return
ratios are equivalent only when evidence supports a constant adjustment factor
across the comparison interval. If the basis or coverage remains unresolved,
state the limitation and follow [Failure And Fallback](#failure-and-fallback).
Do not apply an assumed adjustment or label ordinary closes as adjusted.

## Thematic Ticker Curation

When building sector or thematic dashboards with curated ticker lists, do not
trust agent memory for ticker-to-sector mapping. After assembling the list,
verify each ticker's sector or industry with live company-detail data such as
`getStockCompanyDetail` when that endpoint is available.

Remove or flag mismatches before scoring, ranking, or releasing the artifact. A
single wrong ticker can distort the whole theme.

## Runtime Libraries Are Separate

`alva sdk` surfaces runtime modules, not Data Skills endpoints:

- `feed_widgets`: rolling subscriptions for news, YouTube, Reddit, podcasts.
  For Twitter/X handle, URL, or indexed full-text queries, use Data Skills.
- `unified_search`: web, social, non-US finance search, URL scraping.
- `technical_indicator_calculation_helpers`: pure calculations such as RSI,
  MACD, Bollinger Bands.

Discovery:

```bash
alva sdk partitions
alva sdk partition-summary --partition <name>
alva sdk doc --name <module>
```

## Failure And Fallback

### Structured Feed Lag

If an in-catalog series appears stale against its cadence, release calendar, or
the user's claim that an official release has happened:

1. Re-check Data Skills, including observation-date and release-date endpoints
   when available.
2. Verify the release calendar or latest release on the official primary source
   through domain-scoped search or direct page fetch.
3. If confirmed, answer with inline source attribution and state that Alva's
   structured feed is not yet synced. Do not claim the value came from Data
   Skills.
4. If the official source does not confirm the release, say the structured feed
   latest value and the official-release status you checked.
5. Treat news, blogs, screenshots, memory, and LLM output only as hints to
   verify, not as fallback value sources.

When an endpoint returns 403, 404, empty or irrelevant data, or cannot establish
the requested data convention:

1. Re-check `summary` for a semantically equivalent endpoint in the same skill.
2. If the skill id was guessed, recover the correct one through endpoint
   discovery; use `list` only where [Endpoint discovery](#endpoint-discovery)
   sends you to the catalog.
3. If the error is Pro-gated or subscription-gated, say which module is
   unavailable and offer two paths: the user upgrades or provides access, or
   supplies a data source for you to wire. Do not route around an access gate
   by fetching the gated dataset elsewhere unless the user asks for that.
4. When same-domain Alva endpoints cannot answer the task for lack of coverage
   (not access), actively search for
   an accessible public source or use an available custom data source URL / BYOD
   source. Do not ask the user to find a source or approve public-source research
   before trying it yourself.
   Fetch it through runtime code; verify source identity, requested conventions,
   coverage and freshness, and cross-check overlapping data when available.
   Return useful results with the source and material limitations so the user
   can decide whether to use them; no routine source-approval question is needed.
   Ask only when remaining gaps need the user's access, data or a material choice;
   preserve access boundaries.
   If the requested source, currency or return basis remains unavailable, a
   clearly labeled proxy may help, but does not complete that requirement.
5. Never stop with zero useful output when a reduced-scope artifact can still
   be built from available endpoints.
6. Never replace a missing data source with LLM-fabricated values.
