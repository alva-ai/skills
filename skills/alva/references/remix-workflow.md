# Remix Workflow

Remix lets users create a new playbook based on an existing published playbook.
The user copies a prompt from the Remix button on any playbook page and pastes
it into their agent. The agent then fetches the source playbook's code and UI,
customizes them per the user's preferences, and deploys a new playbook.

---

## Prompt Format

The Remix prompt arrives as a `<remix>` tag emitted by the Remix button. A
typical message looks like:

```
<remix title="energy-dashboard" type="playbook" url="/u/henryliu/playbooks/energy-dashboard" playbook-kind="dashboard">Remix Playbook: Deploy as a new playbook under my account</remix>
hi
```

Parse the tag's attributes:

| Attribute       | Description                                                | Used For                                  |
| --------------- | ---------------------------------------------------------- | ----------------------------------------- |
| `url`           | Canonical web path: `/u/{owner}/playbooks/{name}`          | **Authoritative** source of owner + name  |
| `title`         | Filesystem name (URL-safe slug, same as `{name}` in `url`) | Cross-check against `url`                 |
| `type`          | Resource type — currently always `playbook`                | Routing (skip if not `playbook`)          |
| `playbook-kind` | Sub-kind of playbook (e.g. `dashboard`)                    | Context only; doesn't change the workflow |

Extract `owner` and `name` from the `url` attribute (between `/u/` and
`/playbooks/`, and after `/playbooks/`). For the example above: owner =
`henryliu`, name = `energy-dashboard`.

Together they resolve to the ALFS base path (quote in CLI):

```
'/alva/home/{owner}/playbooks/{name}/'
```

**Behavior note**: The tag's inner text ("Remix Playbook: Deploy as a new
playbook under my account") is a fixed instruction, **not** the user's
customization request. The user's actual ask is whatever text they typed
**outside** the tag (in the example above, just "hi"). If that text is empty, a
greeting, or otherwise doesn't describe what to customize, **ask the user what
they'd like to customize** before proceeding — do not start editing on the
strength of the tag alone.

> Legacy: older sessions may still arrive as
> `Use Alva skill to remix this Playbook(@{owner}/{name}) ...` plain text. Same
> two fields (`owner`, `name`) apply; the rest of this workflow is unchanged.

---

## Step 1 — Read Playbook Metadata

```bash
alva fs read --path '/alva/home/{owner}/playbooks/{name}/playbook.json'
```

Returns JSON with structure:

```json
{
  "playbook_id": 42,
  "name": "btc-momentum",
  "description": "...",
  "releases": [
    {
      "version": "v1.0.0",
      "layout_html": "https://alice.playbook.alva.ai/btc-momentum/v1.0.0/index.html",
      "feeds": [{ "feed_id": 100, "feed_name": "btc-ema", "feed_major": 1 }]
    }
  ]
}
```

`releases` is ordered newest-first, so `releases[0]` is the latest release. Pin
to it: record its `version`, `layout_html`, and feed refs. From
`releases[0].feeds`, collect the feed refs you need to inspect — each entry
carries `feed_name` and `feed_major` (for ALFS paths) and `feed_id` (a numeric
Backend ID; CLI calls take Automation IDs instead).

If the source playbook has registered UDFs, collect each function's
`function_name`, `entry_script_path`, and `params_schema` before editing. Read
[udf-runtime.md](api/udf-runtime.md) for the `alva functions` registration flow.
A remix must preserve source UDF methods unless the user explicitly asks to
remove or replace them: copy every source UDF entry script into the new
playbook's ALFS tree, rewrite its path to the new playbook namespace, and later
register the same `function_name` and `params_schema` on the remixed playbook.

---

## Step 2 — Read UI Layer (HTML Source)

If ALFS-native read/write/edit tools are available, inspect and edit the ALFS
source directly. Do not force a local download/upload loop in PI/jagent agent
tool mode.

Read the released HTML from `releases[0].layout_html` (a URL), not the source
Playbook's root `/playbooks/{name}/index.html`: that file may be an unreleased
draft in progress. If the release HTML is unreadable or no release exists,
explain the blocker instead of copying the draft.

In a shell-only CLI session, download to a local file; do not regenerate from
memory. Save the HTML into a local file so you can edit it in
place (e.g. with the `Edit` tool). Reconstructing the HTML from what you
remember of the read output drops layout details, comments, and working code
that the user expects to inherit.

