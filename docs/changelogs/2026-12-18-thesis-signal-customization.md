# Signal Agent guide after a voluntary publication

Primary record in mono-meta at `docs/changelogs/2026-12-18-thesis-signal-customization.md`. Companion frontend-monorepo record has the same path.

## Scope and behavior

After successful readback in private chat, offer two targeted prompts and a direct settings action once to new and returning authors. Keep the existing publication consent, card and onboarding flow. Skip excluded contexts, unavailable Memory and explicit preferences. Only the guide marker and required index links may be written silently. A prompt requires fresh ownership, scope confirmation and readback. No change to the CLI or backend.

## Verification and release

The publication route, confirmation step and opening of the preview section now direct the agent to the guide before it returns the card. A marker added in this turn suppresses future offers only. This covers agents that read just the preview instructions or stop immediately after writing the marker.

V1 passed 165 cases, 2308 checks and 10 option examples. Mutation smoke caught all 260 changes.

In an isolated sandbox connected to STG, one returning author published twice in separate chats with no hints. The first response included the question and a single PresentActions call 1.799 seconds after the card. The second read the marker and ended at the card without rewriting Memory. This sample does not cover client delivery or rendering. Release after both clients. To stop the guide, revert these instructions and preserve user files.
