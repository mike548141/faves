// Browser slots: a machine-wide cap on how many Chromes the browser checks run
// at once (roadmap 340/010, the contention half).
//
// WHY THIS EXISTS. The harness already refuses to let a starved run pass for a
// regression (HARNESS ERROR, the whole-check retry), but it cannot make a
// loaded laptop less loaded — and the load is largely the checks themselves:
// several sessions, several worktrees, each launching its own Chrome, up to ten
// at a time on a twelve-core machine. A check that waits its turn is slower to
// start and far less likely to be starved mid-run, which is the failure that
// reads like a regression. So the wait goes BEFORE the browser exists.
//
// WHY LOCK FILES IN ONE DIRECTORY. The contention is across processes that
// share nothing but the machine, so the only common ground is the filesystem.
// `open(..., "wx")` is an atomic exclusive create on every platform we run on,
// which makes "take slot i" a single syscall with no daemon and no npm
// dependency (zero-build rule). The directory is under os.tmpdir(), which is
// per-user on macOS — the right scope, one person's laptop. FAVES_SLOT_DIR
// overrides it for a session whose TMPDIR is a private scratch path and would
// otherwise only ever compete with itself.
//
// WHY A PID IN THE LOCK. SIGKILL cannot be caught (CLAUDE.md says as much about
// profile directories), so a killed check leaves its lock behind. A lock whose
// pid is no longer alive is therefore stale, and the next acquirer removes it —
// the same "guess from the outside, under-delete" stance the profile sweep
// takes. PID reuse can make a dead holder look alive; that errs towards waiting
// (and then the timeout names the holder), never towards two holders.
//
// ONE SLOT PER PROCESS, NOT PER CHROME. sync_check drives two browsers from one
// node process; a per-Chrome slot would let it deadlock against itself at a cap
// of 1. The process takes one lock when its first browser is wanted and keeps it
// until its last leased browser is stopped.

import {
  closeSync,
  linkSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  renameSync,
  statSync,
  unlinkSync,
  writeSync,
} from "node:fs";
import { cpus, tmpdir } from "node:os";
import { basename, join } from "node:path";

const DEFAULT_WAIT_MS = 15 * 60_000;
const POLL_MS = 500;
// A lock this young whose body we cannot parse is a peer between `open` and
// `write`, not a corpse; older than this it is one.
const TORN_WRITE_GRACE_MS = 2000;

/** The wait ran out. Exit 2 (the harness's word for "the machine, not the
 *  site"): a full machine says nothing about what the checks would have found.
 *  A class of its own so `exitFromError` can say so without a stack trace. */
export class SlotTimeoutError extends Error {
  constructor(message, holders) {
    super(message);
    this.name = "SlotTimeoutError";
    this.holders = holders;
  }
}

/** Cap and wait from the environment. A cap of 0 turns the whole thing off.
 *  Unparseable values fall back to the default rather than to "off": a typo must
 *  not silently remove the protection. */
export function slotConfigFromEnv(env = process.env, cpuCount = cpus().length) {
  const int = (v) => (/^\d+$/.test(String(v ?? "").trim()) ? Number(v) : null);
  const cap = int(env.FAVES_BROWSER_SLOTS) ?? Math.max(2, Math.floor(cpuCount / 4));
  const waitMs = int(env.FAVES_SLOT_WAIT_MS) ?? DEFAULT_WAIT_MS;
  const dir = env.FAVES_SLOT_DIR || join(tmpdir(), "faves-browser-slots");
  return { cap, waitMs, dir };
}

function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    // EPERM means it exists and is somebody else's — alive. Only ESRCH is dead.
    return err?.code !== "ESRCH";
  }
}

function readLock(path) {
  try {
    const text = readFileSync(path, "utf8");
    const info = JSON.parse(text);
    return Number.isInteger(info?.pid) ? info : null;
  } catch {
    return null;
  }
}

function isStale(path, now) {
  const info = readLock(path);
  if (info) return !pidAlive(info.pid);
  try {
    return now() - statSync(path).mtimeMs > TORN_WRITE_GRACE_MS;
  } catch {
    return false; // vanished under us — the next create attempt will tell
  }
}

/**
 * Remove a stale lock without the two-reclaimers race: `unlink` after a check
 * can delete the FRESH lock a faster peer just created in its place. Renaming
 * first is atomic, and re-reading the renamed file tells us whether we moved
 * the corpse or someone's live lock — the latter is put straight back.
 */