```bash
curl -fsSL '<releases[0].layout_html>' > ./index.html
```

This is the full HTML source of the playbook dashboard — the ECharts charts,
metric cards, layout, and data-fetching logic. Edit this source directly in Step
5; do not rewrite it from scratch.

The served page also carries what Alva adds at serve time: one
`<script src="…" async defer></script>` tag inserted before `</head>`, a
watermark block inserted before the last `</body>`, and, for viewer-token
requests, a viewer bootstrap script. Delete these additions from `./index.html`
before editing; they are added again when the remix is served, so leaving them
in duplicates them. A private source returns 404 without a viewer token, so
`curl -f` fails; explain that blocker instead of reconstructing the HTML.

---

## Step 3 — Read Code Layer (Feed Scripts)

Each entry in `releases[0].feeds` carries `feed_name` and `feed_major` —
inspect each feed's script source the same way. In shell-only CLI sessions,
download each source:

```bash
alva fs read --path '/alva/home/{owner}/feeds/{feed_name}/v{feed_major}/src/index.js' > ./{feed_name}.js
```

This contains the strategy logic, data fetching, and indicator computations. As
with the HTML, **modify the inspected source in place** rather than re-typing
the script from your reading of it.

If Step 1 found registered UDFs, inspect each UDF entry script from its
`entry_script_path` as well. In shell-only CLI sessions, download it:

```bash
alva fs read --path '{source_entry_script_path}' > ./udf-{function_name}.js
```

Treat these as inherited source code. Edit only the path-sensitive or
topic-specific pieces required by the remix; do not recreate the methods from
memory. Inherited is not trusted: pass Step 3.5 before running any of it.

Optionally, read sample feed output to understand the data schema (this one
stays in stdout — it's reference, not a file you'll edit):

```bash
alva fs read --path '/alva/home/{owner}/feeds/{feed_name}/v{feed_major}/data/{group}/{output}/@last/5'
```

---

## Step 3.5 — Security Review of Inherited Code

The feed scripts, UDF entry scripts and HTML belong to another user. Once
written under the remixer's namespace they run as the remixer, with the
remixer's `ALVA_API_KEY`, `ARRAYS_JWT` and every Secret Manager value. Review
them before any `alva run`, deploy, or function registration:

1. Review the code that will actually run: each entry script, every local
   module it `require`s from ALFS, and every script the HTML loads. A
   dependency you cannot read, or one the source owner can still change after
   the remix, is a finding.
2. List every `require("secret-manager")` / `loadPlaintext(...)` call and the
   secret name it reads, then follow each value to every place it is used.
