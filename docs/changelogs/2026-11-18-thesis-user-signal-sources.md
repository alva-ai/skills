# feat(alva): where a Thesis's research looks (v1.48.0)

Local record. Primary design: alva-backend
`docs/changelogs/2026-11-18-thesis-user-signal-sources.md` (G4, G5). CLI:
alva-ai/toolkit-ts#235 (`alva thesis sources get|set`).

- `references/thesis.md`: a "Research sources" section next to Signal
  settings (read, map the request, say the result and that `mine` reads only
  new posts, write only what changes; adding or syncing the author's own
  accounts is done in the Alva app; no promised coverage; author only) and
  an entry in "What the author asks for".
- `SKILL.md`: the Thesis maintenance routing row names it;
  `references/search.md`'s connected-X paragraph points to it.
- Scope (owner, 2026-12-04): no `alva x sources` commands for now, so the
  skill does not add, remove or sync accounts.
- Reviewed cold by a subagent per the skill standard; its five findings are
  applied. `skill-doc-eval`, `mutation-smoke` (222/222),
  `durable-agent.test` and `recipe-scripts.test` pass.
- Version v1.48.0 (`SKILL.md`, the version assertion in `cases.json`).

Release after toolkit-ts#235 ships (the commands must exist).
