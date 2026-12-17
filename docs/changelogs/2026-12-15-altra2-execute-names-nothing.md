# docs(alva): a live strategy's `execute` names nothing; the trading key names the account

- `@alva/altra2` 1.5.2 (alva-ai/sdk-monorepo#786) makes `execute.account` and
  `execute.key` optional: a run trades the task's one key and that key's one
  account, and lists the choices when there are several. 1.5.0/1.5.1 also could
  not run live in Jagent (WebCrypto in an SDK module).
- `skills/alva/references/altra-trading.md`: the example passes `execute: {}`;
  the "user signs the key" bullet says when to name `key` or `account`, and that
  `account` is the TradingAccount ID (`trading_account_…`), not the web app's
  alxd id.
- Release after 1.5.2 is on STG.
