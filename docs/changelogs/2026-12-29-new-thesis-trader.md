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
- Keep stored directions on Trader Updates and confirm sizing in the body.
  A Remix with a new Trader starts in cash. Use actual holdings and the first
  fill for position and return questions. Preserve Signal rules, confirmation
  and the existing completion card.
- Label a missing direction as such in the routine. The two slim references
  cover creation and carrying sizing from chat into the body separately.

## Verification

Walked through the documented responses with and without a Trader for a call, a
directionless ticker, a theme, an explicit opt-out, a pending return and a
manual mode request. The offline documentation checks now also detect a
requirement for a direction and a promise of returns from publication.
CLI fixtures preserved the trading mode on both create and get. No live
Thesis was published.