function reclaim(path, now) {
  const aside = `${path}.stale-${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    renameSync(path, aside);
  } catch {
    return; // a peer reclaimed it first
  }
  const moved = readLock(aside);
  if (moved && pidAlive(moved.pid)) {
    try {
      linkSync(aside, path); // fails if a newer lock exists, which is fine
    } catch {
      /* best effort: the holder's own release is pid-checked */
    }
  }
  try {
    unlinkSync(aside);
  } catch {
    /* already gone */
  }
}

/**
 * Build a slot pool. Everything environmental is injectable so the test can
 * run it against a throwaway directory with a fake clock.
 *
 * `acquire()` resolves to a lease whose `release()` is idempotent. A process
 * holds ONE lock file however many leases are outstanding.
 */
export function createSlots({
  dir,
  cap,
  waitMs = DEFAULT_WAIT_MS,
  pollMs = POLL_MS,
  label = basename(process.argv[1] ?? "check"),
  pid = process.pid,
  log = (line) => console.log(line),
  now = Date.now,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
} = {}) {
  let held = null; // { path, slot }
  let leases = 0;
  // Bumped by releaseAll so a lease handed out before it cannot, when released
  // late, decrement the count of leases handed out after it.
  let generation = 0;

  const slotPath = (i) => join(dir, `slot-${i}.lock`);

  function holders() {
    let names = [];
    try {
      names = readdirSync(dir).filter((n) => /^slot-\d+\.lock$/.test(n));
    } catch {
      return [];
    }
    return names
      .map((n) => ({ name: n, info: readLock(join(dir, n)) }))
      .filter((h) => h.info)
      .map((h) => ({ slot: h.name, pid: h.info.pid, script: h.info.script ?? "?", started: h.info.started }));
  }

  function describe(list) {
    return list.length ? list.map((h) => `${h.pid}: ${h.script}`).join(", ") : "holders unreadable";
  }

  function tryTake() {
    mkdirSync(dir, { recursive: true });
    for (let i = 0; i < cap; i++) {
      const path = slotPath(i);
      for (let attempt = 0; attempt < 2; attempt++) {
        let fd;
        try {
          fd = openSync(path, "wx");
        } catch (err) {
          if (err?.code !== "EEXIST") throw err;
          if (attempt === 0 && isStale(path, now)) {
            reclaim(path, now);
            continue; // one more go at this slot now it is clear
          }
          break; // genuinely held — try the next slot
        }
        try {
          writeSync(fd, JSON.stringify({ pid, started: new Date(now()).toISOString(), script: label }));
        } finally {
          closeSync(fd);
        }
        return { path, slot: i };
      }
    }
    return null;
  }

  function makeLease() {
    leases++;
    const mine = generation;
    let done = false;
    return {
      release() {
        if (done) return;
        done = true;
        if (mine !== generation) return;
        leases--;
        if (leases === 0) dropLock();
      },
    };
  }

  function dropLock() {
    if (!held) return;
    const { path } = held;
    held = null;
    // Only remove a lock that is still ours: a stale-reclaim by a peer that
    // misjudged us dead must not have us delete the peer's replacement.
    const info = readLock(path);
    if (info && info.pid !== pid) return;
    try {
      unlinkSync(path);
    } catch {
      /* already gone */
    }
  }

  return {
    async acquire() {
      if (cap <= 0) return { release() {} };
      if (held) return makeLease();
      const started = now();
      let announced = false;
      for (;;) {
        const got = tryTake();
        if (got) {
          held = got;
          if (announced) {
            log(`  ⏳ SLOT WAIT over — got browser slot ${got.slot + 1} of ${cap} after ${((now() - started) / 1000).toFixed(1)}s`);
          }
          return makeLease();
        }
        const waited = now() - started;
        if (waited >= waitMs) {
          const list = holders();
          throw new SlotTimeoutError(
            `no free browser slot after ${(waited / 1000).toFixed(0)}s — all ${cap} held (${describe(list)})`,
            list
          );
        }
        if (!announced) {
          announced = true;
          const mins = waitMs % 60_000 === 0 ? `${waitMs / 60_000} min` : `${(waitMs / 1000).toFixed(0)}s`;
          log(
            `  ⏳ SLOT WAIT  ${cap === 1 ? "the 1 browser slot is" : `all ${cap} browser slots are`} held (${describe(holders())});` +
              ` waiting up to ${mins} — FAVES_BROWSER_SLOTS raises the cap`
          );
        }
        await sleep(pollMs);
      }
    },
    /** Synchronous and unconditional: for the exit handler, where nothing async
     *  runs. Outstanding leases become inert (their release is then a no-op). */
    releaseAll() {
      generation++;
      leases = 0;
      dropLock();
    },
    holders,
  };
}

let shared = null;
/** The process-wide pool, built lazily from the environment on first use so a
 *  tool that sets FAVES_BROWSER_SLOTS before launching is honoured. */
export function sharedSlots() {
  return (shared ??= createSlots(slotConfigFromEnv()));
}
