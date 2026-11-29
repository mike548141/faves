// The browser-slot cap (roadmap 340/010, contention half): checks across every
// process on the machine wait for one of N lock files before launching Chrome.
//
// 🔑 NO CHROME HERE. The pool is exercised directly against a throwaway
// directory; "another process" is a second pool instance in this one (the lock's
// pid test only asks whether the pid is alive, and ours is), except where the
// case is precisely about a DEAD process, which uses a real child that is
// really SIGKILLed — the one exit no handler can see.
//
// 🚩 WHAT A GREEN RUN CANNOT SHOW: that two real browser checks queue behind one
// another on a loaded laptop. That is demonstrated by hand and recorded in the
// roadmap item; the launch-retry test is the one that runs a real launchChrome
// (with a fake browser) through the slot path.

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SlotTimeoutError, createSlots, slotConfigFromEnv } from "../tools/lib/slots.mjs";

const SLOTS_URL = new URL("../tools/lib/slots.mjs", import.meta.url).href;
const BROWSER_URL = new URL("../tools/lib/browser.mjs", import.meta.url).href;

function scratch() {
  return mkdtempSync(join(tmpdir(), "faves-slots-test-"));
}
const quiet = { log: () => {}, pollMs: 5 };
const locks = (dir) => (existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith(".lock")).sort() : []);

/** A pid that is certainly dead: a child that has already exited. */
function deadPid() {
  const r = spawnSync(process.execPath, ["-e", "process.stdout.write(String(process.pid))"], { encoding: "utf8" });
  return Number(r.stdout);
}

