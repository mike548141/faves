#!/usr/bin/env node
// Chatty check — how much the app TALKS (roadmap 510/250, the survey's proposal
// L: docs/reviews/2026-10-01-0418-chatty-app-survey.md). Fixed scenarios, each
// with an ASSERTED BUDGET, so the survey's numbers can be re-derived by typing
// one command and a fix that drifts back fails instead of going unnoticed.
//
//     node tools/chatty_check.mjs          # every scenario + the break-probes
//     node tools/chatty_check.mjs -v       # narrate each step
//     node tools/chatty_check.mjs --only hint   # one scenario (wire|update|hint|sync), no probes
//
// Exit 0 = every measurement within budget. 1 = a budget was exceeded.
// 2 = the browser stopped answering (tools/lib/browser.mjs) — says nothing
// about the site.
//
// WHAT IS MEASURED, AND HOW (so a number here is not a claim nobody can check):
//   · Requests and bytes — counted at the static server, for the page AND the
//     service worker (a page-side observer cannot see the worker's fetches).
//     Bytes are the response body as served, plus a gzip-6 estimate: the local
//     server has no compression, so the gzip figure is the one that resembles a
//     real deploy. Cloudflare serves brotli, so even that is an upper bound.
//   · localStorage writes — `Storage.prototype.setItem/removeItem` wrapped
//     before any page script runs. `storage` events — a SECOND tab on the same
//     origin counts what it receives; that is the cost the other tabs pay.
//   · DOM mutations — a MutationObserver on the document (childList, attributes,
//     characterData, subtree), reset just before the action under test.
//   · Sync — the REAL `worker/sync-worker.js` behind a local Node server, and
//     the browser's `fetch` for the sync endpoint redirected to it (the
//     technique sync_check.mjs documents). Since 510/340 (ADR 0151) the Worker
//     keeps each user's copies in a Durable Object: here the stand-in from
//     worker/durable-object-standin.js (real SQLite), whose rows read and
//     written are counted, over a counting KV stand-in that the object reads
//     once per user (the import) and writes as a mirror (KV_MIRROR "on", as
//     wrangler.toml ships it). Both are counted inside the Worker's own calls.
//
// BUDGETS are TODAY's measured value plus a stated margin (counts: the larger of
// +2 or +10%; bytes: +10%). They exist to CATCH A REGRESSION, not to bless
// today's cost: each row says which roadmap item should LOWER it, and the
// orchestrator tightens it when that item lands. A budget that has gone slack
// after its fix is the decorative-guard shape in reverse — lower it.
//
// 🔑 IT BREAK-PROBES ITSELF, every run. Two scenarios are re-run against an
// overlaid, deliberately chattier copy of one file (store.js re-probing storage on
// every call; sync.js asking about buckets it does not hold), and the matching
// budget MUST fail. A budget that passes both is measuring nothing.
//
// The WIRE scenario's server answers with the caching headers Pages actually
// sends (measured live 2026-10-01: four hours on js/css, ETags, 304s), so a
// revalidation shows as a bodiless 304 — 510/170's whole saving. The other
// scenarios keep the plain no-store server.
//
// 🚩 WHAT THIS CANNOT SHOW: Cloudflare Pages itself (brotli, HTTP/2, its edge
// cache), real KV or Durable Object latency, KV's eventual consistency (the
// stand-in is strictly consistent), Cloudflare's exact row-billing arithmetic
// (the stand-in counts rows a SELECT returns and rows a write changes, which
// approximates it), Safari,
// or a phone's CPU — counts are exact, byte figures are estimates, and the DOM
// numbers are changes not milliseconds. The KV scenarios are for a user with NO
// recipes (the survey's population). Browser-driven, so NOT in CI (the standing
// subset ruling) — type it.

import { mkdtemp } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

import {
  Cdp,
  Report,
  createDriver,
  exitFromError,
  launchChrome,
  sleep,
  startPagesServer,
  startServer,
  stopChrome,
  untilPresent,
} from "./lib/browser.mjs";
import worker, { SyncStore } from "../worker/sync-worker.js";
import { DurableObjectNamespaceStandIn } from "../worker/durable-object-standin.js";

const ROOT = resolve(fileURLToPath(import.meta.url), "..", "..");
const SITE = join(ROOT, "site");

const BIG_MENU = "regal-chinese-restaurant"; // 264 dishes — the survey's big menu
const SYNC_HOST = "faves-sync.cakeit.workers.dev"; // sync.js's SYNC_ENDPOINT host
// sw.js coalesces data checks inside 10 s (in memory); step past it, so what
// the warm rows measure is the PERSISTED ~3 minute window (510/180), which is
// what a real session of screens a minute or two apart meets.
const NAV_GAP_MS = 10_500;

