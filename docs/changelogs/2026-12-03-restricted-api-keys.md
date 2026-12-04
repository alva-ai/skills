# feat(alva): teach API keys limited to chosen permissions (v1.46.0)

## Background

P4 scoped API keys (mono-meta#1217) are live on STG and PRD. A user can sign
the CLI in with a key limited to chosen permissions
(`alva auth login --read-only`, `--permissions a,b`, `--expires-in <days>`;
Toolkit 1.0+) or make one in Settings. The skill did not say how such a key
behaves, so an agent could retry a refusal, work around it, or report it as an
Alva issue.

Contract (alva-gateway `pkg/v2/api/testdata/policy.golden`, toolkit-ts
`src/cli/keyGrant.ts` and `src/cli/index.ts` on main):

- `/api/v2`: a missing permission is 403 `INSUFFICIENT_PERMISSION` with
  `requiredPermission`. `/api/v1` and GraphQL refuse a limited key with 403
  `API_KEY_SCOPE_DENIED` (an error code there, a problem reason on v2).
- A limited key never holds `agent:invoke`, `automation:write` or
  `trading_limits:write` in phase 1: `alva run`, `functions invoke`, and
  deploy, automation, schedule and alert writes need a full-access key.
- The CLI adds a `hint` to the error JSON with the sign-in command (profile
  and non-default endpoints kept), and prints a renewal command on every
  command in the key's last 7 days. `alva whoami` shows `_meta.key`.
- A limited key expires: 90 days by default, at most 365.
- `--agent` combines with `--read-only` / `--permissions`: both flows pass the
  key name and the key request (toolkit-ts `src/cli/auth.ts`), and the gateway
  mints the named key with the grant (`pkg/handler/oauth_cli.go`). The key
  keeps scope `cli`, so the App counts the agent as connected until it
  expires.

## Change

- `references/api/error-responses.md`: new section "Keys limited to chosen
  permissions": the two 403s, do not retry or work around, not feedback, tell
  the user and give the CLI's `hint` (or the fallback command), what needs a
  full-access key, expiry and renewal.
- `references/preflight.md`: the same rule at `alva whoami` and later
  commands, linking the section; `_meta.key` as a session variable.
- `BOOTSTRAP.md`: the full sign-in stays the default. A user who asks for a
  limited or read-only connection gets
  `alva auth login --agent "<your product name>" --read-only` (or
  `--permissions`), with what it cannot do (save memory or publish theses
  when read-only, run scripts, deploy automations) and how to react to its
  403s and renewal warning. BOOTSTRAP is self-contained, so the rule is
  repeated there. Its `version` stays 2: connected agents need not rerun it.
- `SKILL.md`: the error-reference routing row names limited keys.
- Evals: `target.limited-api-keys` and two mutations.
- Version v1.46.0.

## Verification

See the PR description for the eval results.
