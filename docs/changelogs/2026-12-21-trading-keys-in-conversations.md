# docs(alva): trading keys also work in the user's own conversations

Primary record: mono-meta
`docs/changelogs/2026-12-20-conversational-trading.md` (design PR
alva-ai/mono-meta#1259). The relevant parts are D1, and D7 and D8 as revised
on 2026-12-21; §4.1 lists alva-ai/skills: "删掉'trading key 只能给定时任务用'，写对话与定时任务两种流程"
("drop 'trading keys are only for scheduled tasks'; describe both the
conversation and the scheduled-task flow").

This change was found in the review of the sandbox prompt PR
(alva-ai/sandbox-agent-ts#526). The matching Toolkit change is
alva-ai/toolkit-ts#275 (`alva trading keys --help`).

## 1. Problem

The Alva skill limits trading keys to scheduled tasks:

- `SKILL.md` item 4 says scheduled execution uses a trading key and to
  "never apply it to chat".
- `references/api/trading.md` says "Scheduled tasks running as their owner
  only. Chat sessions ... are refused".
- `references/agent-schedules.md` says only a scheduled task may use
  `alva trading keys`.

After the record, the user's own sandbox agent trades in the user's own
conversations (an Alva channel or an IM direct chat; never group chats) with
keys signed for "your Alva Agent". The skill now contradicts both the sandbox
prompt and the CLI help.

## 2. Behavior

- **`SKILL.md` item 4.** Interactive live orders keep the dry run and
  per-order confirmation; for an order on a trading key, the passkey
  signature is that confirmation. Trading keys work in a scheduled task
  running as its owner and in the user's own conversations (Alva channel and
  IM direct chats; never group chats). In a conversation, the agent asks for
  a key with `RequestTradingKey`. The commands are in
  `alva trading keys --help`. The consent exception in `agent-schedules.md`
  is still for scheduled execution only, and "never apply it to chat" stays.
  The routing row names trading keys in scheduled tasks and in the user's
  own conversations.
- **`references/api/trading.md`.**
  - The key may be signed for a scheduled task or for "your Alva Agent", and
    may manage holdings (v2 keys).
  - It works in both places. Group chats, steward turns, other runs and
    run-as tasks are refused with `TRADING_NOT_ALLOWED`.
  - A new "In a conversation" section describes the flow:
    1. Plan the trade, `keys list`, and preview every leg.
    2. If every leg passes, place sells first, then buys.
    3. Otherwise call `RequestTradingKey` for "your Alva Agent" with exactly
       the plan's accounts, cash and holdings and a short expiry, then end
       the turn.
    4. The user's next message resumes the flow.
       `describe --key-id <the card's key_id>` must show the key before any
       preview or place. `TRADING_KEY_NOT_FOUND` for the key the card named
       means it is not signed yet: place nothing and remind the user to sign
       the card already shown. `RequestTradingKey` makes a new key on every
       call, so it is called again only after that card's key expired (or
       for a different plan); otherwise two signed cards would be two keys
       (the rule of alva-ai/sandbox-agent-ts#526).
  - The passkey signature is the only confirmation. Never claim an order
    before `orders get` shows it.
  - Empty key lists, the `TRADING_KEY_NOT_FOUND` and `TRADING_NOT_ALLOWED`
    rows, `describe`'s `holdings[]`, and the prompt-injection boundary
    (what the user asked for in this conversation) cover conversations too.
- **`references/agent-schedules.md`.** A scheduled task uses
  `alva trading keys` only when it runs as its owner, and never shows an
  approval card. The user's own conversations use keys signed for "your
  Alva Agent".
- **Evals.**
  - `target.trading-keys` now covers the conversation rules.
  - The mutation `trading-keys-allowed-in-chat` became
    `trading-keys-allowed-in-group-chat`.
  - New mutations: a conversation that skips `describe` before placing, a
    typed confirmation instead of the passkey, and two that request an
    unsigned, unexpired card again (in the flow and in the refusal table).
    The case also excludes "ask again for the same key" anywhere in the
    skill.
  - `SKILL.md` stays at 240 lines, the size limit.

## 3. Verification

| Command | Result |
| --- | --- |
| `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva` | 159/159 cases; 1378/1378 checks |
| `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva` | 260/260 mutations failed as expected, including the five trading-key mutations above |
| `node --test` on `durable-agent`, `recipe-scripts` and `option-examples` | 29/29 tests |

## 4. Release

There is no version bump or release in this PR. The usual flow ships it:
version-bump PR, GitHub Release, sdk-monorepo `alva-skill-sync` (which also
updates the Slim Skill copy in `skills/skill/`), STG publish, then the
infra-gitops pin. Release it together with or after the Toolkit release that
carries alva-ai/toolkit-ts#275, because `--key-id` taking the card's `tk_…`
id comes with that release.
