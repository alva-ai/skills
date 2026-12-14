# Playbook UDF Runtime

User-defined functions (UDFs) are functions registered by a playbook creator and
made available for viewers to invoke from the playbook UI. A UDF flow always has
two parts:

1. **Registration**: the creator writes the entry script to ALFS, then
   registers a named function and parameter schema with `alva functions`.
2. **Use**: the playbook HTML lists or invokes registered functions through the
   browser SDK.

Use this reference only when the user strictly asks for a registerable or
shareable interactive function, such as "register a UDF", "let viewers run this
analysis", or "add a button that calls my function". Do not use UDFs for
ordinary dashboards, scheduled data refresh, feed-backed charts, local-only
helpers, static filters, or interactions that can run entirely in browser state.

## Trigger Boundary

Before adding UDFs, confirm the request needs a user-registered function that
other users can call from the released playbook. If the request only asks for
fresh data, recurring computation, or visual interactivity, use feeds and
browser UI instead.

If the trigger is met, implement both sides:

- register or update the creator function with the `alva functions` CLI
- load the toolkit browser SDK and invoke the function with `window.alva.udf`

Do not build only the browser button without registering the function, and do
not register a function without wiring the intended viewer-facing use.
Do not hand-roll REST, GraphQL, or curl for function registration, invocation
smoke tests, or allowance management when the CLI is available.

## Author-Owned UDF Contract

Before writing either side of a UDF, define one contract and keep the entry
script, registration, smoke test, and browser renderer aligned to it:

```json
{
  "function_name": "analyze",
  "entry_script_path": "/alva/home/<username>/playbooks/<name>/udf/analyze.js",
  "params_schema": {
    "type": "object",
    "required": ["ticker"],
    "properties": {
      "ticker": { "type": "string" }
    }
  },
  "result_contract": {
    "summary": "string",
    "score": "number",
    "drivers": "array<string>"
  }
}
```

The result contract is author-owned. Plainly: params_schema is input-only.
`params_schema` lets `list()` expose parameters so the browser can render or
validate inputs, but it does not describe the value returned by `call()`. If you
create the UDF, the return value is already known from the entry script you
wrote. Do not ask the user to restate that return shape, add generic "unknown
result" branches as the main UI path, or wait for runtime errors to discover the
contract.

Hard authoring rules:

- The entry script must return one stable JSON-serializable object matching
  `result_contract`; throw for execution failures instead of alternating between
  incompatible success shapes.
- The browser renderer must consume the exact declared result fields. Do not
  ship a final UI that only `JSON.stringify`s the result unless the user asked
  for a raw debug view.
- `alva functions invoke` smoke tests must assert the returned `result` shape,
  not merely that invocation exits without an error. If the smoke result and
  browser renderer disagree, fix the script or renderer before release.
- Re-registration after editing a UDF must update the same contract everywhere:
  `params_schema`, entry script, smoke-test params, and HTML result consumption.

## Runtime Model

Alva renders released playbooks inside an iframe. The parent Alva page mints a
playbook-scoped viewer token (PBSV) for signed-in viewers and appends these
query parameters to the iframe URL:

