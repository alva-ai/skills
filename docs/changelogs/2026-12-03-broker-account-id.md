# fix(alva): name the broker account with `--account-id`; `trading execute --instruction` (v1.43.0)

## Background

`docs/changelogs/2026-12-02-toolkit-1-1-cli.md` ("Found, not in this
change") left two Toolkit 1.0 changes untaught, expecting the refusal to name
the replacement:

- `references/api/broker.md`: `--account <trex account id>`. The gateway
  refuses an argv `--account` (D31), but Toolkit 1.1.0 printed it as
  `{"code":"network","message":"invalid request body"}`, exit 2.
- `references/api/trading.md`: `alva trading execute --signal`. 1.0+ takes
  `--instruction` (an `/api/v2` `OrderInstruction`) and refuses `--signal`.

On PRD after v1.42.0 (infra-gitops#15379) agents followed broker.md and
retried `alva broker … --account …` and `alva broker accounts` (2026-12-02
14:51–14:59Z QA Alpaca paper orders; 21:15Z a user's scheduled IBKR
refresh), every call refused.

## Change

- broker.md: the account is `--account-id <BrokerAccount ID>` from
  `alva trading accounts`, never `--account`; `alva broker accounts`,
  `--account` and an intent `account` are refused (`rejected`, exit 1) — fix,
  don't retry.
- trading.md: the `--instruction` `OrderInstruction` (`ALLOCATE`, `ORDERS`,
  `PREDICT`; decimal strings; upper-case sides and amount types),
  `--idempotency-key`, and the example; the millisecond `date` rule stays
  for subscribed feed signals.
- Evals: `target.runtime-contract-alignment` checks the new lines and
  excludes `--account <trex account id>` and the `--signal` schema.
- Version v1.43.0 (also releases #721, merged after v1.42.0).

## Release

1. Toolkit 1.1.1 (alva-ai/toolkit-ts#239: refusals name `--account-id`,
   400 `invalidParams` surfaced, `describe` in the `--account-id` grammar)
   pinned in sdk-monorepo first.
2. GitHub Release `v1.43.0`; sdk-monorepo `alva-skill-sync -f tag=v1.43.0`
   pinning `@alva/toolkit-cli` 1.1.1.
3. infra-gitops `CUBESANDBOX_SKILL_RELEASE` STG, then PRD.
