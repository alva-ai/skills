import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";

// Runs the alva run scripts printed in data-skills.md against a fake jagent
// runtime, so the documented error handling is checked by execution, not text.
const doc = readFileSync(
  new URL("../../skills/alva/references/data-skills.md", import.meta.url),
  "utf8",
);

function extractScript(marker) {
  // Shell single quotes cannot appear inside these scripts, so a script ends at
  // the next quote whether or not `--args` follows.
  const blocks = [...doc.matchAll(/alva run --code '([^']*)'/gu)].map((m) => m[1]);
  const found = blocks.filter((b) => b.includes(marker));
  assert.equal(found.length, 1, `expected one script containing ${marker}`);
  return found[0];
}

const discovery = extractScript("/api/v1/alva/endpoint-docs");
const shared = extractScript("Array.isArray(args.queries)");
const arraysCall = extractScript("// from the endpoint document");

function response(status, body, { badJson = false } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json() {
      if (badJson) throw new SyntaxError("Unexpected token <");
      return body;
    },
  };
}

const NOW_MS = Date.UTC(2026, 0, 15, 12);
const NOW = NOW_MS / 1000;

class FixedDate extends Date {
  static now() {
    return NOW_MS;
  }
}

function run(code, args, fetchImpl) {
  const calls = [];
  const modules = {
    "net/http": {
      fetch: async (url, init) => {
        calls.push({ url, init });
        return fetchImpl(url, init);
      },
    },
    env: { args },
    "secret-manager": { loadPlaintext: () => "test-jwt" },
  };
  const require = (name) => {
    if (!(name in modules)) throw new Error(`unexpected module ${name}`);
    return modules[name];
  };
  const raw = new Script(code).runInNewContext({ require, Date: FixedDate });
  // Copy into this realm so deepStrictEqual compares plain host objects.
  const result = Promise.resolve(raw).then((value) => JSON.parse(JSON.stringify(value)));
  return { result, calls };
}

test("discovery keeps endpoint and skill documents on a MATCH", async () => {
  const { result, calls } = run(discovery, { query: "NVDA insider sales over the last 90 days" }, () =>
    response(200, {
      data: [
        {
          endpoint: "arrays-data-api-insider/insider-trades",
          skill: "arrays-data-api-insider",
          name: "insider-trades",
          description: "Insider trades",
          content: "GET /api/v1/insider/trades",
        },
      ],
      metadata: {
        skill_documents: [{ skill: "arrays-data-api-insider", description: "d", content: "shared rules" }],
      },
    }),
  );
  const out = await result;
  assert.equal(out.result, "MATCH");
  assert.deepEqual(out.endpoints, [
    { endpoint: "arrays-data-api-insider/insider-trades", content: "GET /api/v1/insider/trades" },
  ]);
  assert.deepEqual(out.skills, [{ skill: "arrays-data-api-insider", content: "shared rules" }]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.method, "POST");
  assert.deepEqual(JSON.parse(calls[0].init.body), { query: "NVDA insider sales over the last 90 days" });
});

test("discovery passes NO_MATCH through without documents", async () => {
  const { result } = run(discovery, { query: "weather in Paris" }, () =>
    response(200, { data: [], metadata: { result_type: "NO_MATCH" } }),
  );
  const out = await result;
  assert.equal(out.result, "NO_MATCH");
  assert.deepEqual(out.endpoints, []);
});

