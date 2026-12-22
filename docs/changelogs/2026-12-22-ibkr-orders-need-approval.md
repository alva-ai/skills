# docs(alva): IBKR orders on a trading key are drafts the user approves

Related: alva-ai/alxd `docs/changelogs/2026-12-22-ibkr-review-and-approve-orders.md`.

## Problem

Trading keys can hold an IBKR account whose orders are drafted for the
account's owner to submit in IBKR. The skill did not say so: in the STG
acceptance the agent did not know `AWAITING_APPROVAL` or where the user
approves, and turned to the legacy `alva broker` path.

## Change

`references/api/trading.md`, new section "IBKR orders the user approves":
what `AWAITING_APPROVAL` means and what to tell the user, reading the order
once after approval instead of polling, one draft of the same terms at a
time, who can cancel when, what `error` says, no IBKR account on a scheduled
task's key, and no fallback to the legacy broker commands. The status list
names the new status.

## Verification

Text only. Commands, statuses and field names were checked against the live
STG API and alxd; the agent flow is checked again on STG after the skill is
published there.
