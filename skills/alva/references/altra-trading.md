# Altra Trading Engine

Altra is Alva's backtest and live-strategy engine. Use `@alva/altra2` for every new
backtest, portfolio simulation, signal, rebalance or order-logic strategy. One strategy
definition runs both as a backtest and as a live strategy that persists its decisions, orders
and equity to a Feed. Do not hand-roll trading loops: they easily introduce look-ahead bias.

altra2 covers US, Hong Kong, Shanghai/Shenzhen and Korea equities and crypto spot and
perpetuals on Binance and Hyperliquid. It also paper-trades Deribit BTC options, in simulation
only ([Deribit BTC Options](#deribit-btc-options)).

> **v1 is deprecated.** `FeedAltra` (`require("@alva/feed").FeedAltraModule`, or `@alva/altra`)
> is legacy. Do not use it for new strategies. Read
> [altra-v1-legacy.md](altra-v1-legacy.md) only to read, maintain or debug an existing v1
> script or Feed. Existing v1 Automations keep running and need no migration; migrate one only
> when the user asks, using [Coming from v1](#coming-from-v1).

Altra simulates. A live strategy places real orders only through a trading key, with
`execute` ([Trading a Live Strategy](#trading-a-live-strategy)). For other live account queries
and orders, read [api/trading.md](api/trading.md) or [api/broker.md](api/broker.md).

## Fix the Research Contract First

Before writing code, define:

- The research question, evaluation metrics, exact signal definition, asset universe and its
  membership rules, canonical instruments, venues, currencies, sessions and time zones.
- Fixed start and end dates, train/validation/out-of-sample splits, rebalance events, and
  bar intervals.
- Benchmark and return definition, initial capital, long-only or signed exposure, leverage,
  per-asset limits.
- Fees, slippage, trading rules (`market` or `ideal`), and policies for missing data and halts.
- Source, coverage and availability time of every non-bar input. Obtain data according to
  [data-skills.md](data-skills.md).

Do not change the sample, benchmark or cost assumptions after seeing interim results. If
searching parameters, define the search space and selection rule in advance and keep every
trial; do not report only the best one. Give each trial its own Feed path.

## Resolve Trading Pairs Before Backtesting

altra2 accepts only Alva's canonical trading pairs (`VENUE_CONTRACT_BASE_QUOTE`): the
exact `tradingPair` the CLI returns. Never construct one from a ticker, a company name or an
exchange alias.

Use the `alva trading-pairs` CLI to resolve trading pairs before writing a
strategy. Run `alva trading-pairs --help` for its search and resolve commands.

```bash
alva trading-pairs search --symbol NVDA --market US --instrument-type spot --json
alva trading-pairs resolve --symbol 0700 --market HK --instrument-type spot --quote HKD --json
alva trading-pairs resolve --symbol BTC --market BINANCE --instrument-type perp --json
```

| Market            | Example code                                                  | Symbol to search             | Session (local)              |
| ----------------- | ------------------------------------------------------------- | ---------------------------- | ---------------------------- |
| US equities, ETFs | `US_SPOT_NVDA_USD`                                            | `NVDA`                       | 09:30–16:00 America/New_York |
| Hong Kong         | `HK_SPOT_0700_HKD`                                            | `0700` (4 digits; not `700`) | 09:30–16:00 Asia/Hong_Kong   |
| Shanghai/Shenzhen | `SS_SPOT_600519_CNY`, `SZ_SPOT_000001_CNY`                    | `600519`, `000001`           | 09:30–15:00 Asia/Shanghai    |
| Korea             | `KS_SPOT_005930_KRW` (KOSPI), `KQ_SPOT_293490_KRW` (KOSDAQ)   | `005930`                     | 09:00–15:30 Asia/Seoul       |
| Crypto            | `BINANCE_SPOT_BTC_USDT`, `BINANCE_PERP_BTC_USDT`, `HYPERLIQUID_PERP_BTC_USDC` | `BTC` | 24/7; daily bars close 00:00 UTC |
| BTC options       | `DERIBIT_OPTION_BTC261225C60000_USD`                          | from the option chain, see [Deribit BTC Options](#deribit-btc-options) | 24/7 until expiry at 08:00 UTC |

- Search takes the venue's own symbol, not a company name. Map a name to its ticker first
  (for example with [data-skills.md](data-skills.md)), then search.
- Multiple candidates are normal: `BTC` matches a US ETF, Binance spot and perp, Hyperliquid
  and more. Filter by `--market`, `--instrument-type` and `--quote`; `resolve` requires exactly
  one. Zero or several matches after filtering is a blocking ambiguity, not permission to take
  the first.
- Copy the returned `tradingPair` unchanged into `universe`, commands and inputs. Existing
  holdings keep their stored pair.
- A pair on another venue (`NZ_...`) or an option other than a Deribit BTC option
  (`US_OPTION_...`, including `US_OPTION_BTC...`, which is an ETF's) is a real trading pair
  that altra2 does not trade: the run returns `instrument_unsupported`.
- If a run returns `instrument_not_canonical`, its message contains guesses built from the
  text. They are hints, not lookups; search again and use what the CLI returns.
- Deribit BTC options are the exception to this section: take their `trading_pair` from the
  Arrays option chain, as of the decision time, and check recorded quotes instead of OHLCV
  ([Deribit BTC Options](#deribit-btc-options)).

The lookup proves naming and catalog membership, not OHLCV availability. Before the full-range
backtest, run Altra with the selected symbol over a bounded smoke window that covers the
maximum feature lookback. Require at least one real OHLCV bar and no provider error (the run
is `complete` and `gaps` is empty) before expanding to the requested range.

## How a Run Works

The engine walks one timeline of instants (bar opens and closes, schedule ticks, external
events, valuation times). At each instant it confirms resting orders, runs `decide` if a
trigger fired, admits the returned commands, matches orders at bars that open now, and records
equity at the valuation time.

- **Decide at a close, fill at the next open.** An order decided at `t` fills at its
  instrument's first bar opening at or after `t`. A US daily decision fills at the next
  session's 09:30 open. Legs on different venues fill at their own opens.
- **No look-ahead.** `decide` sees only bars with `closeAt <= now`. An open bar is invisible,
  including its open price.
- **One `decide` call per instant**, even when several triggers fire; `ctx.triggers` lists them.
- **Reproducible when your functions are.** With deterministic `decide` and feature functions,
  the same strategy, data and options always produce the same records.

## A Complete Backtest

Run it as cloud JavaScript with `alva run --local-file <path>`
([jagent-runtime.md](jagent-runtime.md)). Bars come from Alva's data relay; nothing needs to be
wired up.

```javascript
const { defineStrategy, allocate, run } = require("@alva/altra2");
const { indicators } = require("@alva/algorithm");

const SPY = "US_SPOT_SPY_USD"; // from alva trading-pairs
const TLT = "US_SPOT_TLT_USD";

const strategy = defineStrategy({
  name: "spy-tlt-trend",
  revision: "1",
  universe: [SPY, TLT],
  features: {
    sma200: { from: "close", lookback: 199, fn: (c) => indicators.sma(c, { period: 200 }) },
  },
  trigger: { kind: "schedule", every: "month-start", at: { timeZone: "America/New_York", hour: 17 } },
  decide: (ctx) => {
    const close = ctx.bars(SPY).last()?.close;
    const sma = ctx.features(SPY).sma200.last();
    if (close === undefined || sma === undefined)
      return { kind: "decided", commands: [], reason: "warm-up" };
    const risk = close > sma;
    return {
      kind: "decided",
      commands: [allocate(risk ? { [SPY]: 0.6, [TLT]: 0.4 } : { [TLT]: 1 })],
      reason: `SPY ${close.toFixed(2)} vs SMA200 ${sma.toFixed(2)}`,
    };
  },
});

(async () => {
  const r = await run({
    strategy,
    range: { from: "2018-01-01", to: "2025-12-31" }, // (from, to]
    sim: { initialCash: 100_000, feeBps: 2, slippageBps: 5 },
  });
  if (r.status !== "complete") return r; // invalid / not_ready / failed: read issues, reason, error
  const fills = r.records.orderEvents.filter((e) => e.kind.startsWith("filled"));
  return {
    metrics: r.metrics,
    decisions: r.records.decisions.length,
    fills: fills.length,
    rejected: r.records.decisions.flatMap((d) => d.outcomes).filter((o) => o.status === "rejected"),
    gaps: r.gaps.slice(0, 20),
    lastDecisions: r.records.decisions.slice(-5),
  };
})();
```

- **Return a summary, not `records`.** Records and features of a long run are large.
- **History before `from`** for features and inputs is fetched automatically. Never move
  `startDate`/`from` earlier for warm-up.
- **Execution limits.** One call has a time and memory limit. For large universes over long
  histories, build a stored run over several calls with increasing `until`.

## Defining a Strategy

`defineStrategy(spec)` returns the spec unchanged.

| Field       | Required     | Meaning |
| ----------- | ------------ | ------- |
| `name`      | yes          | A label. |
| `revision`  | with a store | Version of the logic. Bump it whenever code, captured parameters or the meaning of `state` change. |
| `universe`  | yes          | Every instrument the strategy may trade or read: canonical codes, a static list. For index membership or ranking, list the candidates and filter in `decide`. |
| `execution` | no           | Matching interval per instrument, e.g. `{ US_SPOT_NVDA_USD: "1h" }`. Default `"1d"`. Intervals: `1m`, `5m`, `15m`, `30m`, `1h`, `4h`, `1d`. |
| `inputs`    | no           | Observation-only bars: `[{ instrument, interval, lookback }]`; `lookback` closed bars must exist at the first activation. |
| `features`  | no           | Declarative per-instrument series. See [Features](#features). |
| `trigger`   | yes          | When `decide` runs. See [Triggers](#triggers). |
| `state`     | no           | `{ initial }`, a JSON value. `decide` may return a new `state`; omitting it keeps the old one. |
| `decide`    | yes          | `(ctx) => outcome`, or `async (ctx) => outcome`. |

`decide` returns `{ kind: "decided", commands: [...], state?, reason? }` or
`{ kind: "not_ready", reason }`.

- `reason` is recorded with the decision; write why, it is the first thing to read when
  debugging.
- Nothing to do is `commands: []`. `not_ready` aborts the whole run with nothing committed; use
  it only when the run must not proceed.

Spec problems return `{ status: "invalid", issues: [{ code, message, path? }] }`, all at once,
before anything runs: for example `instrument_not_canonical`, `instrument_unsupported`,
`trigger_feature`, `feature_cycle`, `feature_bad_lookback`, `schedule_time_zone`,
`bad_sim_option`, `revision_required`, `bad_range`, and for options
`option_provider_required`, `option_base_currency_required`, `option_interval_unsupported`.

## The Decide Context

| Member                    | Meaning |
| ------------------------- | ------- |
| `ctx.now`                 | The current instant (epoch ms). Use it instead of `Date.now()`. |
| `ctx.triggers`            | Why this activation happened: `[{ kind, instrument?, feature?, source? }]`. |
| `ctx.state`               | The strategy state (frozen). |
| `ctx.account`             | `{ cash, equity, positions, openOrders }`. A position has `instrument`, `qty` (negative when short), `avgPrice`, `sellableQty` (T+1 on A-shares), `realizedPnl`, `mark`, `value`. An open order has `id`, `tag?`, `instrument`, `side`, `type`, `qty`, `price?`. |
| `ctx.bars(id, interval?)` | Closed bars: `last()`, `row(i)`, `closes(n)`, `length`, and columns `openAt`, `closeAt`, `open`, `high`, `low`, `close`, `volume`. Only the declared window is visible: an input's `lookback` or what the instrument's features need. |
| `ctx.features(id).name`   | Point-in-time feature: `last()`, `back(k)`, `values(n)`. A missing row is `undefined` (`NaN` in `values`). |
| `ctx.orderEvents`         | Order events confirmed since the previous activation. |
| `ctx.events`              | External events that became visible since the previous activation. |

Every call takes the canonical code exactly as in `universe`.

## Commands and Orders

```javascript
const { allocate, market, limit, stop, cancel, qty, notional, gtc, gtd, ioc } = require("@alva/altra2");

allocate({ US_SPOT_SPY_USD: 0.6, US_SPOT_TLT_USD: 0.4 }); // target weights of equity
market("US_SPOT_NVDA_USD", "buy", qty(10)); // 10 shares at the next open
market("US_SPOT_NVDA_USD", "sell", notional(5000), { tag: "trim" });
limit("BINANCE_SPOT_BTC_USDT", "buy", qty(0.1), 60000, gtc(), { tag: "L60000" });
stop("US_SPOT_NVDA_USD", "sell", qty(10), 800, gtd(Date.parse("2026-03-31")));
cancel("L60000"); // by tag
```

- `decide` may return any number of commands.
- **`allocate`**: held instruments not listed target 0; `allocate({})` liquidates. A new
  `allocate` replaces the unfinished legs of the previous one. Negative weights are shorts
  (rejected `short_forbidden` where the venue forbids them). The sum of absolute weights may
  not exceed `sim.maxGrossLeverage` (default 1).
- Under `market` rules, sells fill before buys at the open and buys are scaled down together if
  cash cannot cover them. **`canceled · unfunded` after a fill is a normal partial fill.**
- **`market`** fills at the next open with slippage. **`limit`** rests until filled (at the open
  if the bar gaps through, otherwise at the limit price), canceled or expired. **`stop`**
  triggers at `stopPrice` and fills like a market order. Deribit options fill differently, at
  recorded ask and bid quotes ([Deribit BTC Options](#deribit-btc-options)).
- Time in force: `gtc()` (default), `gtd(until)`, `ioc()` (next open only). `tag` must be unique
  among live orders.
- Quantities follow venue lots under `market` rules, including notional orders.

Every command gets an outcome in the decision record:
`{ index, kind, status: "accepted" | "partial" | "rejected", orderIds, issues }`. Codes include
`unknown_instrument`, `short_forbidden`, `below_lot`, `bad_amount`, `bad_price`, `bad_tif`,
`bad_side`, `bad_weight`, `duplicate_tag`, `leverage`, `no_price`, `instrument_expired` (an
option at or after its expiry).

Order events carry `kind`: `placed`, `filled_at_open`, `filled_intrabar` (with `qty`, `price`,
`fee`), `pending_funds`, `blocked` (`price_band`, `sellability`, `insufficient_funds`,
`no_quote`, ...; the order stays live), `canceled` (`replaced`, `ioc`, `unfunded`,
`nothing_to_sell`, `below_lot`, `instrument_expired`, ...), `settled` (an option position paid
out at expiry), `expired` (a `gtd` order passed its time).

## Triggers

| Trigger | Fires |
| ------- | ----- |
| `{ kind: "bar", instrument, interval? }` | At every close of that instrument's bars. |
| `{ kind: "schedule", every, at: { timeZone, hour, minute? } }` | At a wall-clock time. `every`: `day`, `weekday`, `week-start`, `month-start`, `month-end`. |
| `{ kind: "cross", feature, instrument?, level?, direction? }` | When a feature crosses `level` (default 0) at a close; `direction` `up`, `down` or `both`. |
| `{ kind: "event", source }` | When an external event of that source becomes available. |
| `{ kind: "any", of: [...] }` | When any listed trigger fires. |

A schedule fires even when no market is open: choose a time after the closes you need, for
example 17:00 New York for US daily bars.

## Features

Features are declared, computed once over each instrument's series, and read point-in-time:
a row becomes visible when its source bar closes.

```javascript
features: {
  sma20: { from: "close", lookback: 19, fn: (c) => indicators.sma(c, { period: 20 }) },
  sma50: { from: "close", lookback: 49, fn: (c) => indicators.sma(c, { period: 50 }) },
  spread: { deps: ["sma20", "sma50"], history: 2, fn: (d) => d.sma20.map((x, i) => x - d.sma50[i]) },
  rsi14: { from: "close", lookback: 14, mode: "recursive", warmup: 100, fn: (c) => indicators.rsi(c, { period: 14 }) },
},
```

- `fn` receives a `Float64Array` of the `from` field (`open`, `high`, `low`, `close`, `volume`),
  or `{ name: Float64Array }` with `deps`, and returns an array of the same length.
- **`fn` may be `async`** (model inference, a service call); the engine awaits it. Prefer one
  pass over the whole array to one call per row when the service allows it.
- **`lookback`** is the index of the first valid output: SMA(p) → `p − 1`, ROC(p) → `p`,
  RSI(p) → `p`. `@alva/algorithm` fills warm-up rows with partial values, so the lookback must
  be right. Lookbacks add up along `deps`.
- **`history`** (default 1) is how many rows `decide` may read: `back(k)` needs `k + 1`,
  `values(n)` needs `n`.
- **Recursive indicators** (EMA, RSI, MACD) declare `mode: "recursive"` and a `warmup` of several
  times the period.
- **Causality is your obligation**: no centered windows, no normalization over the whole array,
  no reading the array's end. Check with `await testing.assertCausal(fn, values)`.
- A non-finite output marks a row missing. A throw or rejected promise fails the run.

## External Events

Non-bar data (earnings, fundamentals, sentiment scores, another Automation's signals) enters as
events. Load it in the script, convert each record, and pass `events` to `run`:

```javascript
events: [
  { source: "earnings", id: "NVDA-2024Q4", revision: 1,
    availableAt: Date.parse("2024-02-21T21:20:00Z"), payload: { surprisePct: 12 } },
],
// trigger: { kind: "event", source: "earnings" }; in decide: ctx.events
```

- `availableAt` is when the information could be known: the engine schedules by it. Use the
  provider's publication/observation time, or the time another Automation produced its signal.
  Never use the event time or the time your own script fetched or backfilled the row.
- **Arrays data:** first read the endpoint's **Backtest** line
  ([Data For A Backtest](data-skills.md#data-for-a-backtest)). `availableAt` is the row's
  `observed_at`, when Arrays first had it, in Unix seconds (multiply by 1000), except:
  - The line says the content was usable later (parsed or fetched after `observed_at`): add
    the delay it gives. When it gives none (SEC earnings releases), do not guess one: leave
    the content out of a run where the time of day matters.
  - The endpoint returns the version known at the cutoff, or the response has no observation
    time (a price-target consensus): fetch with the cutoff at a decision time and use that
    cutoff. Revisions stored as separate rows keep their own `observed_at`. So does a snapshot
    whose `observed_at` is its fetch time: deliver it once, not at every cutoff that returns it.
  - Old values are overwritten: a corrected value keeps the original `observed_at`, and no
    cutoff shows the earlier one. State that limit in the result.
  - `observed_at_source` is `inferred` or `published`: the time is an estimate. Say so in the
    result.
- `(source, id)` identifies an event; a higher `revision` supersedes earlier ones. `payload` is
  JSON (`null` when empty).
- Events at or before the run start are not delivered (`records.lateEvents`).

## LLMs and Models

Every function you write may be async: `decide` and feature `fn` can call an LLM through
[alpi.md](alpi.md), an ONNX model through [onnx.md](onnx.md), or another service.

- **Nothing is recorded.** Every replay (a backtest, or a stored run's rebuild) calls them again:
  it costs again and a model may answer differently.
- **Backtests call the model for every activation**, and a model asked about past dates may
  already know what happened next.
- **A failed call fails the run** and nothing is committed; catch inside the function to fall
  back instead.
- **Recommended:** keep `decide` deterministic. Run the LLM analysis as its own Automation that
  writes answers to a Feed, then pass those rows in as events. A fixed ONNX model inside an async
  feature is deterministic and fine.

## Trading Rules and Options

`sim.rules`:

- **`"market"`** (default): integer shares, A-share lots of 100 (STAR at least 200) and T+1,
  daily price bands (A-share ±10%, STAR/ChiNext ±20%, Korea ±30%), no shorting where the venue
  forbids it, strict cash.
- **`"ideal"`**: no lots, bands, short limits or cash limit; fractional quantities. Use it to
  study a signal without frictions, or a margin strategy such as a perp grid.

Other options: `initialCash` (default 100,000), `feeBps` (default 0), `slippageBps` (default 0),
`maxGrossLeverage` (default 1), `valuation: { timeZone, hour, minute? }` (default 20:00 New
York).

## Reading a Backtest Result

| `status`    | Meaning |
| ----------- | ------- |
| `complete`  | `records`, `metrics`, `features`, `gaps`. |
| `invalid`   | The spec or options are wrong; `issues` lists every problem. Nothing ran. |
| `not_ready` | `decide` returned `not_ready`, or an input lacked its `lookback` bars (`reason`). |
| `failed`    | `error` says why (a fetch failed, a feature threw). Run again or fix. |

- `records.decisions`: `{ at, triggers, commands, outcomes, reason }`; `records.orderEvents`;
  `records.samples` (equity at each valuation); `records.approximations`.
- `metrics`: `totalReturn`, `cagr`, `volatility`, `sharpe`, `sortino`, `maxDrawdown`, `calmar`,
  each `{ value }` or `{ unavailable }`. Risk-free rate 0; observed days only.
- **`instrument_no_data`** (`invalid`): an instrument has no bar in the range at an interval the
  strategy uses: the code does not exist, it did not trade then (no delisted history), or that
  interval's history is shorter (intraday). Fix the code, move the range or change the interval.
- **`gaps`** lists windows the provider could not deliver. Check it before trusting a result.
- To understand one fill, rerun a short range with `trace: true` and read the steps at that
  time.

## A Live Strategy as an Automation

A live strategy is a Feed whose producer calls `run` with a store. Each call continues from
the last committed point and appends decisions, order events, equity and features. Put the
source at `~/feeds/<name>/v1/src/index.js` and use the same Feed path for the store:

```javascript
const { feedPath } = require("@alva/feed");
const { defineStrategy, allocate, run, feedStore } = require("@alva/altra2");

const strategy = defineStrategy({ name: "spy-tlt-trend", revision: "1" /* ... */ });

(async () => {
  const r = await run({
    strategy,
    start: "2026-01-02", // the persisted history begins after this
    store: feedStore(feedPath("spy-tlt-trend", "v1")),
  });
  // complete, rebuilt and up_to_date are healthy; anything else must fail the run so the
  // platform shows it and the next scheduled run retries from the same point.
  if (!["complete", "rebuilt", "up_to_date"].includes(r.status))
    throw new Error(`altra2 ${r.status}: ${JSON.stringify(r).slice(0, 800)}`);
  return { status: r.status, frontierAt: r.frontierAt, written: r.written };
})();
```

| `status`     | Meaning | What to do |
| ------------ | ------- | ---------- |
| `complete`   | Advanced to `frontierAt`. | — |
| `rebuilt`    | Replayed from `start` (`revision` or a setting changed, a re-adjusted price, an invalid checkpoint). | Expected after a `revision` bump. |
| `up_to_date` | Nothing new has closed (with `coverage`: a market is still open). | Run later. |
| `failed` / `not_ready` / `busy` | Nothing committed. | Retry later or fix the cause. |
| `invalid`    | As for backtests, plus `revision_required`. | Fix the spec. |

- **Verify before creating.** Run the source once with `alva run --entry-path`. The first call
  replays from `start` to now; if it is too long for one call, pick a later `start` or build the
  history with several calls passing increasing `until` before creating the Automation.
- Then create the Automation per [feed-lifecycle.md](feed-lifecycle.md) and
  [deployment.md](deployment.md). **Cron times are UTC**: for US daily bars `30 21 * * 1-5` is
  after the close in winter and summer; for crypto daily bars, a few minutes after 00:00 UTC.
- **One Automation per Feed path.** Never point a second Automation, a manual run or a trial at
  a live strategy's path; give every experiment its own path.
- **Change the strategy** by editing the source and bumping `revision`; the next run rebuilds
  from `start`. Never delete the Feed's `data/` to force a replay.
- **Events:** pass the whole event history from `start` on every call, not only new events: a
  rebuild replays with only what that call passed.
- **Alerts.** A decision with at least one well-formed command appends a v1-compatible row to
  `signal/targets`, a legacy alert output: `--push-notify` works, and do not wrap it in
  `alertOutput()`. Structurally invalid commands (`bad_amount`, `unknown_instrument`, ...) are
  left out of the row; operational rejections (funds, lots) still appear. Native `decisions`
  and their `outcomes` are authoritative for every rejection. A rebuild never re-announces rows
  at or before the previous frontier.

### Reading a Live Feed

Resolve the generation from the manifest on every read and drop rows after `frontierAt`:

```text
~/feeds/<name>/v1/data/@kv/altra2.manifest                → generation, frontierAt
~/feeds/<name>/v1/data/altra2-<generation>/decisions/@last/20
~/feeds/<name>/v1/data/altra2-<generation>/equity/@range/<from>..<frontierAt>
~/feeds/<name>/v1/data/altra2-<generation>/order_events/@last/50
~/feeds/<name>/v1/data/altra2-<generation>-features/<feature>.y2026/@last/20
~/feeds/<name>/v1/data/signal/targets/@last/5
```

`triggers`, `commands` and `outcomes` in `decisions`, and `positions` in `equity`, are
JSON-encoded strings: parse them. Stored runs do not persist `metrics`; compute them from
`equity`. Playbooks: see [design-playbook-trading-strategy.md](design-playbook-trading-strategy.md).

## Trading a Live Strategy

With `execute`, the live strategy's Automation also trades: after every run that committed or
was already up to date, altra2 moves one trading account towards the latest decision's
`allocate`, through the trading key the user signed for that Automation
([Trading keys](api/trading.md#trading-keys)). Use it only when the user asks the strategy to
trade their account.

```javascript
const r = await run({
  strategy,
  start: "2026-01-02",
  store: feedStore(feedPath("spy-tlt-trend", "v1")),
  execute: {}, // the trading key the user signed says which account
});
// ...status check as above, then report what was traded:
return { status: r.status, execution: r.execution?.summary };
```

Before turning it on:

- **The user signs the key.** In the Alva web app the user binds the exchange account and signs
  a trading key whose holder is this Automation, covering the strategy's pairs and enough USD.
  The key names the account, so `execute` names nothing. Name `key` only if the task holds
  several keys, and `account` (the TradingAccount ID, `trading_account_…`) only if its key covers
  several accounts; otherwise the run stops and lists them. Requires `@alva/altra2` 1.5.2.
  The Automation must run as its owner. Without a key the execution reports `refused`; tell the
  user, never work around it.
- **What it takes.** `allocate` only, long only (weights ≥ 0), pairs quoted in USD, USDT or
  USDC, no options. Any other command, a negative weight or anything the planner flags places
  nothing (`unsupported_live`); keep such strategies simulated. So does a target that names an
  option or an account that holds one (issue `option_live_unsupported`): options are simulated
  only.
- **One strategy per key and account.** A second strategy on the same key and account cancels
  the first one's orders and sells its holdings.
- **Paper accounts only, for now.** Until the trading service enforces price collars and a
  largest order value on keys, use live execution on paper accounts; tell a user who asks for a
  real-money account that it is not available yet.
- **Schedule runs while the market is open, and more than once.** Orders go only to markets
  open now: an equity strategy that runs only after the close never trades. A run also leaves
  the buys to the next run when its sales have not ended within a minute. So let the one
  Automation run repeatedly during the session (cron times are UTC), for example
  `*/15 14-20 * * 1-5` for US equities: the first run executes the last close's decision and
  the later ones finish it; runs that find nothing to do place nothing. Crypto trades at any
  time; run it every 15 to 60 minutes.

How it trades:

- Sales first, round by round until none can go further; buys wait for them (up to 60 s in one
  run, else the next run), and are cut to the key's available cash. Orders are limit orders at prices
  marketable now, sized by the simulation's own `allocate` arithmetic on the key's holdings and
  the venue's lots and minimums.
- A new target cancels the previous target's open orders first. A pair whose order ended short
  (partly filled and canceled, expired, or cut to the venue's largest order) gets another order,
  at most 5 per target and pair: a sale within the same run's wait, a buy on a later run. A
  filled order finishes the pair (price drift is not chased).
- Every order carries the target's label and a fixed idempotency key per round, so a rerun, a
  retry or an overlapping run never places it twice. Do not add your own retries.

| `execution.status` | Meaning | What to do |
| ------------------ | ------- | ---------- |
| `executed` | Done for this run; orders may still be working. | Report `summary`. |
| `partial` | Waiting for old orders to cancel or for sales to end. | Nothing: the next run continues. |
| `unsupported_live` | Nothing placed (`issues` says why). | Fix the strategy or keep it simulated. |
| `refused` | The key or the trading service refused (revoked, expired, limits). | Tell the user; do not retry. |
| `failed` | No price for a holding, or the API failed. | Nothing: the next run reads back what was placed. |
| `no_target` | No decision with commands yet. | Nothing. |
| `deferred` | Another run holds the Feed or committed a newer target; it executes. | Nothing. |

## Deribit BTC Options

From `@alva/altra2` 1.6.0 a strategy can buy and sell Deribit's BTC-settled BTC options on
paper. State these limits to the user before building:

- **Simulation only.** No real option orders: live execution refuses options.
- **Shorts have no margin model.** An option can be sold to open, so spreads and covered or
  naked shorts can be simulated, but Deribit's margin and liquidation are not: a short that
  goes deep in the money keeps losing and equity can go below zero. A real account would have
  been margin-called or could not have opened the position. Say this whenever a strategy has a
  short leg, and do not present such a result as achievable on a real account.
- **BTC on Deribit only.** No ETH, no USDC-settled contracts, no other venue.
- **No history before 2026-12-17 03:45 UTC.** Option quotes exist only from the moment Arrays
  began recording Deribit's chain; Deribit publishes no historical quotes. An "options strategy
  over the last year" cannot be run: say so and offer a forward paper run (a live strategy) or a
  spot/perp backtest instead. Never substitute model-priced or invented option prices.

**Pick a contract.** The code is `DERIBIT_OPTION_BTC{YYMMDD}{C|P}{STRIKE}_USD`:
`DERIBIT_OPTION_BTC261225C60000_USD` is the 60,000 call expiring 2026-12-25 08:00 UTC. Contracts
are listed and expire every day, so copy `trading_pair` from the option chain; never build it.
The chain is the lookup for these options: do not resolve them with `alva trading-pairs`
(`resolve --pair` does not know option contracts). With the
[Calling Arrays](data-skills.md#calling-arrays) script (contract checked 2026-12-17):

```javascript
const path = "/api/v1/crypto/options/chain";
// The instant the strategy chooses, in Unix seconds: here the start of the backtest below.
// Only for a strategy that starts now: Math.floor(Date.now() / 1000).
const asOf = Math.floor(Date.parse("2026-12-17T04:00:00Z") / 1000);
const params = {
  symbol: "BTC", option_type: "call", strike_min: 55000, strike_max: 65000,
  as_of: asOf, // historical chain at the decision time
  expiry_start: asOf + 7 * 86400, expiry_end: asOf + 45 * 86400,
};
```

- The response is one five-minute snapshot of every matching contract, unpaged; without filters
  about 1,050 rows. Row: `trading_pair`, `expiry` (Unix seconds), `strike` (USD), `option_type`,
  `timestamp`, `bid_price`, `ask_price`, `mark_price` (**in BTC**), `mark_iv` (percent),
  `index_price` and `underlying_price` (USD), `open_interest`, `volume_24h`.
- USD price = BTC price × `index_price` of the same row. `bid_price` or `ask_price` is absent
  when that side of the book is empty: such a contract cannot be bought (no ask) or sold (no
  bid) at that snapshot. There are no Greeks; derive them from `mark_iv` when needed.
- **For a backtest, pick as of the decision time, not today.** Today's chain lacks contracts
  that have expired and has contracts that were not listed yet: choosing from it is look-ahead.
  The example does this: `as_of` is the instant the strategy would have chosen (Unix seconds)
  and the expiry window is computed from that same instant, never from `Date.now()`. Check
  that each row's `timestamp` is at or before it. Without `as_of` the snapshot is the current
  one, which is right only for a strategy that starts now.
- `symbol` accepts only `BTC`. An empty `data` has two causes: no contract passes the filters,
  or no snapshot was recorded in the 15 minutes before `as_of` (or now). Repeat with only
  `symbol` and the same `as_of` to tell them apart; an older snapshot is never substituted.
- Other endpoints: `/api/v1/crypto/options/contracts` (the list, `status` `active` | `expired`
  | `all`; current state only, so never pick a backtest's contract from it), `/quotes` (one
  contract's history: `trading_pair`, `start_time`, `end_time`, `interval` `5min` | `1h` |
  `1d`), `/delivery-prices` (settlement prices in USD; `start_time` and `end_time` required).

**Run it.** A run that names an option anywhere (also only as an input or a trigger) needs an
option data source, and a run with an option in `universe` needs a USD account; without them
it is `invalid` (`option_provider_required`, `option_base_currency_required`).

```javascript
const { defineStrategy, run, market, qty, arraysOptionProvider } = require("@alva/altra2");
const http = require("net/http");

const CALL = "DERIBIT_OPTION_BTC261225C60000_USD"; // trading_pair from the chain

const jwt = require("secret-manager").loadPlaintext("ARRAYS_JWT");
if (!jwt) throw new Error("ARRAYS_JWT unavailable");
const optionProvider = arraysOptionProvider(async (path, query) => {
  const qs = Object.entries(query).map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&");
  const r = await http.fetch("https://data-tools.prd.arrays.org/api/v1/" + path + "?" + qs, {
    headers: { Authorization: "Bearer " + jwt },
  });
  if (!r.ok) throw new Error("Arrays HTTP " + r.status);
  return r.json();
});

const strategy = defineStrategy({
  name: "btc-call-hold",
  revision: "1",
  universe: [CALL],
  execution: { [CALL]: "5m" }, // options: 5m or longer; the default 1d fills only at 00:00 UTC
  trigger: { kind: "bar", instrument: CALL, interval: "5m" },
  state: { initial: { attempted: false } },
  decide: (ctx) => {
    if (!ctx.state.attempted) {
      return {
        kind: "decided",
        commands: [market(CALL, "buy", qty(0.5))], // half a contract = 0.5 BTC of exposure
        state: { attempted: true }, // an order was sent; nothing is held yet
        reason: "buy half a contract",
      };
    }
    // What is held comes from the account, not from having sent an order: the order can wait
    // for a quote and fill later, fill in part, or be rejected. Never assume it filled.
    const held = ctx.account.positions.find((p) => p.instrument === CALL)?.qty ?? 0;
    const open = ctx.account.openOrders.some((o) => o.instrument === CALL);
    const reason = open
      ? "order still open, " + held + " filled so far"
      : held > 0
        ? "holding " + held
        : "no position and no open order: rejected or canceled, not retried";
    return { kind: "decided", commands: [], reason };
  },
});

(async () => {
  const r = await run({
    strategy,
    // A recorded window. `from` must be in the past and not before 2026-12-17 03:45 UTC.
    range: { from: "2026-12-17T04:00:00Z", to: "2026-12-17T05:00:00Z" },
    sim: { initialCash: 10_000, baseCurrency: "USD" },
    optionProvider,
  });
  if (r.status !== "complete") return r;
  const events = r.records.orderEvents;
  const signed = (e) => (e.side === "buy" ? e.qty : -e.qty);
  const fills = events.filter((e) => e.kind.startsWith("filled"));
  const settled = events.filter((e) => e.kind === "settled");
  return {
    // Executed quantity, from fills only: a placed or blocked order is not a position.
    filledQty: fills.reduce((sum, e) => sum + signed(e), 0),
    // Held when the window ends: fills less what settled at expiry.
    heldAtEnd: [...fills, ...settled].reduce((sum, e) => sum + signed(e), 0),
    fills,
    blockedOrCanceled: events.filter((e) => ["blocked", "canceled", "expired"].includes(e.kind)),
    notAccepted: r.records.decisions
      .flatMap((d) => d.outcomes.map((o) => ({ at: d.at, ...o })))
      .filter((o) => o.status !== "accepted"),
    settled,
    lastSample: r.records.samples.at(-1) ?? null, // null when the window is too short for one
    gaps: r.gaps.slice(0, 20),
  };
})();
```

The result separates what happened to the order. Read all of it before saying anything was
bought:

- `fills` and `filledQty`: what was executed, with time, quantity and price. A market order can
  fill late (blocked at 04:05 for a missing ask, filled at 04:15), in part (cash covers less
  than the quantity), or never. `heldAtEnd` is the position when the window ends: the fills
  less what was settled at expiry. State the position from these two, not from a decision's
  `reason`: a reason is written before that activation's orders execute, so the last one can
  say "order still open" for an order that fills at that same instant.
- `blockedOrCanceled`: an order that waited or ended without (fully) filling, with its reason
  (`no_quote`, `insufficient_funds`, `instrument_expired`).
- `notAccepted`: commands the engine rejected or cut when they were sent, with their issue
  codes (`below_lot`, `instrument_expired`, `no_price`). A rejected command places no order and
  has no order event.

In `decide`, read what is held from `ctx.account.positions` and what is still working from
`ctx.account.openOrders`. Never keep a flag such as `bought` in `state` to mean a position:
state changes when the command is sent, not when it fills.

**Chart it.** An option has no OHLCV: Arrays records quote snapshots, not trades. On a strategy
dashboard, an option replaces the candlestick with a line of the mark in USD (`mark_price` ×
`index_price` from `/quotes`), with the fills as markers at their own time and price. A
snapshot the recorder missed stays a break in the line: do not build candles from marks,
interpolate, or carry the last value forward. The candlestick rule still holds for the other
symbols of the strategy, such as BTC spot or a perp
([Trading Strategy Playbook](design-playbook-trading-strategy.md)).

**Check the window yourself.** A `complete` run with empty `gaps` does not prove the options
had quotes over the whole range:

- A range that starts before a contract's first snapshot can complete without a gap: the
  contract has no price until then (`no_price`), and a bar trigger on it first fires when its
  first bar on the trigger's interval closes (the `5m` bar that opens at 03:45 closes, and
  fires, at 03:50). Set `range.from` at or after 2026-12-17 03:45 UTC and after the contract
  was listed, and read the time of the first fill. A `from` in the future is `bad_range`. A
  contract with no usable data for the window makes the run `failed`, or `invalid` with
  `instrument_no_data`.
- With the default `1d` execution interval a contract trades only at 00:00 UTC; a window whose
  snapshots are all off that grid can complete with no fills and no gaps. Set `execution` to
  `5m` (`1m` is `option_interval_unsupported`, also for an option used only as a trigger or
  input).
- A fill needs a quote on the order's side at that snapshot. A `blocked` event (`no_quote`)
  is not a fill: that order may fill at a later snapshot, stay open, or never fill. Match
  events by `orderId` to say what each order executed (time, quantity, price). What is still
  held is the contract's signed fills and `settled` events together: a settlement at expiry
  closes the position under its own `orderId`, without another fill.
- Before a longer backtest, read `/quotes` with `interval=5min` for each contract over the
  window, following `pagination.cursor` while `has_more` is true (a page is 1,000 rows by
  default; one contract has up to 288 a day). Check the first and last `timestamp`, and that
  `ask_price` (to buy) or `bid_price` (to sell) is present at the snapshots where the strategy
  trades. `1h` and `1d` return only the last snapshot of each hour or day: enough for a coarse
  survey, not for this check. `gaps` lists a snapshot the recorder missed at a bar's open
  (nothing fills there, the mark is the last recorded one) and a missing delivery price, not
  every hole.

For forward paper trading, use the same `sim` and `optionProvider` in a live strategy
([A Live Strategy as an Automation](#a-live-strategy-as-an-automation)) scheduled every 5 to 15
minutes. `universe` is static: a live strategy cannot pick up contracts as they list, and
editing `universe` replays the run from `start` (`rebuilt`). Keep expired contracts in it.

How options are simulated:

- **Size.** One contract is 1 BTC of exposure. Quantities are contracts: minimum 0.1, step 0.1
  under `market` rules (continuous under `ideal`). `ctx.account`, cash, fees and P&L are in USD;
  a position is valued at the mark. The BTC collateral of a real Deribit account is not
  modelled.
- **Bars.** `ctx.bars(option)` is the mark in USD (mark × index) on the execution interval,
  from Arrays' recorded snapshots, not from the bar relay. An option has no price before its
  first recorded snapshot (`no_price`).
- **Fills.** An order fills at the first snapshot on the execution interval at or after it is
  placed: **a buy at the ask, a sell at the bid**, nothing in between snapshots. `slippageBps`
  does not apply. With no quote on its side the order waits (`blocked`, `no_quote`); an `ioc`
  order is canceled. A limit or stop compares with its own side's quote (a buy with the ask).
  Fill events add `priceBtc` and `index` to the USD `price`.
- **Fees.** Deribit's schedule, on every fill: `min(0.0003 BTC × index, 12.5% × price)` per
  contract, plus `feeBps` if set. Under `market` rules a resting limit buy placed while flat or
  long reserves its premium plus the 12.5% cap and `feeBps`, and is rejected
  (`insufficient_funds`) without that much cash.
- **Shorts.** `market(option, "sell", qty(n))` from flat opens a short: it fills at the bid and
  the premium, less the fee, is added to cash; buying back fills at the ask. A short is a
  negative quantity valued at the mark. A spread is two orders, one per leg; there is no
  combined order and no requirement that a short be covered. Under `market` rules only the
  general rules for shorts apply: the premium received is held against that position (it does
  not fund other buys), and a new short is cut so gross position value at the mark stays within
  `sim.maxGrossLeverage` × equity (`blocked`, `leverage`, when nothing fits). A buy-back that
  free cash cannot pay in full is cut and, in an `allocate`, not retried: to close a spread
  with little cash, sell the long leg first or repeat the `allocate`. With equity below zero an
  `allocate` that names or holds an option accepts only zero weights (`bad_base`).
- **`allocate`.** A weight on an option is the position's value at the mark as a share of
  equity; a negative weight is a short of that value. Size comes from the mark, the fill from
  the ask or bid: with a wide spread a buy costs much more than its weight (a 10% weight at a
  100 USD mark and a 600 USD ask spends 60%, if cash allows). Check the spread in the chain, or
  order a quantity with a limit. A contract marked at zero cannot be sized by a nonzero weight
  (`no_price`); a weight of zero still orders a close and an order with a quantity is still
  placed, and both fill only when there is a quote on their side.
- **Expiry.** Options are European and settle in cash at 08:00 UTC on the expiry date. The run
  cancels the contract's open orders (`instrument_expired`) and settles the position at
  Deribit's delivery price `S`: `max(S − K, 0)` USD per contract for a call and `max(K − S, 0)`
  for a put. A long position receives the payoff, a short one pays it; both pay a delivery fee
  `min(0.00015 BTC × S, 12.5% × payoff)`, except options expiring on a day other than Friday,
  which pay none. The order event `settled` carries `qty` (positive), `price` (the payoff),
  `fee`, `deliveryPrice` and `side` (`sell` for a long, `buy` for a short). Later orders on the
  contract are rejected (`instrument_expired`). There is no automatic roll: trading the next
  contract is the strategy's decision.
- **Waiting for data.** Until Arrays has the delivery price of an expiry (normally within the
  hour after 08:00 UTC), a stored run stops just before it (`coverage` reason
  `awaiting_delivery_price`) and a backtest ends there and lists it in `gaps`. A stored run
  also waits at an option's last closed bar while newer snapshots have not arrived, without the
  7-day limit of other instruments.

## Testing

`testing` runs a strategy without network access:

```javascript
const { testing, run, defineStrategy, allocate } = require("@alva/altra2");

// A 3-bar mean: the first valid row is index 2, so its lookback is 2.
const fn = (c) => c.map((_, i) => (i < 2 ? NaN : (c[i] + c[i - 1] + c[i - 2]) / 3));
const SPY = "US_SPOT_SPY_USD";
const strategy = defineStrategy({
  name: "spy-mean-test",
  universe: [SPY],
  features: { mean3: { from: "close", lookback: 2, fn } },
  trigger: { kind: "bar", instrument: SPY },
  decide: (ctx) => {
    const close = ctx.bars(SPY).last().close;
    const m = ctx.features(SPY).mean3.last();
    if (m === undefined) return { kind: "decided", commands: [], reason: "warm-up" };
    return { kind: "decided", commands: [allocate({ [SPY]: close > m ? 1 : 0 })] };
  },
});

(async () => {
  // Daily bars on the venue's real sessions: closes, or { o, h, l, c, v } rows.
  const spy = testing.daily(SPY, "2024-01-02", [470, 472, 471, 475, 478, 476, 480, 474]);
  const r = await run({
    strategy,
    range: { from: "2024-01-01", to: "2024-01-31" },
    data: testing.dataset([spy]),
  });
  if (r.status !== "complete") throw new Error(JSON.stringify(r));
  const values = [470, 472, 471, 475, 478, 476];
  await testing.assertCausal(fn, values); // rejects if fn looks ahead
  const ok = await testing.checkLookback(fn, values, 2); // smoke check only
  // testing.memoryStore() runs a stored run in memory: run({ strategy, start, until, now, store, data }).
  return { decisions: r.records.decisions.length, ok };
})();
```

With in-memory data, include enough history before `from` for features and inputs.

## Result Validity

Report with every result:

- Coverage and `gaps`, survivorship (no delisted history), corporate actions (prices are
  split-adjusted without dividends), and which conclusions they affect.
- Each Arrays endpoint used whose **Backtest** line says `with limits` or `partial`, the limit
  that applies, and the first usable cutoff when it shortened the range.
- Out-of-sample or walk-forward results, and the number of parameter trials and how the winner
  was chosen.
- Benchmark, return, volatility, maximum drawdown, trade count, turnover, fees and slippage.
  Benchmark prices are not in the outputs; fetch them separately.
- The fixed end date, rules mode and any rejected commands, `blocked` or `unfunded` events.

A high Sharpe ratio alone does not validate a strategy. Results are simulations under the
stated data and execution assumptions.

## Limitations

- No FX conversion: a portfolio mixing USD, HKD, KRW and CNY has equity and weights in mixed
  units. Keep one quote currency per strategy when the totals matter.
- Crypto spot and perpetual bars come from the relay's default exchange, whatever venue the
  code names.
- Deribit BTC options: simulation only, quotes from 2026-12-17 03:45 UTC on at five-minute
  snapshots, no margin or liquidation for short options (equity can go below zero), no Greeks
  or implied volatility in `ctx`, no spreads as one order, no ETH.
- No history for delisted tickers; A-share history starts in 2017. HK board lots are
  approximated as 1 share.
- Recursive features in stored runs are approximate (recomputed from `warmup`).
- Calls inside async functions are not recorded; replays make them again.

## Coming from v1

| v1 (`FeedAltra`, legacy) | altra2 |
| ------------------------ | ------ |
| `new FeedAltra(config, provider)` + `altra.run(end)` | `run({ strategy, range })`, or `run({ strategy, start, store })` live |
| `createArraysOhlcvProvider`, `registerOhlcv` | `universe`, `execution`, `inputs`; bars are fetched for you |
| `registerFeature({ inputConfig, fn })` | `features: { name: { from, lookback, history?, fn } }` |
| `registerRawData` with `observedAt` | `events` with `availableAt` |
| `trigger: { type: "events", expr: e.ohlcv(...) }` | `trigger: { kind: "bar", instrument }`, `schedule`, `cross`, `event`, `any` |
| `return { target, state }`, `target: null` | `return { kind: "decided", commands, state? }`, `commands: []` |
| one `allocate` or `orders` target per tick | any number of `allocate`, `market`, `limit`, `stop`, `cancel` |
| `Amount.quote(x)` / `Amount.base(n)` | `notional(x)` / `qty(n)` |
| `ctx.portfolio`, `ctx.data`, `ctx.tick` | `ctx.account`, `ctx.bars()` / `ctx.features()`, `ctx.now` |
| `setAgentStrategy` | an async `decide`, or model answers passed in as events |
| `signal/targets`, `sim/*`, `perf/*` | `signal/targets` (same shape) plus generation-scoped `decisions`, `order_events`, `equity` |

Trading pairs are the same canonical codes in both versions.