test("discovery never reports a bad 200 response as a MATCH", async () => {
  const bad = [
    response(200, undefined, { badJson: true }),
    response(200, { data: [] }),
    response(200, { data: [], metadata: { result_type: "SOMETHING_NEW" } }),
    response(200, { data: [], metadata: { result_type: "MATCH" } }),
    response(200, { metadata: {} }),
    // A MATCH must carry each endpoint's parent skill document.
    response(200, {
      data: [{ endpoint: "a/b", skill: "a", name: "b", description: "", content: "doc" }],
      metadata: {},
    }),
    response(200, {
      data: [{ endpoint: "a/b", skill: "a", name: "b", description: "", content: "doc" }],
      metadata: { skill_documents: [{ skill: "other", content: "rules" }] },
    }),
    response(200, {
      data: [
        { endpoint: "a/b", skill: "a", name: "b", description: "", content: "doc" },
        { endpoint: "a/c", skill: "a", name: "c", description: "" },
      ],
      metadata: { skill_documents: [{ skill: "a", content: "rules" }] },
    }),
    // Missing skill on both sides must not match by undefined === undefined.
    response(200, {
      data: [{ endpoint: "a/b", content: "doc" }],
      metadata: { skill_documents: [{ content: "rules" }] },
    }),
    // The endpoint must name a file inside its skill.
    response(200, {
      data: [{ endpoint: "a/", skill: "a", name: "", description: "", content: "doc" }],
      metadata: { skill_documents: [{ skill: "a", content: "rules" }] },
    }),
    // The endpoint must belong to the skill it names.
    response(200, {
      data: [{ endpoint: "x/b", skill: "a", name: "b", description: "", content: "doc" }],
      metadata: { skill_documents: [{ skill: "a", content: "rules" }] },
    }),
    response(200, {
      data: [{ endpoint: "a/b", skill: "a", name: "b", description: "", content: "doc" }],
      metadata: { result_type: "NO_MATCH", skill_documents: [{ skill: "a", content: "rules" }] },
    }),
  ];
  for (const r of bad) {
    const { result } = run(discovery, { query: "VIX daily closes" }, () => r);
    await assert.rejects(result, /Unexpected/u);
  }
});

test("discovery reports the HTTP status on errors", async () => {
  const { result } = run(discovery, { query: "VIX daily closes" }, () =>
    response(401, { error: { code: "UNAUTHORIZED" } }),
  );
  await assert.rejects(result, /Arrays HTTP 401/u);
});

test("a mixed batch keeps the successful entries", async () => {
  const { result, calls } = run(
    shared,
    {
      queries: [
        { path: "/api/v1/ok" },
        { path: "/api/v1/network" },
        { path: "/api/v1/http" },
        { path: "/not-arrays" },
        { path: "/api/v1/window", recent_days: 999 },
        { path: "/api/v1/keys", recent_days: 2, time_keys: ["since"] },
        { path: "/api/v1/keys", recent_days: 2, time_keys: ["start_time", "start_time"] },
      ],
    },
    (url) => {
      if (url.endsWith("/api/v1/network")) throw new Error("socket hang up");
      if (url.endsWith("/api/v1/http")) return response(500, { error: "boom" });
      return response(200, { data: [{ v: 1 }] });
    },
  );
  const out = await result;
  assert.equal(out.length, 7);
  assert.deepEqual(out[0], { path: "/api/v1/ok", data: [{ v: 1 }] });
  assert.match(out[1].error, /socket hang up/u);
  assert.match(out[2].error, /Arrays HTTP 500/u);
  assert.match(out[3].error, /Expected an Arrays \/api\/v1\/ path/u);
  assert.match(out[4].error, /recent_days must be 1-400/u);
  assert.equal(out[4].path, "/api/v1/window");
  assert.match(out[5].error, /time_keys must be two parameter names/u);
  assert.match(out[6].error, /time_keys must be two parameter names/u);
  assert.equal(calls.filter((c) => c.url.includes("/api/v1/keys")).length, 0);
});

test("a single query still throws on failure", async () => {
  const { result } = run(shared, { path: "/api/v1/network" }, () => {
    throw new Error("socket hang up");
  });
  await assert.rejects(result, /socket hang up/u);
});

test("recent_days appends a past window ending now under time_keys", async () => {
  const { result, calls } = run(shared, { path: "/api/v1/x?q=a", recent_days: 2, time_keys: ["since", "until"] }, () =>
    response(200, { data: [] }),
  );
  const out = await result;
  assert.equal(out.path, `/api/v1/x?q=a&since=${NOW - 2 * 86400}&until=${NOW}`);
  assert.equal(calls[0].url, "https://data-tools.prd.arrays.org" + out.path);
});

test("next_days appends a forward window starting now", async () => {
  const { result } = run(shared, { path: "/api/v1/stocks/earnings-calendar?symbol=NVDA", next_days: 30 }, () =>
    response(200, { data: [] }),
  );
  const out = await result;
  assert.equal(
    out.path,
    `/api/v1/stocks/earnings-calendar?symbol=NVDA&start_time=${NOW}&end_time=${NOW + 30 * 86400}`,
  );
});