test("acquires up to the cap, one lock file each, naming holder and check", async () => {
  const dir = scratch();
  try {
    const pools = [0, 1, 2].map((i) => createSlots({ dir, cap: 3, label: `check_${i}`, ...quiet }));
    for (const p of pools) await p.acquire();
    assert.deepEqual(locks(dir), ["slot-0.lock", "slot-1.lock", "slot-2.lock"]);
    const held = pools[0].holders();
    assert.deepEqual(held.map((h) => h.script).sort(), ["check_0", "check_1", "check_2"]);
    assert.ok(held.every((h) => h.pid === process.pid));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the cap+1th waits, says so once, and gets the slot when one is released", async () => {
  const dir = scratch();
  try {
    const lines = [];
    const a = createSlots({ dir, cap: 2, label: "holder_a", ...quiet });
    const b = createSlots({ dir, cap: 2, label: "holder_b", ...quiet });
    const c = createSlots({ dir, cap: 2, label: "waiter_c", pollMs: 5, log: (l) => lines.push(l) });
    const leaseA = await a.acquire();
    await b.acquire();
    let got = false;
    const pending = c.acquire().then((l) => {
      got = true;
      return l;
    });
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(got, false, "must still be waiting while both slots are held");
    assert.equal(lines.filter((l) => l.includes("SLOT WAIT  all 2")).length, 1, "announced exactly once");
    assert.match(lines[0], /holder_a/);
    assert.match(lines[0], /holder_b/);
    leaseA.release();
    await pending;
    assert.equal(got, true);
    assert.ok(lines.some((l) => /SLOT WAIT over — got browser slot \d of 2 after/.test(l)));
    assert.equal(locks(dir).length, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a lock whose pid is dead is reclaimed — the SIGKILL case", async () => {
  const dir = scratch();
  try {
    const child = spawn(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `import { createSlots } from ${JSON.stringify(SLOTS_URL)};
         await createSlots({ dir: ${JSON.stringify(dir)}, cap: 1, label: "doomed" }).acquire();
         console.log("HELD"); setInterval(() => {}, 1000);`,
      ],
      { stdio: ["ignore", "pipe", "inherit"] }
    );
    await new Promise((resolve, reject) => {
      child.stdout.on("data", (d) => String(d).includes("HELD") && resolve());
      child.on("exit", () => reject(new Error("child exited before taking the slot")));
    });
    assert.deepEqual(locks(dir), ["slot-0.lock"]);
    // While it lives, the only slot is genuinely taken.
    await assert.rejects(createSlots({ dir, cap: 1, waitMs: 60, ...quiet }).acquire(), SlotTimeoutError);
    const dead = new Promise((r) => child.on("exit", r));
    child.kill("SIGKILL");
    await dead;
    assert.deepEqual(locks(dir), ["slot-0.lock"], "SIGKILL leaves the lock behind — that is the premise");
    const lines = [];
    await createSlots({ dir, cap: 1, waitMs: 2000, pollMs: 5, log: (l) => lines.push(l) }).acquire();
    assert.deepEqual(lines, [], "reclaimed at once, without ever waiting");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("stale locks left by a dead pid, and by a torn write, are both reclaimed", async () => {
  const dir = scratch();
  try {
    writeFileSync(join(dir, "slot-0.lock"), JSON.stringify({ pid: deadPid(), script: "ghost" }));
    const torn = join(dir, "slot-1.lock");
    writeFileSync(torn, "");
    const old = new Date(Date.now() - 60_000);
    utimesSync(torn, old, old);
    const a = createSlots({ dir, cap: 2, waitMs: 500, label: "a", ...quiet });
    const b = createSlots({ dir, cap: 2, waitMs: 500, label: "b", ...quiet });
    await a.acquire();
    await b.acquire();
    assert.deepEqual(a.holders().map((h) => h.script).sort(), ["a", "b"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an empty lock that is only just created is NOT stolen (peer between open and write)", async () => {
  const dir = scratch();
  try {
    writeFileSync(join(dir, "slot-0.lock"), "");
    await assert.rejects(createSlots({ dir, cap: 1, waitMs: 60, ...quiet }).acquire(), SlotTimeoutError);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("timeout throws the harness-class error, naming every holder", async () => {
  const dir = scratch();
  try {
    await createSlots({ dir, cap: 1, label: "recipe_check", ...quiet }).acquire();
    const err = await createSlots({ dir, cap: 1, waitMs: 50, label: "x", ...quiet })
      .acquire()
      .then(
        () => null,
        (e) => e
      );
    assert.ok(err instanceof SlotTimeoutError);
    assert.match(err.message, /no free browser slot after/);
    assert.match(err.message, new RegExp(`${process.pid}: recipe_check`));
    assert.equal(err.holders.length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("exitFromError maps it to exit 2 with a HARNESS ERROR line and no FAIL", () => {
  const r = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import { exitFromError } from ${JSON.stringify(BROWSER_URL)};
       import { SlotTimeoutError } from ${JSON.stringify(SLOTS_URL)};
       exitFromError(new SlotTimeoutError("no free browser slot after 1s — all 1 held (7: boot_check)", []));`,
    ],
    { encoding: "utf8" }
  );
  assert.equal(r.status, 2);
  assert.match(r.stdout, /HARNESS ERROR — no browser slot became free/);
  assert.match(r.stdout, /7: boot_check/);
  assert.doesNotMatch(r.stdout, /FAIL/);
});

test("cap 0 switches it off: no directory is made and nothing waits", async () => {
  const dir = join(scratch(), "never-made");
  try {
    const p = createSlots({ dir, cap: 0, ...quiet });
    const leases = await Promise.all([p.acquire(), p.acquire(), p.acquire()]);
    leases.forEach((l) => l.release());
    p.releaseAll();
    assert.equal(existsSync(dir), false);
  } finally {
    rmSync(join(dir, ".."), { recursive: true, force: true });
  }
});

test("one process takes ONE slot however many browsers it leases (sync_check runs two)", async () => {
  const dir = scratch();
  try {
    const p = createSlots({ dir, cap: 1, waitMs: 200, ...quiet });
    const l1 = await p.acquire();
    const l2 = await p.acquire(); // would deadlock at cap 1 if it took a second lock
    assert.deepEqual(locks(dir), ["slot-0.lock"]);
    l1.release();
    assert.deepEqual(locks(dir), ["slot-0.lock"], "still held while the second browser lives");
    l2.release();
    assert.deepEqual(locks(dir), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("release is idempotent and never lets go of a slot it does not hold", async () => {
  const dir = scratch();
  try {
    const p = createSlots({ dir, cap: 1, ...quiet });
    const lease = await p.acquire();
    lease.release();
    lease.release();
    assert.deepEqual(locks(dir), []);
    // A peer takes the slot; our stale lease and a stray releaseAll must not free it.
    const peer = createSlots({ dir, cap: 1, label: "peer", ...quiet });
    await peer.acquire();
    lease.release();
    p.releaseAll();
    assert.deepEqual(locks(dir), ["slot-0.lock"]);
    assert.equal(peer.holders()[0].script, "peer");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a lease handed out before releaseAll cannot free a slot taken after it", async () => {
  const dir = scratch();
  try {
    const p = createSlots({ dir, cap: 1, ...quiet });
    const old = await p.acquire();
    p.releaseAll();
    assert.deepEqual(locks(dir), []);
    await p.acquire();
    old.release();
    assert.deepEqual(locks(dir), ["slot-0.lock"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("config: default cap scales with cores, 0 disables, garbage falls back (not to off)", () => {
  assert.equal(slotConfigFromEnv({}, 12).cap, 3);
  assert.equal(slotConfigFromEnv({}, 4).cap, 2);
  assert.equal(slotConfigFromEnv({}, 2).cap, 2);
  assert.equal(slotConfigFromEnv({ FAVES_BROWSER_SLOTS: "0" }, 12).cap, 0);
  assert.equal(slotConfigFromEnv({ FAVES_BROWSER_SLOTS: "5" }, 12).cap, 5);
  assert.equal(slotConfigFromEnv({ FAVES_BROWSER_SLOTS: "lots" }, 12).cap, 3);
  assert.equal(slotConfigFromEnv({}, 12).waitMs, 15 * 60_000);
  assert.equal(slotConfigFromEnv({ FAVES_SLOT_WAIT_MS: "1500" }, 12).waitMs, 1500);
  assert.equal(slotConfigFromEnv({ FAVES_SLOT_DIR: "/x/y" }, 12).dir, "/x/y");
});
