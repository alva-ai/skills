# fix(alva): find a shared original before asking the user for the file (v1.38.2)

## 1. Background and Current State

- Issue #710 (prd, 2026-11-29): asked to read a fund's quarterly investor
  letter, the agent searched only the open web, hand-rolled scrapers against
  search-engine result pages, and asked the user to upload the PDF. After the
  user said "use tweets", the X live search found the 167-page PDF in about
  36 seconds.
- v1.37.1 `references/search.md`:
  - the opening sends "news, public statements and source documents" to
    open-web search;
  - the Twitter/X section covers post content, topics and accounts only;
  - nothing says what a 403, 429 or captcha means, or when asking the user for
    a file is appropriate;
  - Search Quality Patterns widens queries, never the route.

## 2. Problem Model and End-to-End Behavior

- B1 — For a specific original, the agent searches where it is published or
  shared: issuer and filings, open web, posts that link to it on X, Reddit.
  On X it narrows to posts carrying links and opens the expanded link and
  preview title the results carry, without resolving t.co links itself.
- B2 — Coverage or a result that shows a copy exists is a lead to follow on a
  route that can read it.
- B3 — A blocked route (403, 429, captcha, empty page) is not evidence that the
  document is unavailable; the agent switches route and does not scrape
  search-engine result pages.
- B4 — The agent asks the user for the file only after the plausible routes
  were tried, and names them.
- B5 — A found copy is confirmed (title, issuer, period, full document rather
  than an excerpt) and an unofficial host is named as not publisher-verified.
  If the full original could not be read, the agent says what it inspected and
  limits claims to that.
- B6 — Anything publicly reachable on the web is in scope, including a public
  copy of material that sits behind a login or paywall at its source. The only
  limit is defeating a login, paywall or access control itself. An Arrays 401
  follows Calling Arrays and a Pro or subscription gate follows Failure And
  Fallback; neither counts as a blocked route.
- B7 — B3 and route switching apply to every search, not only to originals,
  and the agent reaches `search.md` from the Ask route.
- B8 — Corporate event transcripts beyond earnings calls (analyst and
  shareholder meetings, conference presentations, guidance calls) count as
  already in Alva, through Data Skills.
- B9 — For a wire story from the Arrays news Data Skill, the agent finds a free
  publisher or substitute page through its catalog's source-links endpoint and
  cites a substitute as a different article, not a copy.
- B10 — For a YouTube video Worldline lacks, the agent reads it by id from the
  Arrays YouTube video endpoint; a `yt-dlp` bot block leads to Worldline,
  Arrays, the same episode as a podcast and a transcript the show publishes
  before the agent says it could not read the transcript, naming the routes
  tried.