// --- The budgets -----------------------------------------------------------
// id → { what, budget, unit, lowers }. `measured` is filled in as scenarios run.
// `lowers` names the roadmap item expected to bring the number down (or "—").
const B = {
  coldReq: { what: "cold install: requests (home page, then the worker's install)", unit: "req", budget: 0, lowers: "170 (revalidate the install)" },
  coldGz: { what: "cold install: gzip-6 estimate", unit: "KB", budget: 0, lowers: "170" },
  updReq: { what: "update install, one shell file changed: requests (sw.js check + shell + catalogue)", unit: "req", budget: 0, lowers: "—" },
  updGz: { what: "update install, one shell file changed: gzip-6 estimate", unit: "KB", budget: 0, lowers: "—" },
  warmReq: { what: "warm home load: requests", unit: "req", budget: 0, lowers: "160/180 (throttle the catalogue check)" },
  warmBytes: { what: "warm home load: response bytes", unit: "B", budget: 0, lowers: "160/180" },
  menuReq: { what: "menu open (warm, >10 s after the last page, inside the ~3 min data-check window): requests", unit: "req", budget: 0, lowers: "160/180" },
  idleReq: { what: "open menu, 4 s idle: requests", unit: "req", budget: 0, lowers: "—" },
  idleTimers: { what: "open menu, 4 s idle: timers started", unit: "n", budget: 0, lowers: "—" },
  idleMut: { what: "open menu, 4 s idle: DOM mutations", unit: "n", budget: 0, lowers: "—" },
  lsSetHome: { what: "home page load: localStorage setItem", unit: "n", budget: 0, lowers: "200 (probe once per page)" },
  lsRemHome: { what: "home page load: localStorage removeItem", unit: "n", budget: 0, lowers: "200" },
  evHome: { what: "home page load: storage events a 2nd tab receives", unit: "n", budget: 0, lowers: "200" },
  lsSetMenu: { what: "menu page load: localStorage setItem", unit: "n", budget: 0, lowers: "200" },
  lsRemMenu: { what: "menu page load: localStorage removeItem", unit: "n", budget: 0, lowers: "200" },
  evMenu: { what: "menu page load: storage events a 2nd tab receives", unit: "n", budget: 0, lowers: "200" },
  mutHeart: { what: `one heart on ${BIG_MENU}: DOM mutations`, unit: "n", budget: 0, lowers: "150 (no per-dish re-render)" },
  mutUnheart: { what: "un-heart: DOM mutations", unit: "n", budget: 0, lowers: "150" },
  mutRating: { what: "one rating step: DOM mutations", unit: "n", budget: 0, lowers: "150" },
  hintHidden: { what: "home page hidden 15 s: DOM mutations", unit: "n", budget: 0, lowers: "230 (pause when hidden)" },
  hintTimersHidden: { what: "home page hidden 15 s: timers started", unit: "n", budget: 0, lowers: "230" },
  hintTurns: { what: "home page visible 30 s: placeholder changes", unit: "n", budget: 0, lowers: "230 (stop after a few turns)" },
  enableReq: { what: "sync: first sync on a new device: HTTP requests", unit: "req", budget: 0, lowers: "—" },
  enableR: { what: "sync: first sync: KV reads (the object's one-time import)", unit: "R", budget: 0, lowers: "retiring the KV import (ADR 0151)" },
  enableW: { what: "sync: first sync: KV writes (the mirror)", unit: "W", budget: 0, lowers: "KV_MIRROR off (ADR 0151)" },
  enableDoR: { what: "sync: first sync: Durable Object storage reads", unit: "q", budget: 0, lowers: "—" },
  enableDoW: { what: "sync: first sync: Durable Object rows written", unit: "rows", budget: 0, lowers: "—" },
  pullReq: { what: "sync: repeat page load 3 s after a sync, nothing changed: HTTP requests", unit: "req", budget: 0, lowers: "—" },
  pullR: { what: "sync: repeat page load 3 s after a sync: KV reads", unit: "R", budget: 0, lowers: "—" },
  pullW: { what: "sync: repeat page load 3 s after a sync: KV writes", unit: "W", budget: 0, lowers: "—" },
  pullLsSet: { what: "sync: repeat page load 3 s after a sync: localStorage setItem (excl. probe)", unit: "n", budget: 0, lowers: "—" },
  stalePullReq: { what: "sync: page load with the last sync 10 min old, nothing changed: HTTP requests", unit: "req", budget: 0, lowers: "—" },
  stalePullR: { what: "sync: page load with the last sync 10 min old: KV reads", unit: "R", budget: 0, lowers: "—" },
  stalePullDoR: { what: "sync: page load with the last sync 10 min old: Durable Object storage reads", unit: "q", budget: 0, lowers: "—" },
  heartReq: { what: "sync: one heart then flush: HTTP requests (GET+OPTIONS+PUT)", unit: "req", budget: 0, lowers: "—" },
  heartR: { what: "sync: one heart then flush: KV reads", unit: "R", budget: 0, lowers: "—" },
  heartW: { what: "sync: one heart then flush: KV writes (the mirror)", unit: "W", budget: 0, lowers: "KV_MIRROR off (ADR 0151)" },
  heartDoR: { what: "sync: one heart then flush: Durable Object storage reads", unit: "q", budget: 0, lowers: "—" },
  heartDoW: { what: "sync: one heart then flush: Durable Object rows written", unit: "rows", budget: 0, lowers: "—" },
  tabReq: { what: "sync: a 2nd tab on a menu, one heart elsewhere: extra pull requests", unit: "req", budget: 0, lowers: "210 (cross-tab reload schedules no sync)" },
};
// Budgets are filled from MEASURED below (see BUDGETS): a literal per row, set
// to measured + margin on a stated date, so a reader sees numbers, not a rule.
const BUDGETS = {};
Object.assign(BUDGETS, {
  // Measured on main 3f57a7f (2026-10-01; 3 runs agreed except where noted;
  // the storage and hint rows were tightened to the post-510/200 and 510/230 values)
  // + margin: counts of 10 or fewer +1, above that max(+2, +10%); bytes +10%;
  // a zero baseline stays 0. Re-derive with this tool; tighten with the item
  // named in each row's `lowers`, never loosen without saying why.
  // cold + warmBytes re-measured 2026-10-01 with 510/170 on the Pages-headers
  // instrument (the wire scenario now gets ETags, 304s and Pages' real
  // Cache-Control — see origin()), 3 runs agreed. Same instrument, the
  // install on "reload": 268 req, 1,542 KB (5,747 KB raw); on "no-cache" (the
  // first install revalidates): 268 req, 1,072 KB (4,461 KB raw). The old
  // no-store instrument read 269 req, 1,547 KB, and could not see a 304 at all.
  // coldGz 1179 -> 1200 on 2026-10-18 (roadmap 180/010, Delete everything).
  // Measured 1191 KB on the merge of that branch with main: about 7.2 KB gzip is
  // the branch's own (sync.js, sync-merge.js, personal-data.js, settings-ui.js
  // and the new live-stores.js, summed per file) and the rest (by subtraction —
  // main was not re-measured on its own) is what main had gained since the 1179
  // was set, which had no headroom. Budget = measured + 5 KB
  // margin; it is NOT a claim that the feature earned all 17 KB. After merging
  // main again (200/170's shell code) it measured 1196, so 1196 -> 1200 (+4 KB).
  // The request counts are this branch's own and exact: one new shell file
  // (js/live-stores.js) is one more request on a cold install (295 -> 296) and on
  // an update (126 -> 127), as the sw.js SHELL list says.
  // coldReq 296 -> 313, coldGz 1200 -> 1236, updReq 127 -> 132 on 2026-11-23
  // (roadmap 510/450). Every increment attributed, none of it a regression:
  //   • to 31b7ba20 (+9 req, 1200 -> 1213 KB; update +1): eight venues added
  //     since 2026-10-18 (ah-mas-kitchen, baxters-catering, garuda-truck,
  //     ngon-spot, nonys-coffee-and-gelato, rock-yard-food-truck, taj-on-wheels,
  //     yalla-fried-chicken), each one precached menu, and js/photo-viewer.js,
  //     the one SHELL entry added (125 -> 126);
  //   • to dadd7d89 (+8 req, 1213 -> 1231 KB; update +4): four SHELL entries
  //     (system-events.js 390/030, activity-view.js + activity-ui.js 390/020,
  //     cooking-units.js 260/010; 126 -> 130). Four install requests; the other
  //     four are the home page importing them — INFERRED from the count, not
  //     traced request by request.
  // Requests exact (no margin: each is a file that should be there); gzip the
  // measured 1231 + 5 KB, the margin the 2026-10-18 setting used. Measured
  // both before and after on one machine, same hour.
  // coldReq 313 -> 316, coldGz 1236 -> 1256, updReq 132 -> 135 on 2026-12-05
  // (work run 1523cc47, measured with 26b merged; the same three were over on
  // main without it: 316 / 1247 / 135). Every request attributed: three SHELL
  // entries, one install request each and no home-page import (130 -> 133):
  // js/step-units.js (260/050), js/menu-units.js (260/060), js/vessels.js
  // (250/090). Gzip-6, summed per file: those three are 5.9 + 5.1 + 4.4 =
  // 15.4 KB; 26b's edits to eight sync files add 2.7 KB; the remaining ~2 KB
  // (by subtraction, not traced) is the same run's edits to existing modules
  // (recipe.js, cook-ui.js, menu.js, addons-ui.js) and the five recipes'
  // `vessels` data. Measured 1251; budget measured + 5 KB, as before.
  // coldGz 1270 -> 1276 on 2026-12-28 (work run 6440e5aa, measured 1271): 4.9 KB is
  // the 659 allergen warnings of roadmap 080/310 (ADR 0181) and the sentence each
  // shows, the rest is code for 530/070 and 270/010. No new file, so no new request.
  // coldReq 320 -> 321, coldGz 1263 -> 1270, updReq 137 -> 138 on 2026-12-27
  // (work run 6440e5aa, roadmap 250/030, ADR 0179; measured 321 / 1265 / 138):
  // one new shell module, step-amounts.js (5.1 KB gzipped), about 0.8 KB more
  // across the five files that call it, and 0.4 KB for Baylands' longer menu.
  // coldReq 316 -> 320, coldGz 1256 -> 1263, updReq 135 -> 137 on 2026-12-20
  // (work run 505cd8cd, roadmap 250/120, ADR 0178; measured 320 / 1258 / 137
  // with it. main was NOT re-measured this session: the "before" is the
  // 2026-12-05 budgets, which the run's first, failing pass sat 4 / 2 / 2 over,
  // exactly the new files' count). Every request
  // attributed: two SHELL entries (133 -> 135), js/profile-registry.js and
  // js/shopping-record.js, both pure modules profiles.js imports — so each is
  // one install request AND one home-page import (+4 cold, +2 update). Gzip-6:
  // 1.4 + 1.5 KB for the two files; the rest is the edits to eight sync and
  // shopping files. Budget measured + 5 KB, as before.
  coldReq: 321, coldGz: 1276, // 268 req, 1,072 KB
  // The UPDATE install (510/270, ADR 0150), measured 2026-10-01 on 510-270:
  // deploy B changes js/app.js and SHELL_VERSION, nothing else. On "no-cache":
  // 114 req, 107 of them 304, 225 KB raw, 66 KB gzip — sw.js, app.js, the
  // catalogue and the four HTML files (Pages sends HTML no ETag, so it always
  // comes whole). On "reload", the update before 510/270 and re-measured every
  // run by break-probe 4 below: 114 req, 0 of them 304, 1,703 KB raw, 621 KB
  // gzip. The request count is the same either way: a revalidation is still a
  // request; a 304 is what makes it cheap.
  // (The same day's HTML change to startPagesServer moved coldGz 1,072 → 1,085
  // KB: the install's index.html is now a 200, as on Pages.)
  updReq: 138, updGz: 73, // 114 req, 66 KB (updReq 127 -> 132 -> 135 -> 137 -> 138: see coldReq)
  // warm/menu tightened 2026-10-01 with 510/180 (the data check's window
  // persisted, ~3 min): measured on 510-sw, 3 runs agreed. Was 2 req (catalogue
  // + the sw.js update check) and 1. On the no-store instrument the one request
  // left was the sw.js update check in full (37,308 B); on the Pages-headers
  // instrument it is a conditional request answered 304, so 0 B (5 runs).
  warmReq: 2, warmBytes: 0, // 1 req: the sw.js update check, 304
  menuReq: 1, idleReq: 2, // 0, and 0-1: a late sw.js update check lands in the idle window some runs
  idleTimers: 0, idleMut: 0,
  lsSetHome: 2, lsRemHome: 2, evHome: 4, // was 6, 6, 12 → 1, 1, 2 with 510/200
  lsSetMenu: 2, lsRemMenu: 2, evMenu: 4,
  // Tightened 2026-10-01 after 510/140, 150, 190 and 210 merged (measured
  // on the merged tree): heart 4, un-heart 3, rating 11; sync reads 2/1/2;
  // the pull's setItem 1; the second tab 0. Was 877, 875, 2,626; 29/10/29; 3; 2.
  mutHeart: 6, mutUnheart: 5, mutRating: 13, // was 795-797, 795, 2,387
  hintHidden: 0, hintTimersHidden: 0, hintTurns: 4, // was 6, 2, 4 → 0, 0, 3 with 510/230
  // The sync rows re-measured 2026-10-02 on 510-340-do, when the store moved
  // into a Durable Object (510/340, ADR 0151). enableR went 3 -> 19, LOOSENED,
  // and on purpose: a new code's first request is the object's one-time
  // import, which reads all 17 copies a user could have from KV (17, +2
  // margin). It is once per user, and KV reads are the cheap side (100,000 a
  // day free); it falls to 0 when the import is retired. heartR and
  // stalePullR were tightened to 0 (were 3 and 2: after the import no sync
  // reads KV). The KV writes left are the mirror's. The four Durable Object
  // rows are new: storage reads are SELECT statements (a bucket question is
  // one each — the break-probe's target), rows written are rows changed.
  enableReq: 4, enableR: 19, enableW: 2, // 3, 17, 1
  enableDoR: 7, enableDoW: 3, // 6 (+1), 2 (+1): the copy and the import marker
  // Tightened 2026-10-01 with 510/160 (the 90 s pull window). A repeat load 3 s
  // after a sync now pulls nothing: 0 requests, 0 KV reads, 0 writes, 0 setItem
  // (was 1, 1, 0, 1, with budgets 2, 2, 0, 2) and a zero baseline stays 0. The
  // two stale rows are the same load with the last sync 10 min old — the pull
  // that still happens, 1 request and 1 KV read, +1 margin.
  pullReq: 0, pullR: 0, pullW: 0, pullLsSet: 0,
  stalePullReq: 2, stalePullR: 0, stalePullDoR: 2, // 1, 0, 1
  heartReq: 4, heartR: 0, heartW: 2, // 3, 0, 1
  heartDoR: 4, heartDoW: 2, // 3 (the GET, the CAS, the mirror's read), 1
  tabReq: 0, // 0 since 510/210; was 0-1, the second tab pulling ~20 s after the storage event
});
for (const [id, v] of Object.entries(BUDGETS)) B[id].budget = v;
const measured = {};

