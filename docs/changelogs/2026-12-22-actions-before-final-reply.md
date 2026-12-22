# fix(alva): Thesis steps follow the actions-first call order

Local record. Primary: alva-ai/sandbox-agent-ts
`docs/changelogs/2026-12-22-actions-before-final-reply.md`
(https://github.com/alva-ai/sandbox-agent-ts/pull/528).

## 1. Problem

Text written before a tool call is folded away as progress, so `PresentActions`
now comes before the final reply. Three lines of `references/thesis.md` still
implied the old order or let folded text count as shown:

- "Then call `PresentActions`" after the bull and bear cases.
- `ShowMarketTopics`, "then end the turn without more prose".
- A body "already shown in full in this conversation" is not shown again. A
  draft written before the call was never seen by the user.

## 2. Behavior

- B1 The skill says what to offer; the tool description owns the call order.
- B2 Only a body shown in an earlier reply is referenced instead of shown.
- B3 After `ShowMarketTopics`, one short sentence follows.

## 3. Verification

- `skill-doc-eval.mjs`, `mutation-smoke.mjs` and `durable-agent.test.mjs`: see
  the pull request.

## 4. Remaining Work

- No version bump here; it ships with the next skill release.
