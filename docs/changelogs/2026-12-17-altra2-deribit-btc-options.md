# docs(alva): altra2 paper-trades Deribit BTC options

Requested by Yumin on 2026-12-17. Primary record for the skill documents of this feature; the
Slim Skill (alva-ai/sdk-monorepo, `docs/changelogs/2026-12-17-slim-altra2-btc-options.md`)
carries the same content. The feature is alva-ai/sdk-monorepo#812 (`@alva/altra2` 1.6.0); the
data is alva-ai/arrays-core#205 (merged 3cf81d6, live on production since 2026-12-17 03:45 UTC).
Implementation: Claude Code. Independent review: Codex.

## 1. Background and current state

- `references/altra-trading.md` (v1.58.0) says an option "is a real trading pair that altra2
  does not trade". With altra2 1.6.0 a strategy can buy and sell Deribit's BTC-settled BTC
  options in simulation.
- Nothing in the skill tells the Agent where option quotes come from. Arrays now serves
  `GET /api/v1/crypto/options/{contracts,chain,quotes,delivery-prices}`; the Arrays data-skill
  documents for them are a separate change (alva-ai/arrays-skills) and are not released yet.
- `symbol=BTC` in the stock-options data skill and `alva trading-pairs search --symbol BTC
  --instrument-type option` return the options of a US ETF with the ticker BTC, not bitcoin
  options.
- Option quotes exist only from 2026-12-17 03:45 UTC, when Arrays began recording. Deribit
  publishes no historical quotes.

## 2. Behavior

- B1 Asked for a bitcoin options strategy, the Agent states the limits first: simulation only,
  short options without margin or liquidation (equity can go below zero; not a result a real
  account could reach), Deribit BTC only, no history before 2026-12-17 03:45 UTC. It does not
  invent or model-price a longer history; it offers a forward paper run or a spot/perp backtest.
- B2 It picks contracts from the Arrays chain (`trading_pair`), never by constructing a code, and
  converts BTC quotes to USD with the row's `index_price`. For a backtest it reads the chain as
  of the decision time (`as_of`), not today's. It does not take an empty filtered chain for a
  recording gap.
- B3 It runs the strategy with `sim.baseCurrency: "USD"`, an `arraysOptionProvider` and an
  execution interval of five minutes or longer.
- B4 It can explain a result: fills at ask and bid, Deribit fees, shorts and their general
  limits, cash settlement at expiry (`settled`), orders waiting for a quote (`no_quote`), a run
  waiting for a delivery price.
- B6 It checks the window itself: a `complete` run with empty `gaps` is not proof of quotes over
  the whole range (a range starting before the first snapshot can complete; the default daily
  interval trades only at 00:00 UTC; an order without a quote on its side waits and may never
  fill). It reports positions only from fill events, and checks the five-minute `/quotes`
  rows, with paging; hourly rows are only the last snapshot of each hour.
- B5 It does not turn on live execution for options (`unsupported_live`, issue
  `option_live_unsupported`).

## 3. Change

`skills/alva/references/altra-trading.md`:

- new section "Deribit BTC Options" (limits, picking a contract, a complete script, how options
  are simulated);
- intro, trading-pair table, the unsupported-pair rule, and the exception of these options from
  the `alva trading-pairs` lookup and the OHLCV smoke check;
- issue codes (`option_provider_required`, `option_base_currency_required`,
  `option_interval_unsupported`, `instrument_expired`) and order events (`settled`, `no_quote`);
- "Trading a Live Strategy": options are refused;
- "Limitations".

`evals/alva-skill-docs/cases.json`: case `target.altra-deribit-btc-options`.

Decisions:

- D1 The section carries its own short contract of the chain endpoint, as the data-skills
  recipes do, so it does not depend on the release of the Arrays data-skill documents.
- D2 Contracts are picked from the chain, which also gives quotes, strike and expiry, and can be
  read as of a past instant. The `alva trading-pairs` catalog is not used for options: its
  ticker search lists Deribit options only after alva-ai/arrays-core "list Deribit BTC options
  in market/trading-pairs" is deployed, lists only active contracts, without prices, and its
  exact lookup (`resolve --pair`) reads a static index that has no option contracts.