// --- Instrumentation injected before any page script runs ------------------
const INSTRUMENT = `(() => {
  const c = window.__chat = { set: 0, remove: 0, events: 0, timers: 0, mut: 0, ph: 0 };
  const sp = Storage.prototype;
  const set = sp.setItem, rem = sp.removeItem;
  sp.setItem = function (k, v) { c.set++; (c.keys ||= []).push(k); return set.call(this, k, v); };
  sp.removeItem = function (k) { c.remove++; return rem.call(this, k); };
  addEventListener("storage", () => { c.events++; });
  const st = window.setTimeout, si = window.setInterval;
  window.setTimeout = function (...a) { c.timers++; return st.apply(this, a); };
  window.setInterval = function (...a) { c.timers++; return si.apply(this, a); };
  new MutationObserver((r) => { c.mut += r.length; })
    .observe(document, { childList: true, subtree: true, attributes: true, characterData: true });
})();`;

// The sync endpoint is rewritten to the local Worker. Page and worker fetches
// to anything else pass through untouched.
const shimSource = (port) => `(() => {
  const real = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    if (url.includes(${JSON.stringify(SYNC_HOST)})) {
      const u = new URL(url);
      return real("http://127.0.0.1:${port}" + u.pathname + u.search, init);
    }
    return real(input, init);
  };
})();`;