test("recent_days with next_days spans both sides of now", async () => {
  const { result } = run(shared, { path: "/api/v1/e", recent_days: 7, next_days: 14 }, () =>
    response(200, { data: [] }),
  );
  const out = await result;
  assert.equal(out.path, `/api/v1/e?start_time=${NOW - 7 * 86400}&end_time=${NOW + 14 * 86400}`);
});

test("current_price is a seven-day window ending now", async () => {
  const { result } = run(shared, { path: "/api/v1/stocks/kline?symbol=AAPL&interval=1d", current_price: true }, () =>
    response(200, { data: [] }),
  );
  const out = await result;
  assert.equal(
    out.path,
    `/api/v1/stocks/kline?symbol=AAPL&interval=1d&start_time=${NOW - 7 * 86400}&end_time=${NOW}`,
  );
});

// Recipes 11-14 are copied Arrays contracts; their examples must keep calling
// real endpoints with parameters those endpoints accept (from the published
// arrays-skills references), through the shared script.
const MACRO_HISTORICAL = { required: ["symbol", "start_time", "end_time"], allowed: ["sort_order"] };
const MACRO_REAL_TIME = { required: ["symbol"], allowed: [] };
const RECIPE_CONTRACTS = {
  // Browsing (no update window) requires the publication-time window.
  "/api/v1/stocks/market-news": {
    required: ["start_time", "end_time"],
    allowed: ["symbol", "topic", "source", "sort_by_type", "sort_by", "limit", "offset"],
  },
  "/api/v1/stocks/tv-news": {
    required: ["start_time", "end_time"],
    allowed: ["symbol", "industry", "limit"],
  },
  "/api/v1/stocks/earnings-calendar": {
    required: [],
    allowed: ["symbol", "start_time", "end_time", "limit", "offset", "sort_order"],
  },
  "/api/v1/macro/treasury-rates": { required: [], allowed: ["start_time", "end_time"] },
  "/api/v1/macro/index/real-time": MACRO_REAL_TIME,
  "/api/v1/macro/commodity/real-time": MACRO_REAL_TIME,
  "/api/v1/macro/forex/real-time": MACRO_REAL_TIME,
  "/api/v1/macro/index/historical": MACRO_HISTORICAL,
  "/api/v1/macro/commodity/historical": MACRO_HISTORICAL,
  "/api/v1/macro/forex/historical": MACRO_HISTORICAL,
};

test("recipe 11-14 examples call known endpoints with accepted parameters", async () => {
  const start = doc.indexOf("### 11. ");
  const end = doc.indexOf("\n## ", start);
  assert.ok(start > 0 && end > start);
  const section = doc.slice(start, end);
  const examples = [...section.matchAll(/^[ \t]*```json\n([\s\S]*?)\n[ \t]*```/gmu)].map((m) => JSON.parse(m[1]));
  assert.ok(examples.length >= 4, "expected an example per recipe");
  const seen = new Set();
  for (const args of examples) {
    const { result, calls } = run(shared, args, () => response(200, { data: [] }));
    const out = await result;
    for (const entry of Array.isArray(out) ? out : [out]) assert.equal(entry.error, undefined, entry.path);
    for (const { url } of calls) {
      const u = new URL(url);
      assert.equal(u.origin, "https://data-tools.prd.arrays.org");
      const contract = RECIPE_CONTRACTS[u.pathname];
      assert.ok(contract, `unknown endpoint ${u.pathname}`);
      const keys = [...u.searchParams.keys()];
      for (const key of keys) {
        assert.ok(
          contract.required.includes(key) || contract.allowed.includes(key),
          `${u.pathname} does not take ${key}`,
        );
      }
      for (const key of contract.required) assert.ok(u.searchParams.get(key), `${u.pathname} needs ${key}`);
      assert.equal(u.searchParams.has("start_time"), u.searchParams.has("end_time"), `${u.pathname} window`);
      if (u.searchParams.has("start_time")) {
        assert.ok(Number(u.searchParams.get("start_time")) < Number(u.searchParams.get("end_time")));
      }
      seen.add(u.pathname);
    }
  }
  for (const path of [
    "/api/v1/stocks/market-news",
    "/api/v1/stocks/tv-news",
    "/api/v1/stocks/earnings-calendar",
    "/api/v1/macro/treasury-rates",
    "/api/v1/macro/index/real-time",
    "/api/v1/macro/forex/historical",
  ]) {
    assert.ok(seen.has(path), `no example calls ${path}`);
  }
});

