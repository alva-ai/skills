# docs(alva): put the backtest data rule where the agent starts reading

Follow-up to #779 and #781.

## Problem

One NVDA earnings backtest on STG with skill v1.63.1 ran three times. Two runs stopped early
because the model service was busy, and neither had read a Backtest line:

- They read the first 180 and the first 100 lines of `altra-trading.md`; its pointer to the rule
  is near line 300.
- One opened `data-skills.md` at recipe 1, below "Data For A Backtest", and called
  `sec-earnings-release` without `time_type`.

The third run read both lines, but by its own account sent two of three `stocks-kline` requests
without `time_type`.

## Change

- `altra-trading.md`: the introduction says to read the rule before the first Arrays request and
  to send the named time parameters on every request.
- `data-skills.md`: recipes 1 and 3 open with the same reminder and the two parameters.
- `cases.json`: `target.backtest-data` checks the three places.