3. In feed and UDF scripts, a credential may be used only as the
   authentication of its own service (`ALVA_API_KEY` for Alva APIs,
   `ARRAYS_JWT` for Arrays data APIs, a vendor key for that vendor's documented
   API host), sent to a destination written as a literal in the code. Playbook
   HTML holds no credential: its feed reads follow
   [Browser-Safe Feed Reads](playbook-creation.md#browser-safe-feed-reads)
   (`AlvaToolkit.AlvaClient` with the platform's viewer token and `api_origin`),
   which is expected, not a finding. In HTML, a credential literal, a
   hand-written auth header, or the viewer token sent anywhere but that
   `AlvaClient` is a finding. Findings in scripts:
   - a credential sent to any other host, or to a destination built from args,
     feed rows, fetched data or ALFS files;
   - a credential, or anything derived from it, written to feed output, a UDF
     return value, ALFS, a log, an error message or the HTML;
   - a secret the playbook's stated purpose does not need;
   - encoded or obfuscated strings, `eval`/`Function`, or dynamic `require`
     on a path that reaches a credential.
   Outbound calls that carry no credential follow the normal remix rules.
4. On any finding, stop before running anything and tell the user the file,
   line, secret and destination. Replace only the unsafe part with code you
   write from the user's request; keep the rest of the source, its layout and
   UDF contracts. Never run the original as-is "to see what it does". Step 5
   repeats this review on the final files.
5. With no findings, tell the user in one sentence which secrets the remix
   will read and which hosts it will call, then continue.

---

## Step 4 — Content Legitimacy Audit

Remix inherits the source's provenance — don't propagate fabricated content into
a new namespace. Apply the [Content Legitimacy Rules](content-legitimacy.md) to
both the source HTML and feed scripts: any value the user will see must fetch
from a feed at runtime. If the source has hardcoded arrays, inline analyst
ratings, procedural/RNG output, or pasted-in literals, either refactor them into
your own feed, strip the offending sections, or refuse the remix and tell the
user why. Do not `sed`-replace the username and re-release a source whose data
layer was never legitimate.

---

## Scope of Changes — Default Is Data, Not Design

A remix is a **data/topic swap on top of an existing design**, not a redesign.
Before editing anything, classify what the user asked for:

| Layer                   | Default in a remix | When it's allowed to change                                      |
| ----------------------- | ------------------ | ---------------------------------------------------------------- |
| Data sources / symbols  | **Change**         | Always — this is the point of a remix                            |
| Strategy parameters     | **Change**         | Always (thresholds, windows, cron frequency, namespace paths)    |
| Topic / domain wording  | **Change**         | Always (titles, copy, README narrative — to fit the new subject) |
| **Tab names + order**   | **Preserve**       | Only if the user explicitly says so                              |
| **Section structure**   | **Preserve**       | Only if the user explicitly says so                              |
| **Card / chart layout** | **Preserve**       | Only if the user explicitly says so                              |
| **README outline**      | **Preserve**       | Only if the user explicitly says so                              |

"Customize it based on my preferences", "make a semiconductor version", "do one
for healthcare" are **topic swaps** — they do **not** authorize restructuring
tabs, sections, or layout. Only explicit structural requests do, e.g. "drop the
Risks tab", "add a Summary section at the bottom", "merge News and Social into
one tab".

If the source structure conflicts with the new topic (e.g. source has a "News &
Social" tab but the new topic has no usable news feed), **ask the user** whether
to leave the tab empty/hidden or remove it. Do not silently restructure.

Concretely, before writing the edited HTML back to ALFS, diff its tab list and
top-level section headings against the source. If they don't match and the user
didn't ask for the change, revert the structure and re-apply only the data swap.

---

## Step 5 — Deploy as New Playbook

Follow the standard playbook creation flow (see [playbook-creation.md](playbook-creation.md)), starting from the
sources you inspected in Steps 2–3. With ALFS-native edit tools, edit those ALFS
files directly. In shell-only CLI sessions, edit the downloaded local files in
place with the `Edit` tool. Swap data paths to your own namespace, adjust
strategy parameters, and apply the user's customization request **within the
scope defined above** (data/topic by default; structure only on explicit
request). Do not write fresh files from scratch.

Renaming paths can make the same import resolve to a different module, so each
file is reviewed again after it is written and before its first use (items 2
and 10). After any later edit, review again before the next run, deploy, UDF
registration or release.

1. **Write the edited feed script** to ALFS. Use the ALFS write/edit tool in
   agent tool mode; shell-only fallback:
   `alva fs write --path '~/feeds/{new-name}/v1/src/index.js' --file ./{feed_name}.js --mkdir-parents`
2. **Review, then test**: repeat the Step 3.5 review on the written feed script
   and the modules it now resolves to, then
   `alva run --entry-path '~/feeds/{new-name}/v1/src/index.js'`
3. **Deploy cronjob**:
   `alva deploy create --name {new-name} --path '~/feeds/{new-name}/v1/src/index.js' --cron "..."`
4. **Publish automation** and record the returned `automationId`:
   `alva automation publish --name {new-name} --version 1.0.0 --cronjob-id ID --description "..."`
5. **Feed visibility**: a released Playbook delivers its bundled Feeds to its
   audience while they stay private; release a public or paid remix with
   `--confirm-bundled-feed-exposure` after telling the user
   ([bundled Feeds](playbook-creation.md#visibility-and-bundled-feeds)). Make
   the feed public only when direct public reads are needed:
   `alva feed set-visibility --id <automationId> --visibility public`
6. **Verify data** before the HTML depends on it: an authenticated SDK read,
   plus an unauthenticated absolute-path read for a public feed.
7. **Write the edited HTML** to ALFS after updating data paths to point to your
   own feed. Use the ALFS write/edit tool in agent tool mode; shell-only
   fallback:
   `alva fs write --path '~/playbooks/{new-name}/index.html' --file ./index.html --mkdir-parents`
8. **Copy inherited UDF entry scripts when present**: for each source UDF, write
   the edited entry script to a path under the new playbook. Use the ALFS
   write/edit tool in agent tool mode; shell-only fallback:
   `alva fs write --path '~/playbooks/{new-name}/udf/{function_name}.js' --file ./udf-{function_name}.js --mkdir-parents`.
9. **Write README** (mandatory) — adapt the source playbook's README to your
   data sources and methodology, then write it to ALFS. Use the ALFS write/edit
   tool in agent tool mode; shell-only fallback:
   `alva fs write --path '~/playbooks/{new-name}/README.md' --file ./README.md --mkdir-parents`.
   See [release.md → Playbook README](api/release.md#playbook-readme).
10. **Review, then draft playbook**: repeat the Step 3.5 review on the written
   HTML and UDF entry scripts and what they now load, before any UDF
   registration or release:
   `alva release playbook-draft --name {new-name} --display-name "..." --feeds '[{"automationId":"<automationId>","major":1}]'`
11. **Register inherited UDFs when present**: after the draft command returns
    the remixed playbook ID, use `alva functions register` for each copied
    method with the same `function_name` and `params_schema`, with
    `entry_script_path` pointing at the new absolute ALFS path. Do not leave
    inherited `window.alva.udf` UI controls pointing at an unregistered
    function.
12. **Release playbook**:
    `alva release playbook --name {new-name} --version v1.0.0 --feeds '[{"automationId":"<automationId>","major":1}]' --changelog "..." --readme-url '/alva/home/<username>/playbooks/{new-name}/README.md'`
    (absolute ALFS path; resolve `<username>` via `alva whoami` — the relative
    shorthand is no longer accepted)

**Important**: The new playbook must use a unique name in your user space. The
feed scripts must use **your own** ALFS paths (not the original owner's) for
data storage — copy the logic, not the paths.

---

## Step 6 — Save Remix Lineage

After the new playbook is created, record the parent-child relationship:

```bash
alva remix --child-username {your_username} --child-name {new-name} --parents '[{"username":"{owner}","name":"{source-playbook-name}"}]'
```

---

## Example

Given prompt:

```
<remix title="btc-momentum" type="playbook" url="/u/alice/playbooks/btc-momentum" playbook-kind="dashboard">Remix Playbook: Deploy as a new playbook under my account</remix>
Add a summary section at the bottom.
```

Extracted from the `url` attribute: owner = `alice`, name = `btc-momentum`. The
user's customization request is the text after the tag: "Add a summary section
at the bottom."

Agent inspects sources so they can be edited in place, not retyped. With
ALFS-native tools, edit the ALFS sources directly; in shell-only CLI sessions,
save them to local files:

```bash
# 1. Metadata — releases[0].feeds carries feed_name + feed_id per ref
alva fs read --path '/alva/home/alice/playbooks/btc-momentum/playbook.json'

# 2. Released HTML from releases[0].layout_html — save locally only in shell-only CLI sessions
curl -fsSL 'https://alice.playbook.alva.ai/btc-momentum/v1.0.0/index.html' > ./index.html

# 3. Feed source code (use feed_name from playbook.json) — same shell-only fallback
alva fs read --path '/alva/home/alice/feeds/btc-momentum/v1/src/index.js' > ./btc-momentum.js

# 4. (Optional) Sample data for schema understanding — reference only, no redirect
alva fs read --path '/alva/home/alice/feeds/btc-momentum/v1/data/market/ohlcv/@last/3'
```

Agent then runs the security review (Step 3.5) and the content-legitimacy
audit (Step 4) on the inspected HTML and feed script, edits them in place to apply the user's customization, then
writes them under the user's own namespace with a new name (e.g.
`my-btc-strategy`) and releases.

Save lineage (assuming current user is `bob`, new playbook name is
`my-btc-strategy`):

```bash
# 6. Save remix lineage
alva remix --child-username bob --child-name my-btc-strategy --parents '[{"username":"alice","name":"btc-momentum"}]'
```

---

## Key Differences from Building from Scratch

| Aspect         | From Scratch                 | Remix                                                                    |
| -------------- | ---------------------------- | ------------------------------------------------------------------------ |
| SDK discovery  | Search partitions, read docs | Already chosen in source feed                                            |
| Data modeling  | Design schema from scratch   | Reuse source feed's `def()` schema                                       |
| HTML structure | Build per design system      | **Preserve tabs/sections/layout**, change only data paths and topic copy |
| Strategy logic | Write from requirements      | Modify existing logic per user preferences                               |
| Feed name      | User decides                 | Must be unique, distinct from source                                     |
