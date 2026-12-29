# feat(alva): read Market backdrop for market-wide breaking news

## Problem

The skill sent macro and breaking-news questions to a separate Skillhub method that is being
retired. A question with no ticker, such as "what breaking news is moving the market?", had no
explicit route.

## Change

- `ticker-read.md`: a new "Market backdrop" section holds the public feed's path, streams,
  freshness limits, and the fallback to ordinary news search. The other sections link to it.
- `SKILL.md`, `search.md`: market-wide breaking news now routes there.
- `request-routing.md`: the retired method leaves the official list.
- Evals: one new case and one new scenario; the existing ones follow the new source.
