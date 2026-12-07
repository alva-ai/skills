# feat(alva): shorter Thesis preview and publish, topics anywhere, start-step contexts

Local record. Primary: alva-backend
`docs/changelogs/2026-12-06-thesis-start-steps.md` (B/F/D/R IDs refer to it).

## 1. Background and current state

`skills/alva/references/thesis.md` at 6b1db50:

- The ordinary publication preview always shows Visibility and Signals, shows
  the Thesis return line when `askSwitch` is true, and ends with 发布这一版 /
  修改, plus 关闭收益并发布 when `askSwitch` is true. A created or updated Thesis
  also gets an `open_url` action.
- "Onboarding first Thesis" already uses the asset/direction line, 发布 /
  再改改 and a fixed one-sentence result, for onboarding turns only. Its
  "Market topics" rule keys on the card prompt "I picked this market topic
  for my first Thesis." and requires the two case buttons.
- "Quoted Thesis context" treats a Thesis quote as read-only; nothing names
  an Update target given by the server.
- No rule covers a typed request for hot topics; the agent answers in prose.

## 2. Behavior

- B8 (every creation and Update): body; one line with each asset and its
  direction; positions as today; Notes only when needed; Visibility and
  Signals only when not default (Visibility is shown as public whenever the
  Thesis carries images, which the image upload requires to be confirmed); no Thesis return line and no turn-off
  action; only 发布 / 再改改; the preview is 预览 for a new Thesis and 更新预览
  for an Update. When the user asks for no return, show a preview marked as
  not counting the return, say it cannot be turned on later, and publish
  with the return off only after confirmation. After publishing, one sentence
  and the Thesis card: no settings recap, no `open_url` action.
- B6/B7: in App and Web conversations, a request for hot topics calls
  `ShowMarketTopics` and ends the turn without more prose; when it shows none,
  ask what the user follows. A tapped topic card (new surface-neutral prompt,
  and the old onboarding prompt) is explained, then the user's view is asked
  for, then writing a Thesis is offered once they have one. Onboarding turns
  keep the two case buttons.
- B3/B4/B5: the server's start-step reminders (new Thesis; view on ticker X;
  Update of Thesis N at version V) are context for the user's message, which
  still decides: draft a new Thesis, ask for the missing reason on X, or run
  the Update flow on the named Thesis after reading it.

## 3. Decisions

D10 in the primary record. The onboarding section keeps only what differs
from the general rules (case buttons, its fixed result sentence). Doc
evaluation cases and mutation smoke follow every changed rule (R9).
