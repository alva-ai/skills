# Feedback — tell the Alva team

Run `alva feedback --help` first; it is the command contract. This file only
adds the guardrails the CLI cannot enforce.

Feedback has two paths. Pick by who raised it.

## User-initiated feedback

The user tells you to pass something to Alva ("give Alva feedback", "tell the
team", "report this", "反馈一下", "this is bad, let them know"), or says what
they dislike about Alva and asks you to send it. Any Alva product
experience counts: bugs, wrong or stale data, confusing or slow behavior,
missing settings, notifications, billing, and feature requests.

- The request is the consent. Do not ask "should I send this?" again.
- Do not investigate first. Submit what the user said, plus facts you
  already have from this conversation (what they tried, what Alva did, ids,
  times). Ask one question only when you cannot tell what the feedback is
  about.
- Use `--source user_reported`. Pick the closest `--category`; use `other` for
  product experience and feature requests. Set `--severity` from the user's
  impact: `high` when they are blocked or lost money or credits, `low` for
  suggestions, otherwise `medium`.
- Write `--summary` and `--details` in English for the team. Keep the user's
  own words in `--details`, quoted in their original language.
- After submitting, reply in the user's language in one or two sentences:
  what was sent and the returned `feedback_id` (for example "已转给 Alva 团队，
  编号 #56"). Then return to what they were doing. Do not promise a fix or a
  reply date.
- If the user keeps reporting the same problem, submit again and name the
  earlier id in `--details` so the team sees it repeated.

If the user is only venting and has not asked you to pass it on, help with the
problem first; you may offer once to send it to the Alva team.

## Agent-discovered issues

When you find a likely Alva platform issue yourself (the same Alva-owned blocker
repeats, or the task fails because Alva did not behave as documented), ask in
the user's language, once, whether to send it to Alva. Make the question short
and specific to the problem. Submit only after the user clearly agrees, with
`--source agent_detected`; if they decline or ignore it, continue without
submitting.

Do not use this path for user preferences or bugs in local code you wrote.

## Privacy

Never include API keys, bearer tokens, cookies, private user data, raw
portfolio holdings, or full proprietary source files. The server also redacts
obvious secrets, but you must scrub before sending.

## When submission fails

If `alva feedback submit` fails, tell the user it was not sent and point them to
Alva's community channels instead:
<https://discord.com/invite/d8FxDTvsf6> or <https://t.me/alvans_bot>.
