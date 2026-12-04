# Operational Pitfalls

Read the matching section before first use and apply it to subsequent steps.
Reuse sections already read in this session; reread when context is missing or
the runtime contract changes. Do not save these constraints for debugging.

| Before you... | Read |
| --- | --- |
| Write or run jagent code (not a common recipe or the Arrays call script) | [Runtime](#runtime) |
| Touch ALFS paths, grants, feed paths, or public reads | [ALFS And Feed Paths](#alfs-and-feed-paths) |
| Wrap a new endpoint in feed logic | [Data And Runtime Debugging](#data-and-runtime-debugging) |
| Build or edit playbook HTML/charts | [Chart And HTML](#chart-and-html) |
| Mix sources with different cadences | [Watermarks](#watermarks) |
| Scale runtime, payload, HTTP, or cron behavior | [Resource Limits](#resource-limits) |

## Runtime

- No `process`, shell, local files, or Node.js builtins other than `path`,
  `url`, `crypto`, and `buffer` in jagent runtime.
  Top-level `await`, timers, and global `fetch` are available. Use
  [jagent-runtime.md](jagent-runtime.md).
- On `ReferenceError: <X> is not defined`, rewrite for the jagent runtime
  instead of retrying the same code.
- Use `require("net/http")` for HTTP.
- Use `require("alfs")` with absolute `/alva/home/<username>/...` paths.
- altra2 `run()` is async; always `await` it and check `status` before reading results.
  Legacy `FeedAltra.run()` is async too.
- V8 heap is 256 MB by default. For memory-heavy `alva run`, use
  `--max-heap-size-mb <mb>` up to 2048.

### Reading `alva run` Output

- End the script with the value itself (an object or array), not
  `JSON.stringify(value)`. `alva run` already prints `result` as JSON; a
  stringified return only adds a layer of escaping to read back.
- Return only what the next step needs: a slice, counts, or the fields you are
  checking. Every printed byte stays in the conversation.
- When a result is large or you will inspect it more than once, produce it once
  and query the stored copy instead of re-running the script.
  - Shell sessions: redirect stdout to a file, then query it with `jq -c`.

    ```bash
    alva run --local-file ./research.js > research.json
    jq -c '{status, error}' research.json
    jq -c '.result.income[:4]' research.json
    ```

  - [ALFS-native agent tool mode](preflight.md#alfs-native-agent-tool-mode)
    (no shell): the script writes the full result to ALFS and returns only the
    path and a summary. Later reads are short scripts that return a slice.

    ```javascript
    // end of the research script
    const out = home + "/tmp/research.json";
    (async () => {
      await alfs.writeFile(out, JSON.stringify(data));
      return { path: out, income: data.income.length };
    })();
    ```

    ```bash
    alva run --code 'const alfs = require("alfs"); (async () => JSON.parse(await alfs.readFile("/alva/home/<username>/tmp/research.json")).income.slice(0, 4))();'
    ```

## ALFS And Feed Paths

- Quote `~` paths in shell commands so local shell expansion does not rewrite
  them.
- Public reads require absolute paths such as `/alva/home/<username>/...`.
- `@last` returns chronological oldest-first order.
- `last(N)` limits unique timestamps, not records.
- Feed SDK mounts output under `<feedPath>/data/`; do not create a group named
  `data` unless you really want `data/data/...`.
- If ALFS returns `PERMISSION_DENIED` for all operations, provision home with
  `alva fs mkdir --path '~/'`.

## Data And Runtime Debugging

Before building a full feed around a new endpoint, run a small shape check via
`alva run` and print a short JSON slice. Verify actual response nesting before
writing parser logic.

Development-only reset examples:

```bash
alva fs remove --path '~/feeds/my-feed/v1/data/market/ohlcv' --recursive
alva fs remove --path '~/feeds/my-feed/v1/data/market' --recursive
alva fs remove --path '~/feeds/my-feed/v1/data' --recursive
```

Do not use destructive resets in production.

## Chart And HTML

- ECharts in a hidden tab measures `0×0`; resize every instance in the newly
  shown panel on tab switch, per the canonical handler in
  [design-components.md](design-components.md) (lint enforces it).
- Covered US equities and crypto latest/realtime price answers need intraday
  klines; daily-level bars and closes are not current-price sources.
- ECharts date axes should use `type: 'time'`, not raw epoch values as category
  labels.
- ECharts in tabs or hidden containers must initialize/resize through
  `requestAnimationFrame`; the design contract checks this.
- Graph series need validated node names, unique nodes, and edges whose
  `source`/`target` match existing node names.
- Allocate enough chart height. Heatmaps need at least `max(300px, rows * 40px)`;
  primary overview charts should usually be at least 400px.

## Watermarks

Use separate `ctx.kv` watermarks for sources with different update cadences
such as ETF OHLCV, VIX, and CPI. A shared watermark can permanently filter out
slower sources after the first run.

## Resource Limits

| Resource | Limit |
| --- | --- |
| V8 heap per execution | 256 MB default; `--max-heap-size-mb` up to 2048 MB |
| Write payload | 10 MB per request |
| HTTP response body | 128 MB |
| Minimum cron interval | 1 minute |
