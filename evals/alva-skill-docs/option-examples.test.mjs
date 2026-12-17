import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

// Runs the two copyable examples of the Deribit BTC Options section, as printed, so that what
// they do is checked and not only their wording: the contract is picked as of the backtest's
// decision time, and the strategy and its report follow fills, not the fact that an order was
// sent. @alva/altra2 is not available in this repository, so the engine here is a stand-in
// that scripts the admission and the events of each case and checks only what the example
// reports. Six cases replay what altra2 1.6.2 emitted; the settlement case is synthetic (it
// puts an expiry inside the example's hour, with the fields the engine emits at a real one).
// The same examples run on the real engine in alva-ai/sdk-monorepo
// (skills/alpi-slim-skill/test/deribit-option-examples.test.mjs).
const doc = readFileSync(
  new URL("../../skills/alva/references/altra-trading.md", import.meta.url),
  "utf8",
);
const start = doc.indexOf("## Deribit BTC Options\n");
const section = doc.slice(start, doc.indexOf("\n## ", start + 1));
const blocks = [...section.matchAll(/```javascript\n(.*?)```/gsu)].map((m) => m[1]);
const [chainCode, runCode] = blocks;
const withoutComments = (code) => code.replace(/(^|[ \t]+)\/\/ .*$/gmu, "");

const CALL = "DERIBIT_OPTION_BTC261225C60000_USD";
const FROM = Date.parse("2026-12-17T04:00:00Z") / 1000;
const minute = (m) => (FROM + m * 60) * 1000;
// Values built inside the example come from another realm: compare them by content.
const same = (actual, expected) => assert.equal(JSON.stringify(actual), JSON.stringify(expected));

test("the section has a chain example and a run example that follow its rules", () => {
  assert.equal(blocks.length, 2);
  for (const code of blocks.map(withoutComments)) {
    assert.doesNotMatch(code, /Date\.now|new Date\(\)/u);
    assert.doesNotMatch(code, /\bbought\b/u);
  }
  assert.match(runCode, /range: \{ from: "2026-12-17T04:00:00Z", to: "2026-12-17T05:00:00Z" \}/u);
});

test("the chain example picks the contract as of the start of the backtest", () => {
  // A clock that fails: reading the current time in a backtest example is look-ahead.
  class NoClockDate extends Date {
    constructor(...args) {
      if (args.length === 0) throw new Error("the example read the current time");
      super(...args);
    }
    static now() {
      throw new Error("the example read the current time");
    }
  }
  const { path, params } = new Function("Date", `${chainCode}; return { path, params };`)(
    NoClockDate,
  );
  assert.equal(path, "/api/v1/crypto/options/chain");
  assert.equal(params.symbol, "BTC");
  assert.equal(params.as_of, FROM);
  assert.equal(params.expiry_start, FROM + 7 * 86400);
  assert.equal(params.expiry_end, FROM + 45 * 86400);
});

// Fill events as altra2 1.6.2 emitted them for a 0.0007 BTC ask and for a 1 BTC ask.
test("the chain example pasted into the Calling Arrays command is valid shell and asks as of then", async () => {
  // data-skills.md wraps the whole program in a single-quoted `alva run --code '...'`: one
  // apostrophe in the pasted lines, even in a comment, ends the shell string.
  const dataSkills = readFileSync(
    new URL("../../skills/alva/references/data-skills.md", import.meta.url),
    "utf8",
  );
  const commands = [...dataSkills.matchAll(/```bash\n(alva run --code '.*?)```/gsu)]
    .map((m) => m[1])
    .filter((c) => c.includes("// from the endpoint document"));
  assert.equal(commands.length, 1);
  const template = /\n {2}const path = .*?\n {2}\};\n/su;
  assert.match(commands[0], template);
  const indented = chainCode.replace(/^(?=.)/gmu, "  ");
  const command = commands[0].replace(template, () => `\n${indented}`);
  assert.ok(command.includes("as_of: asOf"));

  const file = join(mkdtempSync(join(tmpdir(), "option-chain-")), "command.sh");
  writeFileSync(file, command);
  execFileSync("bash", ["-n", file]); // throws on a syntax error

  // The program the shell would pass, run against a fake runtime.
  const programs = [...command.matchAll(/alva run --code '([^']*)'/gu)].map((m) => m[1]);
  assert.equal(programs.length, 1);
  let requested;
  const result = await runInNewContext(programs[0], {
    require: (id) => {
      if (id === "secret-manager") return { loadPlaintext: () => "test-jwt" };
      if (id === "net/http")
        return {
          fetch: async (url) => {
            requested = new URL(url);
            return { ok: true, status: 200, json: () => ({ success: true, data: [{ trading_pair: CALL }] }) };
          },
        };
      throw new Error(`the script required ${id}`);
    },
  });
  assert.equal(result.count, 1);
  assert.equal(requested.pathname, "/api/v1/crypto/options/chain");
  assert.equal(Number(requested.searchParams.get("as_of")), FROM);
  assert.equal(Number(requested.searchParams.get("expiry_start")), FROM + 7 * 86400);
});

