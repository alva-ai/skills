# Read and refresh a Thesis's Overview

Primary record: alva-ai/toolkit-ts `docs/changelogs/2026-12-25-thesis-overview-commands.md`.

## Problem

A reader can refresh a Thesis's Overview on demand, but no reference says so, so an agent
neither reads the Overview nor refreshes it.

## Change

- `thesis.md`, new "Overview" section: read it with `alva thesis overview get`; refresh only
  when the user asks, without a second confirmation, since a refresh costs the account
  credits; follow it to the end; report each outcome and refusal, and whether it was charged.
- `SKILL.md`: the Thesis tracking route names that section (no new row: the file is capped at 240 lines).
- `cases.json`: `target.thesis-overview-refresh`.

## Release

This skill version must pin a Toolkit CLI with `thesis overview get|refresh`: release that
CLI first. PRD picks it up with the release in the week of 2026-12-28; until then no skill
version that includes this change is promoted to PRD.