test("Arrays call script sends the documented GET and returns the data rows", async () => {
  const rows = Array.from({ length: 25 }, (_, i) => ({ symbol: "AAPL", date: `2026-01-${i + 1}` }));
  const { result, calls } = run(arraysCall, {}, () => response(200, { success: true, data: rows }));
  const out = await result;
  assert.equal(out.count, 25);
  assert.equal(out.rows.length, 20);
  assert.equal(calls.length, 1);
  const url = new URL(calls[0].url);
  assert.equal(url.origin + url.pathname, "https://data-tools.prd.arrays.org/api/v1/stocks/dividends");
  assert.equal(url.searchParams.get("symbol"), "AAPL");
  assert.equal(url.searchParams.get("time_type"), "PAYMENT_DATE");
  assert.equal(url.searchParams.get("start_time"), String(Date.parse("2026-06-01T00:00:00Z") / 1000));
  assert.equal(url.searchParams.get("end_time"), String(NOW + 180 * 86400));
  assert.equal(calls[0].init.headers.Authorization, "Bearer test-jwt");
  assert.equal(calls[0].init.method, undefined);
});

test("Arrays call script passes the endpoint's pagination through", async () => {
  const rows = Array.from({ length: 20 }, (_, i) => ({ id: i }));
  const more = { has_more: true, next_cursor: "c2" };
  const page = await run(arraysCall, {}, () => response(200, { success: true, data: rows, pagination: more })).result;
  assert.deepEqual(page.pagination, more);
  const last = await run(arraysCall, {}, () => response(200, { success: true, data: rows, pagination: { has_more: false } })).result;
  assert.deepEqual(last.pagination, { has_more: false });
});

test("Arrays call script reports the status and detail of a failed call", async () => {
  const { result } = run(arraysCall, {}, () =>
    response(400, { code: "VALIDATION_ERROR", message: "Parameter validation failed" }),
  );
  await assert.rejects(result, /Arrays HTTP 400 "Parameter validation failed"/);
  const bad = run(arraysCall, {}, () => response(502, undefined, { badJson: true }));
  await assert.rejects(bad.result, /^Error: Arrays HTTP 502$/);
  const shape = run(arraysCall, {}, () => response(200, { success: true }));
  await assert.rejects(shape.result, /Unexpected Arrays response/);
});

test("Arrays call script repeats the key for an array parameter", async () => {
  const code = arraysCall.replace(
    'symbol: "AAPL",',
    'symbol: "AAPL", content_type: ["original", "reply"],',
  );
  assert.notEqual(code, arraysCall);
  const { result, calls } = run(code, {}, () => response(200, { data: [] }));
  await result;
  const url = new URL(calls[0].url);
  assert.deepEqual(url.searchParams.getAll("content_type"), ["original", "reply"]);
  assert.equal(url.searchParams.get("symbol"), "AAPL");
});

test("Arrays call script drops empty parameters and joins onto a path query", async () => {
  const code = arraysCall
    .replace('"/api/v1/stocks/dividends"', '"/api/v1/stocks/dividends?limit=5"')
    .replace('symbol: "AAPL",', 'symbol: "AAPL", cursor: undefined, page: null,');
  const { result, calls } = run(code, {}, () => response(200, { data: [] }));
  assert.deepEqual(await result, { count: 0, rows: [] });
  const url = new URL(calls[0].url);
  assert.equal(url.searchParams.get("limit"), "5");
  assert.equal(url.searchParams.get("symbol"), "AAPL");
  assert.equal(url.searchParams.has("cursor"), false);
  assert.equal(url.searchParams.has("page"), false);
});