// --- The counting KV stand-in and the real Worker behind a Node server ------
function countingKv() {
  const store = new Map();
  const c = { reads: 0, writes: 0, bytesRead: 0 };
  const bytes = (v) => (typeof v === "string" ? new TextEncoder().encode(v) : new Uint8Array(v.buffer ?? v, v.byteOffset ?? 0, v.byteLength).slice());
  return {
    c,
    reset: () => { c.reads = 0; c.writes = 0; c.bytesRead = 0; },
    async getWithMetadata(key) {
      c.reads += 1;
      const hit = store.get(key);
      if (!hit) return { value: null, metadata: null };
      c.bytesRead += hit.value.byteLength;
      return { value: hit.value.slice().buffer, metadata: hit.metadata ?? null };
    },
    async put(key, value, opts = {}) {
      c.writes += 1;
      store.set(key, { value: bytes(value), metadata: opts.metadata ?? null });
    },
  };
}

function startWorkerServer() {
  const kv = countingKv();
  const http = { gets: 0, puts: 0, options: 0 };
  // The store as deployed (510/340): one object per user, deployed a day ago
  // so its import is past the settling window, mirroring into the counting KV.
  const store = new DurableObjectNamespaceStandIn(SyncStore, {
    SYNC_BLOBS: kv,
    KV_MIRROR: "on",
    CF_VERSION_METADATA: { timestamp: new Date(Date.now() - 86_400_000).toISOString() },
  });
  const rows = { base: store.counts() };
  const env = { SYNC_STORE: store, ALLOWED_ORIGINS: "" };
  const server = createServer(async (req, res) => {
    if (req.method === "GET") http.gets += 1;
    else if (req.method === "PUT") http.puts += 1;
    else if (req.method === "OPTIONS") http.options += 1;
    const chunks = [];
    for await (const ch of req) chunks.push(ch);
    const body = Buffer.concat(chunks);
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === "string") headers.set(k, v);
    const request = new Request(`http://127.0.0.1${req.url}`, {
      method: req.method,
      headers,
      body: req.method === "GET" || req.method === "OPTIONS" ? undefined : body,
    });
    const r = await worker.fetch(request, env, {});
    const out = {};
    r.headers.forEach((v, k) => { out[k] = v; });
    // The Worker's CORS preflight/expose headers are its own; this layer adds none.
    res.writeHead(r.status, out);
    res.end(Buffer.from(await r.arrayBuffer()));
  });
  return new Promise((ok, bad) => {
    server.once("error", bad);
    server.listen(0, "127.0.0.1", () => ok({
      server, kv, http, env, store,
      port: server.address().port,
      /** Durable Object storage reads (SELECT statements) and rows written since the last reset. */
      rows: () => {
        const c = store.counts();
        return { r: c.selects - rows.base.selects, w: c.rowsWritten - rows.base.rowsWritten };
      },
      reset() { kv.reset(); http.gets = 0; http.puts = 0; http.options = 0; rows.base = store.counts(); },
    }));
  });
}

// --- Page plumbing ----------------------------------------------------------
async function newPage(cdp, { shimPort = null } = {}) {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  await cdp.send("Page.enable", {}, sessionId);
  await cdp.send("Runtime.enable", {}, sessionId);
  await cdp.send(
    "Emulation.setDeviceMetricsOverride",
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: false },
    sessionId
  );
  await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: INSTRUMENT }, sessionId);
  if (shimPort) {
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: shimSource(shimPort) }, sessionId);
  }
  return { sessionId, targetId };
}

/** One fresh ORIGIN (a new port = new storage, new service worker) with a request log.
 *  `pages`: answer with the caching headers Cloudflare Pages actually sends —
 *  four hours on js/css, ETags, bodiless 304s (tools/lib/browser.mjs,
 *  startPagesServer). Without it the server says `no-store` and never 304s,
 *  so the browser's HTTP cache holds nothing and a revalidation (510/170) can
 *  never save a byte: the instrument would read zero by construction. */
