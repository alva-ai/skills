# Trading — extras not in CLI help

Run `alva trading --help` first for subcommands, flags, and examples.
This file covers only details the help text omits.

## Exchange ↔ symbol naming

No suffix on `exchange` = perpetuals, `_spot` = spot. Symbols mirror the
exchange field. Mismatching symbol type to account exchange errors.

| `exchange`     | Market      | Symbol format                    |
| -------------- | ----------- | -------------------------------- |
| `binance`      | Perp        | `BINANCE_PERP_BTC_USDT`          |
| `binance_spot` | Spot        | `BINANCE_SPOT_BTC_USDT`          |
| `okx`          | Unified     | `OKX_PERP_*` / `OKX_SPOT_*`      |
| `hyperliquid`  | Unified     | `HYPERLIQUID_PERP_*` / `_SPOT_*` |
| `alpaca` / `ibkr` / `robinhood` | US Equities | `XNAS_SPOT_AAPL_USD` / `XNYS_SPOT_*` / `XASE_SPOT_*` |

Crypto symbols are canonical Arrays identities, not exchange aliases. Resolve
them with `alva trading-pairs search` and then verify the selected complete pair
with `alva trading-pairs resolve --pair <tradingPair> --json`. Use the returned
`tradingPair` unchanged; lowercase variants and `BINANCE_FUTURES_BTC_USDT` are
invalid inputs.

US equities are the exception. `trading-pairs` and altra2 name a stock
`US_SPOT_<TICKER>_USD`, but `trading execute` accepts only a listing-venue
prefix: `XNAS_SPOT_<TICKER>_USD`, `XNYS_SPOT_<TICKER>_USD` or
`XASE_SPOT_<TICKER>_USD`. All three route to the account's configured equity
broker (ibkr, alpaca or robinhood) and trade the plain ticker, so take the
ticker from the resolved `US_SPOT_<TICKER>_USD` pair and send
`XNAS_SPOT_<TICKER>_USD`. A `US_SPOT_*` or `US_ETF_*` symbol fails in
`trading execute`.

## `--instruction` JSON for `alva trading execute`

`alva trading execute --account-id <BrokerAccount ID> --instruction '<json>'`
takes one `/api/v2` `OrderInstruction` object (`--signal` is refused; the CLI
names `--instruction`). `type` is one of:

- **`ALLOCATE`** — target portfolio weights in `weights[]` of
  `{symbol, weight}`; `weight` is a decimal string. `"0"` closes the
  position; `"0.5"` sets it to 50% of equity.
- **`ORDERS`** — explicit market orders: `orders[]` of
  `{symbol, side: "BUY"|"SELL", amount: {type, value}}`, `amount.type` one of
  `BASE`, `QUOTE`, `PERCENT_OF_CASH`, `PERCENT_OF_POSITION`,
  `PERCENT_OF_EQUITY`.
- **`PREDICT`** — prediction market orders (Polymarket only) in
  `predictions[]`.

An optional `reason` string records why. Pass `--idempotency-key <key>` on a
live execute and reuse the same key on a retry.

```bash
# Allocate 10% to BTC perp on a binance account (dry run)
alva trading execute \
  --account-id <BrokerAccount ID> \
  --instruction '{"type":"ALLOCATE","weights":[{"symbol":"BINANCE_PERP_BTC_USDT","weight":"0.1"}]}' \
  --dry-run
```

A subscribed feed's signal `date` is **Unix milliseconds**, the unit Feed
records use. A live signal whose `date` is not newer than the account's last
processed signal is skipped silently, so a seconds value after a milliseconds
one never executes.

## Operational rules

- **Always dry-run first.** Show simulated orders and confirm before
  re-running without `--dry-run`. For a consented auto-trading Schedule
  occurrence or legacy Channel Loop tick, recorded consent per the [Agent Schedule](../agent-schedules.md#auto-trading-consent)
  rule stands in for this per-order confirmation.
- **One active subscription per account.** `alva trading subscribe`
  fails until you `unsubscribe` the existing one.
- **Never pass `--execute-latest`.** Inside an Alva run the CLI refuses it
  before sending. Subscribe without it (`--signal-source-id` is the feed's
  Automation ID); the subscription then places no initial orders and trades
  from the next signal. If the user also wants the feed's latest signal
  executed now, they do it in the Alva App.
- **Subscribing a live account bypasses per-order confirmation** — every
  later signal trades automatically. Default to a paper account; subscribe a
  live account only with the user's explicit consent to auto-trade it.
