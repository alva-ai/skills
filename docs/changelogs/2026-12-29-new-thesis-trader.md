# Describe a new Thesis from its preview and published state

## Problem

A draft without a direction can have a Trader. Calling it research or showing an
equal allocation can mislead the author before they confirm. A paper account
can also have tracking on and no return yet.

## Change

- Use the new draft's return preview even with no ticker. Preserve research
  previews and the author's explicit choice to publish without a return.
- Read the published trading mode for the completion message, return and
  trade controls. A Trader starts in cash after the first news search. Its
  return starts at the first fill. Manual, auto and yolo apply to Signal.
- Keep Update rules, confirmation and the existing completion card. The two
  slim references carry the creation guidance separately.

## Verification

Walked through the documented responses with and without a Trader for a call, a
directionless ticker, a theme, an explicit opt-out, a pending return and a
manual mode request. The offline documentation checks now also detect a
requirement for a direction and a promise of returns from publication.
CLI fixtures preserved the trading mode on both create and get. No live
Thesis was published.