async function origin(overlay = null, { pages = false } = {}) {
  const srv = pages ? await startPagesServer(0, SITE, overlay || new Map()) : await startServer(0, SITE, overlay);
  const log = []; // { url, bytes, gz }
  // PREPENDED, not `on`: the server's own handler answers an OVERLAY entry
  // synchronously, so a listener added after it wraps `res.end` too late and
  // counts that body as 0 bytes. Found 2026-10-01 (510/270) when an update
  // whose only changed files were overlays measured less than its own HTML.
  srv.server.prependListener("request", (req, res) => {
    const entry = { url: req.url, bytes: 0, gz: 0 };
    log.push(entry);
    const end = res.end.bind(res);
    res.end = (chunk, ...rest) => {
      if (chunk) {
        const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        entry.bytes = b.length;
        entry.gz = gzipSync(b, { level: 6 }).length;
      }
      return end(chunk, ...rest);
    };
  });
  return { srv, log, base: `http://127.0.0.1:${srv.port}` };
}

const sum = (log, f) => log.reduce((n, e) => n + e[f], 0);
const chat = (d) => d.evalPage(`JSON.parse(JSON.stringify(window.__chat))`);

async function waitFor(d, expr, label) {
  return untilPresent(() => d.evalPage(expr), { label });
}

/** Wait until `count()` has not moved for `ms`. */
async function quiet(count, ms = 1200, cap = 30_000) {
  let last = await count();
  let since = Date.now();
  const t0 = Date.now();
  while (Date.now() - since < ms) {
    if (Date.now() - t0 > cap) break;
    await sleep(100);
    const now = await count();
    if (now !== last) { last = now; since = Date.now(); }
  }
}

async function goto(cdp, d, sessionId, url, ready) {
  await cdp.send("Page.navigate", { url }, sessionId);
  await waitFor(d, ready, `loaded ${url}`);
}

const HOME_READY = `document.readyState === "complete" && document.querySelectorAll(".card, [data-venue-id]").length > 0`;
const MENU_READY = `document.readyState === "complete" && document.querySelectorAll("[data-dish-id]").length > 0`;

const SETTLE = `(async () => {
  const reg = await navigator.serviceWorker.register("sw.js");
  const w = reg.installing || reg.waiting || reg.active;
  if (!w) return "none";
  if (w.state === "activated" || w.state === "redundant") return w.state;
  return await new Promise((done) => {
    w.addEventListener("statechange", () => {
      if (w.state === "activated" || w.state === "redundant") done(w.state);
    });
  });
})()`;
const HELD = `(async () => {
  const store = await caches.open("faves-data");
  const hit = await store.match("__data_pointer__/v1");
  return hit ? Object.keys((await hit.json()).files || {}).length : 0;
})()`;

// --- Scenarios --------------------------------------------------------------

/** Cold install, then warm home, warm menu, idle menu, storage per load. */
async function scenarioWire(cdp, report, { overlay = null, probe = false, label }) {
  const o = await origin(overlay, { pages: true });
  const A = await newPage(cdp);
  const dA = createDriver(cdp, A.sessionId, (m) => report.step(`${label}: ${m}`));
  const Bp = await newPage(cdp); // the second tab: counts the storage events it is sent
  const dB = createDriver(cdp, Bp.sessionId);
  try {
    await goto(cdp, dB, Bp.sessionId, `${o.base}/sw.js`, `document.readyState === "complete"`);

    // 1. Cold install: the home page, then everything the worker fetches.
    await goto(cdp, dA, A.sessionId, `${o.base}/index.html`, HOME_READY);
    await dA.evalPage(SETTLE);
    await waitFor(dA, `!!navigator.serviceWorker.controller`, `${label}: the worker controls the page`);
    await untilPresent(async () => ((await dA.evalPage(HELD)) > 0 ? true : null), { label: `${label}: the install held its data`, timeout: 60_000 }).catch(() => {});
    await quiet(() => o.log.length, 2500, 60_000);
    const cold = { req: o.log.length, gz: sum(o.log, "gz"), raw: sum(o.log, "bytes") };
    if (!probe) {
      measured.coldReq = cold.req;
      measured.coldGz = Math.round(cold.gz / 1024);
      report.step(`cold install: ${cold.req} requests, ${Math.round(cold.raw / 1024)} KB raw, ${Math.round(cold.gz / 1024)} KB gzip-6`);
    }

    // 2. Warm home load (past the 10 s coalescing gap, so it is a real navigation's cost).
    await sleep(NAV_GAP_MS);
    o.log.length = 0;
    await dB.evalPage(`window.__chat.events = 0`);
    await goto(cdp, dA, A.sessionId, `${o.base}/index.html`, HOME_READY);
    await quiet(() => o.log.length, 1500);
    await sleep(500); // storage events are queued to the other tab
    const home = await chat(dA);
    const homeEvents = (await chat(dB)).events;
    const warm = { req: o.log.length, bytes: sum(o.log, "bytes") };
    report.step(`warm home requests: ${o.log.map((e) => e.url).join(", ") || "none"}`);

    // 3. Menu open, warm: requests, then storage per load, then 4 s of idle.
    await sleep(NAV_GAP_MS);
    o.log.length = 0;
    await dB.evalPage(`window.__chat.events = 0`);
    await goto(cdp, dA, A.sessionId, `${o.base}/restaurant.html?id=${BIG_MENU}`, MENU_READY);
    await quiet(() => o.log.length, 1500);
    await sleep(500);
    const menu = await chat(dA);
    const menuEvents = (await chat(dB)).events;
    const menuReq = o.log.length;
    report.step(`menu open requests: ${o.log.map((e) => e.url).join(", ") || "none"}`);

    o.log.length = 0;
    await dA.evalPage(`Object.assign(window.__chat, { timers: 0, mut: 0 })`);
    await sleep(4000);
    const idle = await chat(dA);
    const idleReq = o.log.length;
    report.step(`warm home: menu idle requests: ${o.log.map((e) => e.url).join(", ") || "none"}`);

    if (probe) return { home, menu, homeEvents, menuEvents };
    Object.assign(measured, {
      warmReq: warm.req, warmBytes: warm.bytes, menuReq,
      idleReq, idleTimers: idle.timers, idleMut: idle.mut,
      lsSetHome: home.set, lsRemHome: home.remove, evHome: homeEvents,
      lsSetMenu: menu.set, lsRemMenu: menu.remove, evMenu: menuEvents,
    });

    // 4. Hearts and a rating, on the big menu this page is already showing.
    // A background tab never runs requestAnimationFrame, which driver.settle() waits on.
    await cdp.send("Page.bringToFront", {}, A.sessionId);
    const count = () => dA.evalPage(`window.__chat.mut`);
    const act = async (name, expr) => {
      await dA.evalPage(`window.__chat.mut = 0`);
      await dA.evalPage(expr);
      await dA.settle();
      await quiet(count, 600);
      measured[name] = await count();
    };
    const heart = `document.querySelector(".dish-actions .heart").click()`;
    await act("mutHeart", heart);
    await act("mutUnheart", heart);
    await act(
      "mutRating",
      `document.querySelector(".rating-slider").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))`
    );
    await dA.evalPage(`document.querySelector(".rating-slider").dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }))`);
    return true;
  } finally {
    o.srv.server.closeAllConnections?.();
    o.srv.server.close?.();
    await cdp.send("Target.closeTarget", { targetId: A.targetId }).catch(() => {});
    await cdp.send("Target.closeTarget", { targetId: Bp.targetId }).catch(() => {});
  }
}

