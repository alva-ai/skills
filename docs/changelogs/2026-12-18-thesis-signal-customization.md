# Signal Agent guide after a voluntary publication

Primary record in mono-meta at `docs/changelogs/2026-12-18-thesis-signal-customization.md`. Companion frontend-monorepo record has the same path.

## Scope and behavior

After successful readback in private chat, offer two targeted prompts and a direct settings action once to new and returning authors. Keep the existing publication consent, card and onboarding flow. Skip excluded contexts, unavailable Memory and explicit preferences. Only the guide marker and required index links may be written silently. A prompt requires fresh ownership, scope confirmation and readback. No change to the CLI or backend.

## Verification and release

From this repository the three V1 commands in the primary record passed. The documentation evaluation covered 165 cases and 2303 checks. Mutation smoke caught 258 changes. All 10 option examples passed. These checks do not run a model or write user files.

Local implementation. Independent review and live verification of tool order and cross-chat state remain open. Release after both clients. To stop the guide, revert these instructions and preserve user files.
