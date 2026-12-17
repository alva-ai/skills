# fix(alva): the Deribit BTC option examples follow the section's own rules

Requested by Yumin on 2026-12-17, from Stumble's review of the merged sync
alva-ai/sdk-monorepo#823 (`@alva/skill` v1.59.0). Follow-up to
`2026-12-17-altra2-deribit-btc-options.md`. The Slim Skill carries the same change
(alva-ai/sdk-monorepo, `docs/changelogs/2026-12-17-slim-option-examples-follow-rules.md`).
Implementation: Claude Code. Independent review: Codex.

## 1. Problem

The prose of the section is right, but its copyable examples did not follow it, and an Agent
copies code. Three P2 findings:

1. The text says to pick a contract as of the historical decision time, while the chain example
   computed its expiry window from `Date.now()` and passed no `as_of`: look-ahead when copied
   into a backtest.
2. The run example set `state.bought = true` when it sent the order and reported
   `orderEvents` without the rejected commands. An order can be blocked at 04:05 for a missing
   quote and fill only at 04:15, fill in part, never fill, or be rejected when sent; rejected
   commands are in `decisions[].outcomes`, not in `orderEvents`.
3. The section says options have quote snapshots, while the trading-strategy dashboard spec
   requires an OHLCV candlestick for every traded symbol.

## 2. Behavior

- B1 The chain example passes `as_of` (the start of the backtest in the run example) and
  computes the expiry window from the same instant. The text says to use the current time only
  for a strategy that starts now.
- B2 The run example keeps `attempted` in state (an order was sent), reads what is held from
  `ctx.account.positions` and what is still open from `ctx.account.openOrders`, sends the order
  once, and returns `filledQty` and `fills` (from fill events only), `blockedOrCanceled`,
  `heldAtEnd` (fills less what settled at expiry), `notAccepted` (rejected or cut commands with
  their issue codes), `settled`, the last sample (`null` in a window too short for one) and
  gaps. A paragraph after it says how to read each, and that a decision's `reason` is written
  before that activation's orders execute, so it is not the place to read a position from.
  The window checklist now says what is held is the signed fills and `settled` events together
  (it said to report a position only from fill events, which keeps an expired position).
- B3 "Chart it": an option has no OHLCV; chart the USD mark as a line with fill markers, keep a
  missed snapshot as a break, never build candles from marks. The dashboard spec's candlestick
  rule gets an "Options exception" pointing here.

## 3. Audit of the section's examples

The section has two code blocks. Both were checked against every rule of the prose: as-of
selection, USD conversion with the row's `index_price`, an empty side stays empty, `execution`
of five minutes, a USD account and an option provider, a fixed recorded window, position
reported from fills. No other example in `altra-trading.md` names an option.

## 4. Tests

- `evals/alva-skill-docs/option-examples.test.mjs` (new, in CI) runs both examples as printed.
  The chain example runs with a clock that throws, and must ask for `as_of` equal to the start
  of the run example's window. The run example runs against a scripted stand-in for
  `@alva/altra2` (this public repository cannot load the engine) in seven cases: fill at the
  first snapshot, blocked at 04:05 and filled at 04:15, never quoted, partial fill for lack of
  cash, blocked until the last snapshot and filled at 05:00, rejected when sent (these six as
  observed on altra2 1.6.2, with its event fields), and filled then settled at expiry (from the
  engine's event definition; no contract expires in the recorded window). In each the order is
  sent once and the report matches the fills. The stand-in checks the example's reporting, not
  the engine's admission rules. On the v1.59.0 text all ten tests fail.
- The same examples run on the real engine with scripted Arrays responses in
  alva-ai/sdk-monorepo (`skills/alpi-slim-skill/test/deribit-option-examples.test.mjs`); that
  test was run locally against this file too (`ALVA_OPTION_DOC_SCRIPT`), 9 of 9, including a real
  settlement at expiry (payoff 1,200, fee 4.59, `heldAtEnd` 0).
- `cases.json`: eight more required strings in the section and the dashboard exception.
- Stumble's review of this PR (P2): the chain example is pasted into the single-quoted
  `alva run --code '...'` command of `data-skills.md`, and an apostrophe in one of its comments
  ended the shell string. The comment has no apostrophe now, and a tenth test assembles that
  command from the two documents, checks it with `bash -n`, and runs the program against a fake
  runtime (it asks the chain route with `as_of`). With the apostrophe back the test fails.

## 5. Verification

- `skill-doc-eval.mjs`: 2,259 checks, none failed. `option-examples.test.mjs`: 10 of 10.
- Live, as printed, on STG with the installed `@alva/altra2` 1.6.2 and production Arrays
  (2026-12-17): the run example returns `filledQty` and `heldAtEnd` 0.5, one fill at 04:05 UTC at
  31.544268 USD, fee 1.97151675, nothing blocked, nothing rejected, `lastSample` null, no gaps.
  The assembled `alva run --code` command with the chain example reported 22 matches of the
  04:00:00 UTC snapshot and displayed the first 20 (the template's preview limit).

## 6. Release

Next skill version after v1.59.0; needs nothing new on PRD (`@alva/altra2` 1.6.2 is live).