/**
 * An UPDATE install (510/270): a phone already on deploy A meets deploy B,
 * which changed ONE shell file (js/app.js) and SHELL_VERSION. Counts what the
 * update cycle asks the server for — the sw.js update check, every shell
 * file, the data catalogue — from `reg.update()` until the new worker is
 * installed and waiting. `mode` overrides SHELL_FETCH (the probe passes
 * "reload", the update as it was before 510/270).
 */
async function scenarioUpdate(cdp, report, { mode = null, label }) {
  const overlay = new Map();
  const o = await origin(overlay, { pages: true });
  const P = await newPage(cdp);
  const d = createDriver(cdp, P.sessionId, (m) => report.step(`${label}: ${m}`));
  const sw = readFileSync(join(SITE, "sw.js"), "utf8");
  const shellLine = /^const SHELL_FETCH = \{ cache: "[a-z-]+" \};$/m;
  const versionLine = /^const SHELL_VERSION = "[^"]+";$/m;
  if (!shellLine.test(sw) || !versionLine.test(sw)) {
    throw new Error("site/sw.js changed shape — update shellLine/versionLine in scenarioUpdate");
  }
  const deploy = (v) => {
    let s = sw.replace(versionLine, `const SHELL_VERSION = "${v}";`);
    if (mode) s = s.replace(shellLine, `const SHELL_FETCH = { cache: "${mode}" };`);
    return { body: s, type: "text/javascript" };
  };
  try {
    overlay.set("/sw.js", deploy("chatty-update-A"));
    await goto(cdp, d, P.sessionId, `${o.base}/index.html`, HOME_READY);
    const a = await d.evalPage(SETTLE);
    if (a !== "activated") throw new Error(`${label}: deploy A's worker ended ${a}`);
    await untilPresent(async () => ((await d.evalPage(HELD)) > 0 ? true : null), { label: `${label}: deploy A held its data`, timeout: 60_000 });
    await quiet(() => o.log.length, 2500, 60_000);
    // Deploy B: one changed shell file and a renamed shell cache.
    const app = readFileSync(join(SITE, "js", "app.js"));
    overlay.set("/js/app.js", { body: Buffer.concat([app, Buffer.from("\n// chatty-update: deploy B\n")]), type: "text/javascript" });
    overlay.set("/sw.js", deploy("chatty-update-B"));
    o.log.length = 0;
    const mark = o.srv.log.length; // the server's own log carries the 304 status
    const state = await d.evalPage(`(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg.update();
      const w = reg.installing || reg.waiting;
      if (!w) return "none";
      const done = ["installed", "activated", "redundant"];
      if (done.includes(w.state)) return w.state;
      return await new Promise((ok) => w.addEventListener("statechange", () => { if (done.includes(w.state)) ok(w.state); }));
    })()`);
    await quiet(() => o.log.length, 1500, 30_000);
    // The new cache must hold B's app.js, or a cheap number is a broken install.
    const held = await d.evalPage(`(async () => {
      const c = await caches.open("faves-shell-chatty-update-B");
      if (!(await c.match("./__cache_ready__"))) return "not ready";
      const r = await c.match("./js/app.js");
      return r && (await r.text()).includes("chatty-update: deploy B") ? "B" : "A";
    })()`);
    const r = {
      state, held, req: o.log.length,
      n304: o.srv.log.slice(mark).filter((e) => e.status === 304).length,
      raw: sum(o.log, "bytes"), gz: sum(o.log, "gz"),
    };
    const whole = o.srv.log.slice(mark).filter((e) => e.status !== 304).map((e) => `${e.url} ${e.status}`);
    report.step(`${label}: sent whole: ${whole.length > 12 ? `${whole.length} files` : whole.join(", ")}`);
    report.step(`${label}: worker ${state}, holds ${held}; ${r.req} req (${r.n304} 304), ${Math.round(r.raw / 1024)} KB raw, ${Math.round(r.gz / 1024)} KB gzip-6`);
    return r;
  } finally {
    o.srv.server.closeAllConnections?.();
    o.srv.server.close?.();
    await cdp.send("Target.closeTarget", { targetId: P.targetId }).catch(() => {});
  }
}

/** The home search hint: hidden for 15 s, then visible for 30 s. */
async function scenarioHint(cdp, report) {
  const o = await origin();
  const P = await newPage(cdp);
  const d = createDriver(cdp, P.sessionId, (m) => report.step(`hint: ${m}`));
  try {
    await goto(cdp, d, P.sessionId, `${o.base}/index.html`, HOME_READY + ` && !!document.querySelector("input[type=search], #search, input.search")`);
    // Visible, idle 30 s: how many times does the placeholder change?
    const probeJs = `(() => { const i = document.querySelector("input[type=search], #search, input.search"); window.__ph = 0; window.__phLast = i.placeholder; setInterval(() => { if (i.placeholder !== window.__phLast) { window.__ph++; window.__phLast = i.placeholder; } }, 100); })()`;
    await d.evalPage(probeJs);
    await sleep(30_000);
    measured.hintTurns = await d.evalPage(`window.__ph`);
    report.step(`hint: ${measured.hintTurns} placeholder change(s) in 30 s visible`);
    // Now hide the page (visibilityState is a getter; the event is what the app listens for).
    await d.evalPage(`(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
    })()`);
    // Let the hide's own settling (a class write, delivered as a mutation record
    // a microtask later) land BEFORE the window opens: it is the cost of stopping,
    // not of running.
    await sleep(300);
    await d.evalPage(`Object.assign(window.__chat, { timers: 0, mut: 0 })`);
    await sleep(15_000);
    const c = await chat(d);
    // The harness's own 100 ms poll above is a setInterval, not a setTimeout call per tick,
    // so it adds nothing to `timers`; mutations are the page's.
    measured.hintHidden = c.mut;
    measured.hintTimersHidden = c.timers;
    return true;
  } finally {
    o.srv.server.closeAllConnections?.();
    o.srv.server.close?.();
    await cdp.send("Target.closeTarget", { targetId: P.targetId }).catch(() => {});
  }
}