const fill = (m, orderId, qty, priceBtc = 0.0007) => ({
  seq: 0, at: minute(m), orderId, instrument: CALL, side: "buy", kind: "filled_at_open",
  qty, price: priceBtc * 45000, fee: priceBtc === 1 ? 2.7 : 1.96875, priceBtc, index: 45000,
});
const blocked = (m, orderId, reason) => ({
  seq: 0, at: minute(m), orderId, instrument: CALL, side: "buy", kind: "blocked", reason,
});
// Each case: how the engine admits the command, and the account and order events the
// strategy then sees at each later five-minute activation.
const cases = {
  "fills at the first snapshot": {
    admit: "accepted",
    events: [fill(5, 1, 0.5)],
    after: () => ({ held: 0.5, open: false }),
    expect: { filledQty: 0.5, fills: 1, blocked: [], notAccepted: 0 },
  },
  "blocked at 04:05 for a missing ask, filled at 04:15": {
    admit: "accepted",
    events: [blocked(5, 1, "no_quote"), fill(15, 1, 0.5)],
    after: (m) => (m < 15 ? { held: 0, open: true } : { held: 0.5, open: false }),
    expect: { filledQty: 0.5, fills: 1, blocked: ["no_quote"], notAccepted: 0 },
  },
  "never quoted": {
    admit: "accepted",
    events: [blocked(5, 1, "no_quote")],
    after: () => ({ held: 0, open: true }),
    expect: {
      filledQty: 0, fills: 0, blocked: ["no_quote"], notAccepted: 0,
    },
  },
  "cash covers 0.2 of the 0.5 ordered": {
    admit: "accepted",
    events: [fill(5, 1, 0.2, 1), blocked(10, 1, "insufficient_funds")],
    after: () => ({ held: 0.2, open: true }),
    expect: {
      filledQty: 0.2, fills: 1, blocked: ["insufficient_funds"], notAccepted: 0,
    },
  },
  "blocked until the last snapshot, filled at 05:00": {
    // The strategy never sees this fill: its last decision is taken before the order executes.
    admit: "accepted",
    events: [blocked(5, 1, "no_quote"), fill(60, 1, 0.5)],
    after: () => ({ held: 0, open: true }),
    expect: { filledQty: 0.5, fills: 1, blocked: ["no_quote"], notAccepted: 0 },
  },
  "filled, then settled in cash at expiry": {
    // Synthetic: no contract expires in this hour. A settlement closes the position with its
    // own orderId (`sell` for a long one); 4.59 is the delivery fee altra2 1.6.2 charged for
    // 0.5 contracts at a delivery price of 61,200: 0.5 × min(0.00015 × 61200, 12.5% × 1200).
    admit: "accepted",
    events: [
      fill(5, 1, 0.5),
      {
        seq: 0, at: minute(55), orderId: 2, instrument: CALL, side: "sell", kind: "settled",
        qty: 0.5, price: 1200, fee: 4.59, deliveryPrice: 61200,
      },
    ],
    after: (m) => ({ held: m < 55 ? 0.5 : 0, open: false }),
    expect: { filledQty: 0.5, heldAtEnd: 0, fills: 1, blocked: [], notAccepted: 0 },
  },
  "rejected when sent": {
    admit: "rejected",
    events: [],
    after: () => ({ held: 0, open: false }),
    expect: {
      filledQty: 0, fills: 0, blocked: [], notAccepted: 1,
    },
  },
};