| Parameter       | Description                                                                    |
| --------------- | ------------------------------------------------------------------------------ |
| `_pbsv`         | Short-lived playbook-scoped viewer JWT. Scope is fixed to read + `udf:invoke`: `read` authorizes the **bound playbook's own feed data** (e.g. `GET /api/v1/fs/read` on the playbook's feed paths, gated server-side by the playbook binding), while `udf:invoke` authorizes that playbook's UDFs. It does not grant access to arbitrary file APIs or the viewer's other files. This is why `readAlfsJson` ([Browser-Safe Feed Reads](../playbook-creation.md#browser-safe-feed-reads)) works for a published playbook in both public and private modes. |
| `parent_origin` | Origin allowed to send token refresh and consent messages.                     |
| `api_origin`    | Alva API origin for service calls.                                             |

Playbook HTML should load the browser bundle from `@alva-ai/toolkit`. The
runtime installs `window.alva.udf`, reads `_pbsv`, removes only `_pbsv` from the
visible URL, accepts parent token refreshes, and sends service requests with:

```http
Authorization: Bearer <pbsv-jwt>
X-Pbsv: 1
Content-Type: application/json
```

These transport headers are informational only. Do not implement them manually
in playbook HTML.

This is a hard request-method rule for generated playbook HTML: do not use raw
browser `fetch()` or hand-written auth headers for any Alva API request. Use
`AlvaToolkit.AlvaClient` SDK resource methods or `_request(...)`. For UDFs,
prefer `window.alva.udf`, which is built on the runtime. For custom PBSV
service calls, instantiate `AlvaToolkit.AlvaClient({ pbsvToken, baseUrl })`
with the token from `window.alva.udf.getViewerToken()` immediately before each
request and `baseUrl` from the iframe `api_origin` query parameter, because the
parent page can refresh PBSV after the playbook loads and the API origin can
vary by environment. `parent_origin` is for postMessage validation and must not
be passed to `AlvaClient`.

Inside the entry script, `require("env")` identifies who is running it; see
[Execution Identity and Sandbox](#execution-identity-and-sandbox).

## Execution Identity and Sandbox

A UDF runs **as its caller** (the viewer or API caller), not as its author.
The platform enforces this server-side once its caller-identity mode is
enabled; before that, a UDF still runs as its author. Write entry scripts that
work either way: `require` code relative to the entry script and never rely on
credentials. Write per-caller state under `~/` only when `env.dataDir` is set;
without it the UDF runs as its author, `~/` is the author's home and every
caller would share the same files, so skip that write or say the feature needs
caller-identity mode.

In a UDF that runs as its caller (one with a sandbox), `require("env")` has:

| `require("env")` field | Value in a UDF that runs as its caller                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `env.userId`           | The caller.                                                                                                                                 |
| `env.callerUserId`     | The caller (same as `env.userId`); absent when no caller is known.                                                                          |
| `env.playbookOwnerId`  | The function's author (the Playbook owner).                                                                                                 |
| `env.dataDir`          | The caller's private directory `<caller home>/.alva/udf/<playbook_id>` (no trailing slash); `~` expands to it.                              |
| `env.sharedDataDir`    | `string \| null`: `<author home>/.alva/udf-shared/<playbook_id>` (no trailing slash) when the function opted in; `null` (not absent) otherwise. |

`env.dataDir`, `env.sharedDataDir`, and `env.playbookOwnerId` exist only in a
UDF that runs as its caller; every other execution lacks them.

What the script can reach in ALFS:

| Location                                                                                                         | Access                                                                                                                                         |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| The function's Playbook directory `/alva/home/<author>/playbooks/<name>/` (or feed directory `.../feeds/<feed>/`) | Read-only, including `require` of local modules. Never `.pi`.                                                                                  |
| The caller's private sandbox `env.dataDir` = `<caller home>/.alva/udf/<playbook_id>`                             | Read and write. `~` maps here, so `~/state.json` lands in the caller's sandbox. Each caller starts empty and never sees other callers' files. |
| The shared data area `env.sharedDataDir` = `<author home>/.alva/udf-shared/<playbook_id>`                        | Only when the author enabled shared state at registration (otherwise `env.sharedDataDir` is `null`). Every caller can read and write it. Pure data: never `require` or import from it; no symlinks; size quota. |
| Anything else                                                                                                    | Reads as an anonymous guest (public files only, such as `@alva/*` registry modules); writes are refused.                                       |

When a service account is the caller, its sandbox is
`<parent home>/.alva/sa/<sa_uid>/udf/<playbook_id>`. When the function's
owner invokes it (owner mode), the script may also write its own Playbook and
feed directories.

A UDF cannot grant or revoke permissions, make files public, mount, create
symlinks or chmod; copy, find and grep are refused in the sandbox, shared and
Playbook areas, so read and write files one at a time.

Other limits:

- **No credentials.** No credential bindings (`ALVA_API_KEY`, `ARRAYS_JWT`)
  and no `secret-manager` secrets reach a UDF. Platform LLM calls through
  `@alva/llm-fetch` still work and are billed to the payer.
- **Data routes only.** Only platform routes allowed for UDFs work: public
  market and research data, and file operations within the rules above.
  Operations that act as the user (portfolio, trading, feeds and
  subscriptions, channel loops, ...) are refused with `UDF_ROUTE_DENIED`.
- **Caller entitlements.** Tier and entitlement checks use the caller; a
  caller without access to a Pro module gets an entitlement error.
- **Modules.** `@alva/*` registry modules resolve; the author's private legacy
  `@user/ns/module` imports do not. Ship shared code inside the Playbook
  directory and `require` it relatively.
- **Results.** Callers other than the owner get only `result` and an error
  class, never `logs`. The default execution timeout is 120 s.

Design consequences:

- Per-caller state (`~/...`) is private to each caller, so it cannot
  aggregate across callers. For a leaderboard or other shared state, have an
  owner cronjob publish aggregates into the Playbook directory for callers to
  read. `alva functions register` cannot enable the shared data area yet, so
  `env.sharedDataDir` stays `null` for functions registered from the CLI.
- To limit a function to its owner, check the caller in the script and treat
  a missing caller as not the owner:
  `env.callerUserId != null && env.callerUserId === env.playbookOwnerId`.

## Browser API

The browser API is the viewer-side use surface. It assumes the function has
already been registered for the playbook.

```html
<script src="https://unpkg.com/@alva-ai/toolkit@0.36/dist/browser.global.js"></script>
<script>
  const functions = await window.alva.udf.list();
  const result = await window.alva.udf.call('analyze', { ticker: 'AAPL' });
</script>
```

Use these patterns when wiring UDF UI or custom service calls:

```javascript
// Case A: registered UDFs use the high-level runtime API.
const functions = await window.alva.udf.list();
const result = await window.alva.udf.call("analyze", { ticker: "AAPL" });

// Case B: custom PBSV service calls use AlvaClient's request wrapper.
function createPbsvClient() {
  const pbsvToken = window.alva.udf.getViewerToken();
  if (!pbsvToken) throw new Error("Sign in to run this action.");
  const params = new URLSearchParams(window.location.search);
  const apiOrigin = params.get("api_origin");
  return new AlvaToolkit.AlvaClient({
    pbsvToken,
    ...(apiOrigin ? { baseUrl: apiOrigin.replace(/\/$/, "") } : {}),
  });
}

const response = await createPbsvClient()._request("GET", "/api/v1/service/custom", {
  query: { playbook_id: playbookId },
});
```

Do not log, store, render, or cache `pbsvToken`; pass the current value directly
into `AlvaClient` when creating the client for a request.

### `window.alva.udf.list()`

Fetches metadata for functions registered on the current playbook. Use this SDK
method directly; do not recreate it with `fetch()`.

- Internally calls `GET /api/v1/service/functions?playbook_id=<id>`.
- Sends PBSV transport through the toolkit request wrapper.
- Under PBSV, `entry_script_path` is intentionally hidden; only function
  metadata and `params_schema` are exposed to viewers.

### `window.alva.udf.call(functionName, params)`

Invokes a registered playbook function. Use this SDK method directly; do not
recreate it with `fetch()`.

- Internally calls `POST /api/v1/service/invoke`.
- Internal request body:

```json
{
  "playbook_id": "<playbook-id>",
  "function_name": "analyze",
  "parameters_json": "{\"ticker\":\"AAPL\"}"
}
```

- Response body:

```json
{
  "result": {
    "summary": "AAPL shows...",
    "score": 72,
    "drivers": ["earnings revision", "relative strength"]
  },
  "logs": [],
  "credits_used_total": 3,
  "credits_charged_owner": 0,
  "credits_charged_consumer": 3
}
```

`logs` is returned only when the function's owner invokes it; other callers
get `result` and an error class.

### `window.alva.udf.renderButton(target, options)`

Mounts a simple `UdfButton` for one-click interactions.

```html
<div id="analysis-button"></div>
<pre id="analysis-output"></pre>
<script>
  const button = window.alva.udf.renderButton("#analysis-button", {
    functionName: "analyze",
    params: { ticker: "AAPL" },
    label: "Run analysis",
  });

  button.addEventListener("alva:udf-button:result", (event) => {
    const { summary, score, drivers } = event.detail.result;
    document.querySelector("#analysis-output").textContent =
      `${summary}\nScore: ${score}\nDrivers: ${drivers.join(", ")}`;
  });
</script>
```

The button disables itself when no PBSV token is present. It dispatches:

| Event                     | Meaning                                                    |
| ------------------------- | ---------------------------------------------------------- |
| `alva:udf-button:loading` | Invocation started.                                        |
| `alva:udf-button:result`  | Invocation resolved; `event.detail.result` has the result. |
| `alva:udf-button:error`   | Invocation failed; `event.detail.error` has the error.     |

For richer forms, call `list()` to read `params_schema`, render your own inputs,
then call `call()`.

## Allowance Consent

If a viewer has not authorized enough credits for this playbook, the backend
returns `CONSENT_REQUIRED` as HTTP 402. The gateway body uses:

```json
{
  "error": {
    "code": "CONSENT_REQUIRED",
    "message": "..."
  },
  "details": {
    "metadata": {
      "playbook_id": "<playbook-id>",
      "min_allowance_suggested": 3
    }
  }
}
```

The SDK posts an `alva:udf:consent-request` message to the parent Alva page. The
parent shows the product allowance modal, creates or updates the allowance, then
responds with `alva:udf:consent-response`. If granted, the SDK retries the
invocation once.

Do not implement a custom credit authorization modal inside the playbook iframe.

## Feed Subscribe Proposal

A playbook can offer the viewer a one-click "subscribe to alerts" for one of
its feeds, but it must **not** subscribe the viewer directly. A playbook iframe
cannot be trusted to represent real user intent — author code could silently
`fetch()` a subscribe on load and force-subscribe the viewer. So feed subscribe
goes through a parent-confirmed **proposal**:

`window.alva.subscribe.propose({ feedOwner, feedName })` posts an
`alva:subscribe:propose` message to the parent Alva page. The parent validates
that the feed belongs to this playbook, shows a confirm prompt, and — only on
user confirmation — subscribes with the viewer's own session. It replies
`alva:subscribe:result`, and the promise resolves with the outcome.

```html
<button id="sub">Subscribe to alerts</button>
<script>
  document.getElementById("sub").addEventListener("click", async () => {
    const status = await window.alva.subscribe.propose({
      feedOwner: "alice",
      feedName: "eth-price-push",
    });
    // 'subscribed' | 'declined' | 'timeout' | 'error'
    if (status === "subscribed") {
      document.getElementById("sub").textContent = "Subscribed ✓";
    }
  });
</script>
```

Hard rules:

- Do **not** call any subscribe API from playbook HTML — no
  `fetch('/api/v1/subscriptions/...')`, no `AlvaClient` subscribe call. The
  PBSV token does not authorize writing subscriptions; `propose()` is the only
  allowed path.
- The proposed feed must be one of the playbook's own feeds. Proposals for
  any other feed are rejected by the parent (resolve `'error'`) and never
  prompt the viewer.
- The subscription is always written to the viewer's own account; a playbook
  can never subscribe anyone else.

## Creator Function CLI

Creator-side UDF management is a CLI flow. Before using it in a session, run
`alva functions --help` and treat the help output as authoritative for current
flags, response fields, and examples.

The stable flow is:

Use ALFS-native write/edit tools for the entry script when available. The
`--file` and `--params-schema-file` forms below are for shell-only CLI
sessions; PI/jagent agent tool mode should pass inline `--params-schema`
instead.

```bash
alva fs write --path '/alva/home/<username>/playbooks/<name>/udf/analyze.js' --file ./analyze.js --mkdir-parents
alva functions register --playbook-id <playbook-id> --function-name analyze --entry-script-path '/alva/home/<username>/playbooks/<name>/udf/analyze.js' --params-schema-file ./schema.json --no-allow-charges
alva functions invoke --playbook-id <playbook-id> --function-name analyze --params '{"ticker":"AAPL"}'
```

CLI gotchas the help text may not make obvious:

- `entry_script_path` is an absolute ALFS path under the creator's home and
  must point at a `.js` file inside the Playbook's `playbooks/<name>/` or a
  feed's `feeds/<feed>/` directory. Do not pass a local filesystem path or
  `~/...`.
- Functions run as their caller, so there is no run-as identity:
  `alva functions register` refuses `--run-as-service-account`.
- In shell-only CLI sessions, prefer `--params-schema-file` for nontrivial
  schemas so shell quoting does not corrupt the JSON Schema. In PI/jagent
  agent tool mode, pass inline `--params-schema` instead. The schema must
  match both UI inputs and server-side validation.
- Keep the `params_schema` file/flag next to the UDF result contract in your
  working notes. Backend registration persists only `params_schema`; the browser
  result renderer must still be kept in lockstep with the entry script return
  shape you authored.
- Registration is no-charge by default; pass `--no-allow-charges` unless the
  user explicitly wants viewer-credit charging and the consent flow is wired.
  Do not silently opt viewers into charges.
- `alva functions invoke` is a creator/session smoke test. Released playbook
  HTML still invokes through `window.alva.udf`, not through the CLI.
- Use `alva functions list` and `alva functions delete` for maintenance; do
  not recreate those operations with raw service requests.

The service REST routes for register/list/delete/invoke are toolkit and gateway
implementation details. Do not put raw HTTP request examples into playbook
build instructions.

## Allowance Management

Consumer allowance is normally managed by the Alva app through the consent
modal. For agent-side session-user tools and smoke tests, use the functions
CLI instead of GraphQL or raw gateway requests:

The CLI surface is `alva functions allowance get|list|create|revoke`; for
example, use `alva functions allowance create --playbook-id <playbook-id>
--amount 25` to set a cap.

PBSV is explicitly rejected from allowance-management APIs. Only signed-in
session users can create, edit, or revoke allowances. Viewer-facing playbook
HTML must rely on the product consent modal and `window.alva.udf` retry path,
not custom allowance forms inside the iframe.

## Pre-Release Checklist

- The playbook HTML loads `@alva-ai/toolkit` before calling `window.alva.udf`.
- UDF controls handle unauthenticated viewers by disabling controls or showing a
  sign-in prompt; do not expose raw tokens.
- `params_schema` matches the UI inputs and server-side validation.
- The UDF result contract is explicit, entry script returns that shape, smoke
  invoke asserted it, and HTML consumes the same fields.
- The entry script writes only under `~/` when `env.dataDir` is set (the
  caller's sandbox) or under a non-null `env.sharedDataDir`, needs no credentials or act-as-user routes, and
  `require`s only relative paths in its Playbook directory or `@alva/*`
  modules.
- Error UI handles auth, consent denied, insufficient credits, function not
  found, disabled function, rate limit, and execution failures.
- Viewer-facing copy explains that allowance is a cap, not an immediate charge.