/** Sync against the real Worker with counting KV. */
async function scenarioSync(cdp, report, { overlay = null, probe = false, label }) {
  const w = await startWorkerServer();
  const o = await origin(overlay);
  w.env.ALLOWED_ORIGINS = o.base;
  const A = await newPage(cdp, { shimPort: w.port });
  const d = createDriver(cdp, A.sessionId, (m) => report.step(`${label}: ${m}`));
  const snap = () => ({ req: w.http.gets + w.http.puts + w.http.options, r: w.kv.c.reads, w: w.kv.c.writes, doR: w.rows().r, doW: w.rows().w, gets: w.http.gets, puts: w.http.puts, opt: w.http.options, kb: w.kv.c.bytesRead });
  const idle = () => quiet(() => snap().req, 1500, 20_000);
  try {
    await goto(cdp, d, A.sessionId, `${o.base}/restaurant.html?id=${BIG_MENU}`, MENU_READY);

    // First sync on a new device (enable() mints a code and runs one cycle).
    w.reset();
    const en = await d.evalPage(`(async () => { const { sync } = await import("/js/sync.js"); const r = await sync.enable(); return { ok: r.ok !== false }; })()`);
    await idle();
    const first = snap();
    report.step(`${label}: enable → ${JSON.stringify(first)} ${JSON.stringify(en)}`);

    // A page load 3 s after that sync, nothing changed. Since 510/160 this is
    // inside the 90 s window and pulls nothing — the row that fell.
    w.reset();
    await goto(cdp, d, A.sessionId, `${o.base}/restaurant.html?id=${BIG_MENU}`, MENU_READY);
    // Nothing is expected to arrive, so give a pull that WOULD fire time to do
    // it (it starts on load and needs a key derivation before its first GET).
    await untilPresent(() => (w.http.gets > 0 ? true : null), { label: `${label}: the page-load pull arrived`, timeout: 4_000 }).catch(() => {});
    await idle();
    const pull = snap();
    const pullLs = await chat(d);
    // Every page makes exactly the probe writes (6 sets today); report the rest.
    const probes = (pullLs.keys || []).filter((k) => k === "__faves_probe__").length;
    report.step(`${label}: repeat load inside the window → ${JSON.stringify(pull)}; setItem ${pullLs.set} (${probes} probes)`);

    // The same load when the device last synced 10 minutes ago: the pull is
    // the full one, so the window is a throttle and not a switch. The stamp is
    // moved back in the page's own storage, the way a quiet afternoon would.
    await d.evalPage(`(async () => { const { SYNC_KEY } = await import("/js/sync.js"); const c = JSON.parse(localStorage.getItem(SYNC_KEY)); c.lastSyncedAt = new Date(Date.now() - 600_000).toISOString(); localStorage.setItem(SYNC_KEY, JSON.stringify(c)); })()`);
    w.reset();
    await goto(cdp, d, A.sessionId, `${o.base}/restaurant.html?id=${BIG_MENU}`, MENU_READY);
    await untilPresent(() => (w.http.gets > 0 ? true : null), { label: `${label}: the stale page-load pull arrived`, timeout: 15_000 }).catch(() => {});
    await idle();
    const stale = snap();
    report.step(`${label}: stale load (last sync 10 min old) → ${JSON.stringify(stale)}`);

    // One heart, then the debounce flushed.
    w.reset();
    await d.evalPage(`document.querySelector(".dish-actions .heart").click()`);
    await d.settle();
    await d.evalPage(`import("/js/sync.js").then(({ sync }) => sync.flush())`);
    await untilPresent(() => (w.http.puts > 0 ? true : null), { label: `${label}: the heart's PUT arrived`, timeout: 15_000 }).catch(() => {});
    await idle();
    const heart = snap();
    report.step(`${label}: heart → ${JSON.stringify(heart)}`);

    if (probe) return { pull, stale };
    Object.assign(measured, {
      enableReq: first.req, enableR: first.r, enableW: first.w, enableDoR: first.doR, enableDoW: first.doW,
      pullReq: pull.req, pullR: pull.r, pullW: pull.w, pullLsSet: pullLs.set - probes,
      stalePullReq: stale.req, stalePullR: stale.r, stalePullDoR: stale.doR,
      heartReq: heart.req, heartR: heart.r, heartW: heart.w, heartDoR: heart.doR, heartDoW: heart.doW,
    });

    // A second tab on a different page: a heart in tab A, and does tab B pull too?
    const Bt = await newPage(cdp, { shimPort: w.port });
    const dB = createDriver(cdp, Bt.sessionId);
    try {
      await goto(cdp, dB, Bt.sessionId, `${o.base}/index.html`, HOME_READY);
      await sleep(1500);
      await cdp.send("Page.bringToFront", {}, A.sessionId); // rAF (settle) needs the foreground
      w.reset();
      await d.evalPage(`document.querySelector(".dish-actions .heart").click()`);
      await d.settle();
      await d.evalPage(`import("/js/sync.js").then(({ sync }) => sync.flush())`);
      await untilPresent(() => (w.http.puts > 0 ? true : null), { label: `${label}: tab A's PUT arrived`, timeout: 15_000 }).catch(() => {});
      await idle();
      const a = snap();
      // Tab B's own pull is debounced (~20 s) after its storage-event reload.
      await untilPresent(() => (w.http.gets > a.gets ? true : null), { label: `${label}: tab B's own pull`, timeout: 35_000 }).catch(() => {});
      await idle();
      const both = snap();
      measured.tabReq = both.gets - a.gets;
      report.step(`${label}: after tab A's heart: ${JSON.stringify(a)}; 25 s later ${JSON.stringify(both)}`);
    } finally {
      await cdp.send("Target.closeTarget", { targetId: Bt.targetId }).catch(() => {});
    }
    return true;
  } finally {
    o.srv.server.closeAllConnections?.();
    o.srv.server.close?.();
    w.server.closeAllConnections?.();
    w.server.close?.();
    await cdp.send("Target.closeTarget", { targetId: A.targetId }).catch(() => {});
  }
}

