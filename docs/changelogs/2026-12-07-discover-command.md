# Endpoint discovery through `alva data-skills discover` (v1.50.0)

## 1. Request and problem

Leo's goal: Alva fetches Arrays data faster. In PRD test turns on v1.47.0
(gpt-6.2-sol, 2026-12-04) the agent read the Endpoint discovery section and
still browsed `alva data-skills list` → `summary` → `endpoint`; first data
took 18–25 s. A one-line command is what the agent uses; the ~35-line
`alva run --code` discovery script was not.

## 2. Behavior

B1: Endpoint discovery is `alva data-skills discover "<query>"` with optional
`--context "<text>"` (Toolkit CLI 1.2.0, toolkit-ts #243). It returns
`MATCH: <skill>/<file>, ...` with each endpoint document and each skill's
shared rules, or `NEEDS_CLARIFICATION` / `NO_MATCH` / `UNSUPPORTED`.
B2: The result rules are unchanged: MATCH → write the call with Calling
Arrays and do not also read the catalog; NEEDS_CLARIFICATION → ask or
restate once, then the catalog; NO_MATCH / UNSUPPORTED → confirm in the
catalog before saying the data is missing.
B3: Error rules key on the command's messages. The command renews the
Arrays token and retries once on its own, so `Arrays HTTP 401` or
`ARRAYS_JWT unavailable` is a credential failure to report, with no second
refresh, as is an Alva platform error printed while it renews the token;
`search.md` keeps the manual refresh for data calls only. A 400 means
checking both the query and `--context`. 402/403 and 429 keep their rules;
502/503, `Arrays request failed without a response`,
`Unexpected endpoint-docs response` or unfitting documents use the catalog.
B4: The Calling Arrays script refuses a `path` that is not a string starting with
`/api/v1/` before reading `ARRAYS_JWT`, so a path missing its leading `/`
cannot send the JWT to another host (same guard as sdk-monorepo #651).

## 3. Design and risks

The endpoint-docs call, its response checks and the credential handling
move into the CLI, where toolkit-ts #243 tests them (the JWT stays in Jagent;
only documents return). The skill's discovery script tests and the three
mutations on its checks are removed; the eval needles follow the new text.
`data-skills.md` shrinks from 36,870 to 35,389 characters.

Risk: the command exists only from Toolkit CLI 1.2.0. This release must pin
CLI ≥ 1.2.0 (sdk-monorepo `skills/skill/cli.json`) before it reaches a
sandbox. PRD additionally waits for alva-gateway #1586 and alva-backend
#4146 on PRD, which CLI 1.2.0's `thesis sources` needs (toolkit-ts #245).

## 4. Verification

Eval 150/150 (2084 checks), mutation smoke 233/233, eval tests 19/19.
The command on PRD (built CLI, test account): "NVDA insider sales over the
last 90 days" → MATCH insider-transactions in 1.9–2.7 s; "VIX latest level"
→ MATCH macro-index-real-time; "weather forecast for Paris tomorrow" →
NO_MATCH; "yields" → NEEDS_CLARIFICATION.
