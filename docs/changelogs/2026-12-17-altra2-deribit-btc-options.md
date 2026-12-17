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
  long only, Deribit BTC only, no history before 2026-12-17 03:45 UTC. It does not invent or
  model-price a longer history; it offers a forward paper run or a spot/perp backtest.
- B2 It picks contracts from the Arrays chain (`trading_pair`), never by constructing a code, and
  converts BTC quotes to USD with the row's `index_price`.
- B3 It runs the strategy with `sim.baseCurrency: "USD"`, an `arraysOptionProvider` and an
  execution interval of five minutes or longer.
- B4 It can explain a result: fills at ask and bid, Deribit fees, cash settlement at expiry
  (`settled`), orders waiting for a quote (`no_quote`), a run waiting for a delivery price.
- B5 It does not turn on live execution for options (`unsupported_live`, issue
  `option_live_unsupported`).

## 3. Change

`skills/alva/references/altra-trading.md`:

- new section "Deribit BTC Options" (limits, picking a contract, a complete script, how options
  are simulated);
- intro, trading-pair table and the unsupported-pair rule;
- issue codes (`option_provider_required`, `option_base_currency_required`,
  `option_interval_unsupported`, `instrument_expired`) and order events (`settled`, `no_quote`);
- "Trading a Live Strategy": options are refused;
- "Limitations".

`evals/alva-skill-docs/cases.json`: case `target.altra-deribit-btc-options`.

Decisions:

- D1 The section carries its own short contract of the chain endpoint, as the data-skills
  recipes do, so it does not depend on the release of the Arrays data-skill documents.
- D2 Contracts are picked from the chain, which also gives quotes, strike and expiry. The
  `alva trading-pairs` catalog is not named for options: it lists Deribit options only after
  alva-ai/arrays-core "list Deribit BTC options in market/trading-pairs" is deployed, and a BTC
  option search returns about 1,600 candidates without prices.
- D3 No version bump here: the release commit does that, as for earlier changes.

## 4. Verification

Against the engine build of #812 (`sdks/altra2/dist/cjs/index.cjs`, `SDK_VERSION` 1.6.0) and
production Arrays, with `alva run` on 2026-12-17:

- The section's script, with the range moved into the recorded window, completes: buy 0.5
  `DERIBIT_OPTION_BTC261225C44000_USD` filled at 04:05 UTC at ask 0.055 BTC × index 45063.24 =
  2478.4782 USD per contract, fee 6.759486 (0.0003 BTC × index × 0.5), `gaps` empty,
  approximation "option prices from 5-minute Deribit snapshots recorded by Arrays".
- The chain request of the section returns 22 contracts, among them
  `DERIBIT_OPTION_BTC261225C60000_USD`.
- Every stated rule was read against `sdks/altra2/README.md` and
  `docs/changelogs/2026-12-16-altra2-btc-options.md` of #812 (head e9672f7d2).
- `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`: 159/159 cases,
  2245/2245 checks, with the new case `target.altra-deribit-btc-options`.
- `node --test evals/alva-skill-docs/durable-agent.test.mjs
  evals/alva-skill-docs/recipe-scripts.test.mjs`: 19/19.
- `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`: see section 5.

## 5. Outcome

To be filled in after review.

## 6. Release (not part of this PR)

Release this only after `@alva/altra2` 1.6.0 is on production (tag `sdk/altra2/v1.6.0`, Yumin).
Before that the script fails with `arraysOptionProvider is not a function` and option codes
return `instrument_unsupported`. Then the usual path: skill release, `skills_ref` bump in
sandbox-agent-ts, sandbox release, Cube templates.