// --- The verdict ------------------------------------------------------------
function judge(report, partial) {
  const width = Math.max(...Object.values(B).map((r) => r.what.length));
  console.log("\n  measured vs budget (budget = today's value + margin; 'lowers' = the item that should tighten it)");
  for (const [id, r] of Object.entries(B)) {
    const m = measured[id];
    if (m === undefined) {
      if (partial) continue; // --only: the other scenarios did not run
      report.check(`${r.what}: measured`, false, "no measurement was taken (a scenario aborted before it)");
      continue;
    }
    const ok = m <= r.budget;
    report.check(
      `${r.what}`.padEnd(width),
      ok,
      `measured ${m} ${r.unit} · budget ${r.budget} ${r.unit}${r.lowers === "—" ? "" : ` · lowers with ${r.lowers}`}`
    );
  }
}

async function run(opts) {
  const report = new Report(opts.verbose);
  const profileDir = await mkdtemp(join(tmpdir(), "faves-chatty-check-"));
  let chrome = null;
  let cdp = null;
  try {
    console.log("Faves chatty check — what the app says to the network, storage and DOM (510/250)");
    console.log(`  profile  ${profileDir} (fresh — one origin per scenario)\n`);
    chrome = await launchChrome({ profileDir, headed: false });
    cdp = await Cdp.connect(chrome.wsUrl);

    const want = (n) => !opts.only || opts.only === n;
    if (want("wire")) await scenarioWire(cdp, report, { label: "wire" });
    if (want("update")) {
      const u = await scenarioUpdate(cdp, report, { label: "update" });
      report.check(
        "update install: the new shell cache holds deploy B's app.js (a cheap update that is also a correct one)",
        u.state === "installed" && u.held === "B",
        `worker ${u.state}, cache holds ${u.held}`
      );
      measured.updReq = u.req;
      measured.updGz = Math.round(u.gz / 1024);
    }
    if (want("hint")) await scenarioHint(cdp, report);
    if (want("sync")) await scenarioSync(cdp, report, { label: "sync" });
    judge(report, !!opts.only);

    if (!opts.noProbe && !opts.only) {
      // Break-probe 1: store.js forgets its probe result, so every safeStorage()
      // call writes the probe key again (the pre-510/200 behaviour).
      const storeJs = readFileSync(join(SITE, "js", "store.js"), "utf8");
      const memoLine = "if (probed && probed.ls === ls) {";
      if (!storeJs.includes(memoLine)) {
        report.check("break-probe: store.js's probe memo is where the probe expects", false, "site/js/store.js changed shape — update memoLine in this tool");
      } else {
        const p = await scenarioWire(cdp, report, {
          label: "break-probe/storage", probe: true,
          overlay: new Map([["/js/store.js", { body: storeJs.replace(memoLine, "if (false) {"), type: "text/javascript" }]]),
        });
        report.check(
          "break-probe: a store.js that re-probes on every call FAILS the home-load setItem budget",
          p.home.set > B.lsSetHome.budget,
          `${p.home.set} setItem against a budget of ${B.lsSetHome.budget}`
        );
      }
      // Break-probe 2: the client asks the Worker about its recipe buckets on
      // every pull, holding none (the pre-510/140 behaviour).
      const syncJs = readFileSync(join(SITE, "js", "sync.js"), "utf8");
      const askLine = "readCore(blobId, key, holdsBuckets)";
      if (!syncJs.includes(askLine)) {
        report.check("break-probe: sync.js's bucket-ask line is where the probe expects", false, "site/js/sync.js changed shape — update askLine in this tool");
      } else {
        const p = await scenarioSync(cdp, report, {
          label: "break-probe/sync", probe: true,
          overlay: new Map([["/js/sync.js", { body: syncJs.replace(askLine, "readCore(blobId, key, true)"), type: "text/javascript" }]]),
        });
        // Aimed at the STALE load since 510/160: the repeat load inside the
        // window pulls nothing, so it has no read to inflate.
        // Since 510/340 a bucket question costs the object a storage read per
        // bucket asked about, and KV nothing — so the probe is aimed at the
        // object's storage-read budget (it was the KV-read one until then).
        report.check(
          "break-probe: a client that always asks about buckets FAILS the stale-pull Durable Object storage-read budget",
          p.stale.doR > B.stalePullDoR.budget,
          `${p.stale.doR} storage reads against a budget of ${B.stalePullDoR.budget}`
        );
      }
      // Break-probe 4 (510/270): the update install back on "reload" — the
      // behaviour before 510/270. The gzip budget MUST fail, and its number is
      // the "before" this item is measured against, re-derived every run.
      {
        const p = await scenarioUpdate(cdp, report, { mode: "reload", label: "break-probe/update" });
        report.check(
          'break-probe: an update install on cache "reload" FAILS the update gzip budget',
          Math.round(p.gz / 1024) > B.updGz.budget,
          `${Math.round(p.gz / 1024)} KB gzip-6 (${p.req} req, ${p.n304} 304) against a budget of ${B.updGz.budget} KB; it held ${p.held}`
        );
      }
      // Break-probe 3 (510/160): the pull window removed, so every page load
      // pulls. The repeat-load request budget MUST fail.
      const throttleLine = "if (fresh && !inFlight && !timer && !waiting && !holdsUnsent()) return;";
      if (!syncJs.includes(throttleLine)) {
        report.check("break-probe: sync.js's pull-window line is where the probe expects", false, "site/js/sync.js changed shape — update throttleLine in this tool");
      } else {
        const p = await scenarioSync(cdp, report, {
          label: "break-probe/throttle", probe: true,
          overlay: new Map([["/js/sync.js", { body: syncJs.replace(throttleLine, ""), type: "text/javascript" }]]),
        });
        report.check(
          "break-probe: a client with no pull window FAILS the repeat-load request budget",
          p.pull.req > B.pullReq.budget,
          `${p.pull.req} requests against a budget of ${B.pullReq.budget}`
        );
      }
    }
    return report.summary(SITE);
  } finally {
    if (chrome) await stopChrome(chrome.proc ?? chrome);
    if (cdp) cdp.close?.();
  }
}

const { values } = parseArgs({
  options: {
    verbose: { type: "boolean", short: "v", default: false },
    "no-probe": { type: "boolean", default: false },
    only: { type: "string" }, // wire | update | hint | sync — one scenario, no probes (debugging)
  },
});

process.exit((await run({ verbose: values.verbose, noProbe: values["no-probe"], only: values.only }).catch(exitFromError)) ? 0 : 1);