- D4 Short selling follows the engine as it is at #812 head 3f27b30c (Yumin's decision of
  2026-12-17 recorded there as D7: shorts allowed, no margin model). The first draft of this
  document said "long only", which was the engine before that decision.
- D5 The example runs over a fixed recorded window (2026-12-17 04:00–05:00 UTC), so it works
  whenever it is copied; a range starting in the future is `bad_range`.
- D3 No version bump here: the release commit does that, as for earlier changes.

## 4. Verification

Against the engine build of #812 at head 3f27b30c (`sdks/altra2/dist/cjs/index.cjs` of the
engine worktree, clean at that commit; `SDK_VERSION` 1.6.0) and production Arrays, with
`alva run` on 2026-12-17. The only substitution is `require("@alva/altra2")` → that build.

- The section's script exactly as printed: `complete`, buy 0.5
  `DERIBIT_OPTION_BTC261225C60000_USD` filled at 04:05 UTC at ask 0.0007 BTC × index 45063.24 =
  31.544268 USD per contract, fee 1.97151675 (the 12.5% cap), `gaps` empty.
- A put spread with the same script (buy 0.5 of the 45,000 put, sell 0.5 of the 40,000 put from
  flat): both legs filled at 04:05 UTC, the buy at ask 0.04 BTC (1802.5296 USD), the sale at bid
  0.011 BTC (495.69564 USD), fee 6.759486 each (0.0003 BTC × index × 0.5).
- Arrays, read on production: an empty filtered chain (`strike_min=1&strike_max=2`) is `200`
  with `data: []`; `delivery-prices` without `start_time` and `end_time` is
  `400 VALIDATION_ERROR`.
- Every stated rule was read against `sdks/altra2/README.md` ("Deribit BTC options") and
  `docs/changelogs/2026-12-16-altra2-btc-options.md` of #812 at 3f27b30c. Not run here, taken
  from the engine's README and the reviewer's fixture runs: the spread example of `allocate`
  cost, behavior with equity below zero, a range starting before the first snapshot.
- `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`: 159/159 cases,
  2249/2249 checks, with the new case `target.altra-deribit-btc-options`.
- `node --test evals/alva-skill-docs/durable-agent.test.mjs
  evals/alva-skill-docs/recipe-scripts.test.mjs`: 19/19.
- `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`: 256/256 mutations
  failed as expected (run on the first draft; the mutations do not touch this section).

## 5. Outcome

Independent review by Codex (GPT-6.3-Astra, xhigh), Forge session
d88c5a0b-5ed2-4590-ba14-bd5143fec8d6, a dedicated child of the author session
7df5fd5b-83bd-416c-ae94-a5d3d3e8ec59 on the same VM (creation receipt saved, `treeParentId`
verified). Four rounds over the four related changes (arrays-core, arrays-skills, alva-ai/skills,
sdk-monorepo Slim); reports' sha256 prefixes: 13d256047ec76d23, dd9157983a64194b,
66bd24d682025d13, c8747d5dc204eb83.

Findings on this change, all fixed: the engine had changed to allow short options (R1-01,
blocker); selection from today's chain as look-ahead and the generic lookup rule (R1-04); empty
chains (R1-05); the example window and what `gaps` proves (R1-06, R2-01, R2-02, R3-02);
simulator details (R1-08, R2-03); a blocked order is not a fill (R3-01).

Round 4: `VERDICT: ACCEPT` of c7edbc71c15b277f8fb2e128fad65220bf823d3b, no open finding. Later commits change only this
record.

## 6. Release (not part of this PR)

Release this only after `@alva/altra2` 1.6.0 is on production (tag `sdk/altra2/v1.6.0`, Yumin).
Before that the script fails with `arraysOptionProvider is not a function` and option codes
return `instrument_unsupported`. Then the usual path: skill release, `skills_ref` bump in
sandbox-agent-ts, sandbox release, Cube templates.
