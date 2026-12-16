# feat(alva): publish directly when confirming a preview with exact overrides

Primary record. Companion changes: `alva-ai/sandbox-agent-ts` (`config/profiles/CHANNEL.md`) and `alva-ai/sdk-monorepo` (`skills/alpi-slim-skill/references/thesis.md`, `skills/_cn/alpi-slim-skill/references/thesis.md`).

## 1. Background

After `2026-11-25-thesis-write-needs-confirmed-preview.md` tightened publication rules so every Thesis write requires confirming an earlier full preview, two sentences in `skills/alva/references/thesis.md` still forced a second full preview even when the author had already reviewed the full preview and explicitly asked to publish with a small, deterministic adjustment (for example "变成没有方向，发布" or a verbatim wording fix):

- Directions: unconditionally instructed `use that direction for the ticker and preview again`.
- Confirmation: `Any change to the body, visibility, assets, stances, the return setting, or Signals voids the confirmation: show the new preview.`

## 2. Behavior

Keep the core rule unchanged: a Thesis is written only in a turn confirming an earlier full preview, and a turn never publishes text it is showing for the first time.

Add one narrow exception:

- **Direct publish without a second preview:** when a publish reply to an earlier full Create or Update publication preview also specifies exact, unambiguous changes from a closed list—a listed ticker's direction, removing a listed ticker, visibility, Signal filters on Create, explicit valid position weights, or a verbatim wording swap/deletion supplied word for word by the author—apply them and publish directly, then state the applied change in one short phrase in the published reply (noting no return if clearing the last direction on a new Thesis makes it a research Thesis; onboarding turns still keep their verbatim completion sentence).
- **Still require a new preview:**
  - Any edit reply without an explicit publish instruction;
  - Rebalance proposals (modifying a proposal's weights or terms starts a normal Update preview) and an existing Thesis's separate `signal-preferences set` confirmation;
  - Any Agent-drafted or paraphrased text;
  - Adding any ticker absent from that preview or resolving a new ticker;
  - Changing the return setting (`--track-return`), or requesting a direction that cannot be stored under the Thesis's return state (for example, setting a direction on a research Thesis whose return is off);
  - Opening or reversing a long or short on an Update or Remix without explicit weights from the author, even for a single ticker: shares reset to equal and fully invested, so a 30% long with 70% cash, or a ticker listed with no direction and 100% cash, would become a 100% short (found in review of alva-ai/sdk-monorepo#802);
  - Otherwise implicitly changing other tickers' positions without explicit weights from the author;
  - Introducing a new conflict or error (such as a body stating the explicit opposite direction, weights over 100%, an archived Thesis or active-limit error, or unresolved Notes).

## 3. Changes

- `skills/alva/references/thesis.md`: updated Directions, Confirmation, Guided creation, Created Thesis preview, and Existing Thesis lifecycle with the direct-publish exception, its closed override list, and guardrails.
- `evals/alva-skill-docs/cases.json`: added `target.thesis-confirm-with-exact-override`.
- `evals/alva-skill-docs/mutation-smoke.mjs`: added 5 mutations covering the direct-publish exception, edit-without-publish guard, Agent-paraphrase/new-ticker/return-state guard, rebalance-proposal/signal-preferences exclusion, and implicit-reallocation guard.

## 4. Verification

- 2026-12-16, local (rebased onto `origin/main` `21d2491`):
  - `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`: 158/158 cases, 2227/2227 checks (100.00%).
  - `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`: 255/255 mutations caught.
  - `node --test evals/alva-skill-docs/durable-agent.test.mjs`: 5/5 pass.
- No live model turn was run.