/** A stand-in for @alva/altra2 that drives the example's own `decide` through one case. */
function scriptedEngine(scenario) {
  const calls = { providerPaths: [] };
  return {
    calls,
    defineStrategy: (definition) => definition,
    market: (instrument, side, quantity) => ({ kind: "market", instrument, side, quantity }),
    qty: (n) => n,
    arraysOptionProvider: (fetchPage) => ({ fetchPage }),
    async run({ strategy, range, sim, optionProvider }) {
      same(range, { from: "2026-12-17T04:00:00Z", to: "2026-12-17T05:00:00Z" });
      assert.equal(sim.baseCurrency, "USD");
      assert.equal(typeof optionProvider.fetchPage, "function");
      same(strategy.universe, [CALL]);
      same(strategy.execution, { [CALL]: "5m" });
      let state = strategy.state.initial;
      const decisions = [];
      let sent = 0;
      for (let m = 5; m <= 60; m += 5) {
        const seen = sent === 0 ? { held: 0, open: false } : scenario.after(m - 5);
        const ctx = {
          now: minute(m),
          state,
          orderEvents: [],
          account: {
            cash: 10_000,
            equity: 10_000,
            positions: seen.held > 0 ? [{ instrument: CALL, qty: seen.held }] : [],
            openOrders: seen.open ? [{ instrument: CALL, orderId: 1 }] : [],
          },
        };
        const decision = await strategy.decide(ctx);
        assert.equal(decision.kind, "decided");
        if (decision.state) state = decision.state;
        const outcomes = decision.commands.map((command, index) => {
          sent += 1;
          same(command, { kind: "market", instrument: CALL, side: "buy", quantity: 0.5 });
          return scenario.admit === "accepted"
            ? { index, kind: "market", status: "accepted", orderIds: [1], issues: [] }
            : { index, kind: "market", status: "rejected", orderIds: [], issues: [{ code: "below_lot" }] };
        });
        decisions.push({ at: ctx.now, commands: decision.commands, outcomes, reason: decision.reason });
      }
      calls.sent = sent;
      return {
        status: "complete",
        // One hour is too short for a sample: the real runs return none.
        records: { decisions, orderEvents: scenario.events, samples: [] },
        gaps: [],
      };
    },
  };
}

for (const [name, scenario] of Object.entries(cases)) {
  test(`the run example, order ${name}: one order, reported from its fills`, async () => {
    const engine = scriptedEngine(scenario);
    const result = await runInNewContext(runCode, {
      require: (id) => {
        if (id === "@alva/altra2") return engine;
        if (id === "net/http") return { fetch: async () => ({ ok: true, json: async () => ({}) }) };
        if (id === "secret-manager") return { loadPlaintext: () => "test-jwt" };
        throw new Error(`the example required ${id}`);
      },
    });
    // Whatever happens to the order, the strategy sends it once and never assumes it filled.
    assert.equal(engine.calls.sent, 1);
    const { expect } = scenario;
    assert.equal(result.filledQty, expect.filledQty);
    assert.equal(result.fills.length, expect.fills);
    same(result.blockedOrCanceled.map((e) => e.reason), expect.blocked);
    assert.equal(result.notAccepted.length, expect.notAccepted);
    if (expect.notAccepted) {
      assert.equal(result.notAccepted[0].status, "rejected");
      assert.equal(result.notAccepted[0].at, minute(5));
    }
    assert.equal(result.heldAtEnd, expect.heldAtEnd ?? expect.filledQty);
    assert.equal(result.settled.length, expect.heldAtEnd === undefined ? 0 : 1);
    assert.equal(result.lastSample, null);
    assert.equal(result.lastDecision, undefined);
    same(result.gaps, []);
  });
}