- Unchanged: X routes still come from the social-feeds Data Skill catalog per
  its current contract; no endpoint, query operator or field name is inlined.
  The link-narrowing and expanded-link wording relies on arrays-skills v1.1.23
  (alva-ai/arrays-skills#4), live in prd, stg and x402 since 2026-11-30.

## 3. Research, Findings, and Architecture Decision

- D1 — State route choice as a principle (where the material lives) in the
  opening, rather than add an X-specific exception for fund letters.
- D2 — The opening holds the rules for every search (route choice, blocked
  routes, no result-page scraping, access boundaries). A short
  `Finding An Original` section holds the document tactics, sending filings and
  transcripts to Data Skills and Worldline first; the Twitter/X route 1 label
  gains "posts that link to a document or page".
- D5 — Pointers into `search.md` from `request-routing.md` (Financial
  Analysis row), the `SKILL.md` capabilities row and `data-skills.md` recipe 5,
  since the issue's agent searched without reading `search.md`.
- D6 — An independent review (Gemini 4 Neon, 2026-11-30) raised the entry
  pointers, the unqualified "403: switch route" wording against the Pro-gate
  and credential rules, the scope of the blocked-route rules, filings and
  transcripts, and the eval gaps; B6, B7, D5 and the wider eval follow from it.
  The review also proposed dropping sell-side PDFs from the examples of
  shared documents; the human kept them (section 6).
- D7 — A second independent review (GPT-6.2 Astra, 2026-11-30) found no
  blocker. It showed the eval still passed when the ask-the-user rule or the
  credential pointer was rewritten past its needle, that the credential pointer
  sent Arrays 401s to a section that does not cover them, that "secondary
  sources" misdescribes an issuer excerpt or an empty search, and that Reddit
  read as a required second search after X. All four were applied: longer
  needles, three more mutations, the 401 pointer, the unread-original wording,
  and Reddit as the next route when X does not turn the document up.
- D8 — arrays-skills v1.1.23 (live 2026-11-30) added `news/source-links` and
  `youtube/videos/{video_id}`, and `event-transcripts` already covered six
  corporate event types. B8-B10 point at them by Data Skill id and catalog
  description; file names and parameters stay in the Arrays docs, per the
  Discovery Pipeline rule. Each was called live through an Alva sandbox on
  2026-11-30: a followed-channel video returned captions and turns,
  `source-links` returned provider, substitute, none and pending links, and
  `event-transcripts` listed earnings and conference rows for NVDA.
- D9 — A multi-agent review of B8-B10 (three lenses: contract fidelity,
  prompt behavior, eval guards; two refuters per finding) kept three of
  twelve findings: the bot-block caveat stopped after two routes and called
  the transcript unavailable, against the blocked-route rule; the news needle
  left "read the story text from the wire feed" unguarded; and no needle named
  the news Data Skill. All three were applied, with two more mutations.
- D3 — One Search Quality bullet covers the general case: change the route
  when queries on one index keep returning the same secondary coverage.
- D4 — Patch release v1.38.2 with its eval assertion.

## 4. Implementation Design

- Docs: `skills/alva/references/search.md`, `request-routing.md`,
  `data-skills.md`, `skills/alva/SKILL.md` (pointer and version).
- Evals: new case `issue710.find-original-document` (it also excludes
  `filter:links`), sixteen mutations in `mutation-smoke.mjs`, the version check,
  both reports.

### Serial Implementation Checklist

- [x] Opening principle and `Finding An Original` (B1-B5, D1, D2).
- [x] Twitter/X route 1 label and the Search Quality bullet (D2, D3).
- [x] Eval case, mutations and version bump (D4).
- [x] Regenerate the reports.
- [x] Apply the review findings (B6, B7, D5, D6) and regenerate.
- [x] Apply the second review's findings (B5, B6, D7) and regenerate.
- [x] Read X links from the expanded link once arrays-skills v1.1.23 is live (B1).
- [x] Event transcripts, news source pages and the Arrays YouTube route (B8-B10, D8).

## 5. Verification and E2E Design

- `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`:
  144/144 cases, 1910/1910 checks.
- Baseline (`--treeish origin/main`): 142/144; the two failures are this
  change (the version and the new case).
- `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`:
  160/160 mutations fail as expected, including the sixteen new ones (asking the
  user first; asking before trying the routes; reading a blocked route as
  absence; treating an Arrays 401 as a blocked route; dropping the X route;
  allowing result-page scraping; defeating a paywall; putting public copies of
  paywalled material out of scope; summarizing an unread original from
  coverage; resolving short links instead of reading the expanded link;
  narrowing transcripts back to earnings calls; calling a news substitute a
  copy; reading the story text from the substitute; dropping the news Data
  Skill name; giving up on a YouTube bot block; dropping the pointer from
  `request-routing.md`).
- `node --test evals/alva-skill-docs/durable-agent.test.mjs`: 5/5.
- E2E Required: no; documentation and eval change. The issue's scenario was
  not replayed against a live agent.

## 6. Human Decisions and Interaction

- 2026-11-30: the human asked to review issue #710 and make search less rigid.
- 2026-11-30: the human kept sell-side PDFs in scope and set the principle that
  the skill must not restrict the model from searching public information on
  the web.
- 2026-11-30: after main reached v1.38.1 (#711, #693, #712), the human asked to
  rebase onto it; the release became v1.38.2.

## 7. Outcome and Evidence

- B1-B10 and D1-D9 done as designed. Evidence is section 5.

## 8. Remaining Work

- Replay the issue's prompt on a build with this skill to confirm the agent
  reaches the X route unprompted.
- #709 also edits `references/search.md`; whichever merges second rebases and
  re-pins the version.
