# feat(alva): route "use my X follows" and "add these accounts" to the source pool (v1.41.0)

Local record. Primary design: alva-backend
`docs/changelogs/2026-11-18-thesis-user-signal-sources.md`
(alva-ai/alva-backend#3783, B7, checklist step 12). CLI:
alva-ai/toolkit-ts#235.

- `references/thesis.md`: a "My sources" section (a per-Thesis switch, off
  by default; read state first; search and show statuses in plain words, add
  only `NEW` or `SELECTED_ELSEWHERE`; confirm the plan before sync, add or
  switch; screening and review; no backfill, no promised coverage; no
  removal) and an entry in "What the author asks for".
- `SKILL.md`: the `x` Command Index row and the Thesis maintenance routing
  row point to it; `references/search.md`'s connected-X paragraph too.
- Reviewed cold by a subagent per the skill standard (audit script and
  judgment pass); its findings are applied. `skill-doc-eval`, `mutation-smoke`
  and `durable-agent.test` pass.
- Version v1.41.0 (`SKILL.md`, the version assertion in `cases.json`).

Release after toolkit-ts#235 ships (the commands must exist).
