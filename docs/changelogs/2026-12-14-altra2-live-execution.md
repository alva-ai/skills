# docs(alva): live altra2 strategies trade through a trading key

Local record. Primary: alva-ai/mono-meta
`docs/changelogs/2026-12-13-trading-architecture-v2.md` (phase A, step 5);
B/F/D/R IDs refer to it. The feature is alva-ai/sdk-monorepo#763 (`@alva/altra2`
1.5.0, `run({ ..., execute })`).

## 1. Background and current state

- `references/altra-trading.md` says altra2 "never places real orders". With
  altra2 1.5.0 a stored run can trade one account through the trading key its
  Automation holds (D4).
- `references/api/trading.md` says the gateway derives alxd's request id from
  the whole body. Since alva-ai/alva-gateway#1670 the id comes from the
  Idempotency-Key alone. A changed body under the same key is therefore refused
  with `IDEMPOTENCY_KEY_REUSED` at any time, not only after the gateway's 1-hour
  marker expires. The old text described a hazard that no longer exists.

## 2. Behavior

- **Turning live execution on.** The Agent turns it on only when the user asks
  for it. The user signs the Automation's trading key in the web app (B2). The
  constraints are stated:
  - `allocate` only, long only, pairs quoted in USD (F7);
  - one strategy per key and account (R12);
  - paper accounts only until D25 lands;
  - runs must happen during the market session, or nothing is placed (F5), and
    repeat during it, since buys wait for sales that end after a run (F4).
- **Reading the result.** The Agent reads `execution.status` and reports
  `summary`. It does not retry by itself: `partial` and `failed` continue on the
  next run (D8, D9). On `refused` it tells the user (F1).
- **Trading keys.** `api/trading.md` lists the order `label`. It also tells the
  Agent never to place or cancel by hand on an account an altra2 strategy
  trades, and to stop a strategy by revoking its key.

## 3. Change

- `skills/alva/references/altra-trading.md`:
  - the intro says how a live strategy trades;
  - new section "Trading a Live Strategy".
- `skills/alva/references/api/trading.md`:
  - corrected retry note;
  - `label` added to the order fields;
  - new section "altra2 strategies on a trading key".

## 4. Verification

- `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`: no
  failed cases.
- `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`:
  250/250.
- `node --test evals/alva-skill-docs/durable-agent.test.mjs`: 5/5.

Final review and Occam (2026-12-14), against the final code of sdk-monorepo#763
and the current alxd and alva-gateway main:

- Every behavior the docs state was checked against the executor:
  - the statuses and what to do for each;
  - sales before buys;
  - rounds, the 5-round limit and the 10-minute reprice;
  - one strategy per key and account;
  - `refused` when there is no key.
- `IDEMPOTENCY_KEY_REUSED` is returned with 422 (alva-gateway
  `problem/reasons.go`), as the retry note says.
- Fixed: the rounds bullet said a short round gets another order "on a later
  run". A sale is followed within the same run's wait; only a buy waits for a
  later run.
- Occam: nothing to remove. Each added rule is one an Agent needs to schedule,
  read or stop a trading strategy.

## 5. Remaining

- Release this skill only after `@alva/altra2` 1.5.0 is published, so that the
  docs never describe an `execute` the runtime lacks.
- The `alva trading` CLI does not expose limit orders or labels yet (phase D).
