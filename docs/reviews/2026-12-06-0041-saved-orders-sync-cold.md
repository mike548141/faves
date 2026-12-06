# Cold pass — saved orders sync between a person's own devices (26b, ADR 0177; refs-only)

**Board:** `docs/roadmap/220-theme-26-saved-orders-the-usual-owner-raised-2/040-cold-review-owed-saved-orders-sync.md`
**Status:** BRIEF ONLY, queued (2026-12-06) — the review has NOT run. It waits
on the principal's approval of the review tier for the drain that takes it.

## Provenance

Written 2026-12-06 0041 UTC by a headless brief-writer (Claude Opus 5.5,
transcript `b115152a`), started by a fleet health sweep, orchestrator session
`5ceec9c9-eac7-4d35-aa68-e121417128cf`, which found the item on the review
plan's owed-not-yet-briefed list. The brief-writer built none of the subject,
ran no review, formed no finding, and had no contact with the subject's author.
It wrote the held-back sibling named at the end.

The item records the owner's answer of 2026-12-05 ~20:15 UTC to options put by
work run `1523cc47` at its close, quoted as the item quotes it (an answer, not a
ruling): 💬 *"Both, next drain (Recommended)"* — this pass and a sibling pass
join the next weekly drain. Whether that answer covers the drain that picks this
up is for the drain session to confirm with the owner before it spawns; this
brief is not that approval.

**Barred from taking this pass** (`REVIEW.md` rule 4: the review comes from a
session the author neither started nor instructed):

- work run `1523cc47`, which built the subject, and any worker it ran;
- this brief-writer (transcript `b115152a`).

**Tier: Fable, checked at selection.** A session not on Fable stops: it neither
takes the item on a lower tier nor proceeds hoping the pass is accepted
(`REVIEW.md` rule 4). An off-tier orchestrator, if any, forms no finding,
writes no severity, and is disclosed in the claim, the pointer and the verdict.
The verdict repeats this provenance.

**Start-up reading: skip the session-log step** (`docs/sessions/`), whatever
your spawn prompt says: the log is on rule 2's barred list and its tail carries
the builder's and this brief-writer's accounts (`REVIEW.md` rule 2, *the
reviewer's start-up reading*). If you read it anyway, disclose what you met.

## Subject

Four commits on `main`, built and landed 2026-12-05 UTC by work run
`1523cc47`. First confirm your tree has them:
`git merge-base --is-ancestor e7a7792e HEAD` must exit 0 before any reading
starts (an orchestrator merges `origin/main` into the review branch before it
spawns).

| Commit | What | Files |
|---|---|---|
| `f664b147` | the code and unit tests | `site/js/sync-merge.js` (`mergeSavedOrders`, `mergePersonal`), `sync.js` (`writeSnapshot`, `recordingStorage`, `sameSnapshot`), `user-schema.js` (`STORE_SCHEMA.savedOrders` 1 → 2, `storesAhead`), `personal-data.js`, `profiles.js`, `sync-start.js`, `saved-orders.js`, `sync-ui.js`; tests `saved-orders-sync.test.js` (new, 26 tests), `saved-orders.test.js`, `personal-data.test.js`, `storage-writers.test.js` |
| `2184f5e2` | the two-browser check | `tools/sync_check.mjs` section 5c2 (47 → 52 assertions), `CLAUDE.md` |
| `3210bde7` | the record | ADR 0177, `docs/ARCHITECTURE.md`, `CHANGELOG.md`, `docs/decisions/README.md` |
| `e7a7792e` | the shell bump | `site/sw.js` (`SHELL_VERSION` 2026-12-06.6) |

No later commit on `main` touches any of these paths (checked at `16afcee2`).
Review the files as they stand.

**Read each commit body-free**, never with plain `git show`: it prints the
message body (the builder's account, barred until phase 2) ahead of the diff,
and reading is atomic (`REVIEW.md` rule 1). From the repo root or any worktree:

```sh
# bash or zsh, from the repo root or any worktree
T="$(git config hooks.atelierTools)"   # atelier's tools directory
D=docs/roadmap/220-theme-26-saved-orders-the-usual-owner-raised-2
X=(--also-exclude "$D/020-26b-carry-it-across-devices.md"
   --also-exclude "$D/040-cold-review-owed-saved-orders-sync.md"
   --also-exclude docs/decisions/0177-saved-orders-sync-between-a-persons-own-devices.md
   --also-exclude docs/decisions/README.md
   --also-exclude CHANGELOG.md)
python3 "$T/coldsweep.py" --commit f664b147 "${X[@]}"
python3 "$T/coldsweep.py" --commit 2184f5e2 "${X[@]}"
python3 "$T/coldsweep.py" --commit 3210bde7 "${X[@]}"
python3 "$T/coldsweep.py" --commit e7a7792e "${X[@]}"
python3 "$T/coldsweep.py" "${X[@]}" '<pattern>'   # tree search, same exclusions
```

`X` bars every path listed under *Rule 2* below that `coldsweep.py` does not
already bar by default (it bars `docs/sessions/`, `docs/reviews/` and the
pre-split done board; `--commit` with no `--path` also leaves the board store
out). `docs/decisions/README.md` is barred for its ADR 0177 entry, a summary of
the decision; read any other ADR by its own file. `3210bde7`'s
`docs/ARCHITECTURE.md` hunk is the compact current truth and is not barred. A
tree search also shows `docs/ROADMAP.md`'s one-line index entry for `040`; that
title is not the builder's account.

**Intent records** (refs only; read at phase 2, after your findings are
written): ADR 0177; the item files `220/020` and `220/040`; `CHANGELOG.md`'s
26b line. Read freely at any time, as the machinery this builds on: ADRs
`0060` (three-way merge), `0146` (store numbers, `storesAhead`), `0154` (saved
orders, which 0177 supersedes in part), `0164` (activity log), `0167` (Delete
everything).

## Type

Built and shipped code in a public, accountless PWA (a push to `main` is the
deploy), plus a decision that forecloses alternatives: ADR 0177 picks a merge
rule for an entry edited in place, and a store-number bump whose price falls on
every device still on an older build. Whether any part is doctrine by function
(`REVIEW.md` rule 3) is for you to judge and state.

## Why it earns a review

The worst failure is **silent loss of a person's saved orders on devices they
own**: an older build's silence read as "no orders" and erased on the server; a
merge that swaps two edits back and forth and never settles; a delete that comes
back; or a list cut differently on two devices. Each needs two devices, on
different builds or racing across a sync round trip, to show itself. No
single-device test, scanner or ordinary use reaches it, and every two-device
test in scope was written by the same run as the code.

## Scope and the four lenses — run all four

Scope is the whole commitment: the owner's ruling, the decision and what it
rejected, the code, the tests (a wrong test verifies nothing), the browser
check, the docs, and real-world behaviour, exercised wherever this machine
allows. An impossibility claim states its grounds.

1. **Approach & assumptions** — the most important. Name the load-bearing
   assumptions yourself, as your first act, before reading the list below.
2. **Correctness & quality** — does the code do what the decision says;
   anything overclaimed, stubbed or silently cut.
3. **Completeness / harvest** — every table, path and mirror site that
   enumerates stores (`REVIEW.md` V3): sync, backup, erase, purge, the
   pull-window "unsent" test, the UI's wording, the docs.
4. **Security & privacy** — a must. Saved orders carry free text a person
   typed (an order's `name`, each line's `note`) plus a cached `venueName`, and
   those now arrive from another device: check what anyone holding the sync
   code can make another device store and render, and what new personal
   content leaves the device. Check against open catalogues (OWASP ASVS, OWASP
   Top 10), not memory. Aim `/security-review` at the JS delta by staging it in
   a scratch worktree of your own; weigh it as one input. Never run it over
   this file while the held-back sibling is still unread.

Run the standing checklist (V1–V7) unasked.

## Load-bearing claims to attack

The record's own claims, in its own terms — a floor, never a fence. Damage each
with a probe or confirm it by re-driving it; do not reason about it.

- **C1** — Saved orders ride per person in the sync snapshot as
  `profiles[].savedOrders`, cleaned by `sanitiseSavedOrders` on collect, merge
  and write; they reach only devices holding the same sync code.
- **C2** — The merge is three-way by order id: one side's change wins; a delete
  wins only over an unchanged copy; an edit beats a delete; two edits resolve to
  one answer that is the same on both devices and is reported as a
  `saved-order` conflict.
- **C3** — The merged list's order is a function of its inputs, so two devices
  cannot swap one list's order back and forth forever.
- **C4** — The 60-order cap (`MAX_SAVED`) cuts the same orders on both devices.
- **C5** — Two orders with the same venue and name, made on two devices before
  they met, are both kept; nothing either device saved is lost to a tie-break.
- **C6** — A build at `savedOrders: 1` pauses ("Update Faves") on any snapshot
  or backup file this build writes, and writes nothing. An older build is in
  git: the parent of `f664b147`.
- **C7** — A copy with no `savedOrders` list (written by a build that never
  knew the store) is "no opinion", never "none": the merge, `writeSnapshot`,
  `baselessPeople` and `keepTheirsFor` all leave the person's orders alone.
- **C8** — A usual saved while a sync cycle is in the air is merged in, not
  overwritten by the pull (`recordingStorage().unchanged`); saving or deleting
  one schedules a sync; a pull reloads the open screen.
- **C9** — "Delete everything" (ADR 0167) still reaches saved orders on every
  device, an order made on another device since the last agreement goes too,
  and one made on the deleting device after the deletion survives.
- **C10** — No `UPGRADE_STEPS` entry or `USER_SCHEMA` bump is needed, because
  no stored key changes shape.
- **C11** — The Worker needed no change: it stores an opaque sealed blob and
  never reads store numbers.

## Grounding — re-run lines

Each run once by the brief-writer on 2026-12-06, in a detached worktree of
`origin/main` at `16afcee2`, Node v24.18.0, machine load about 18 on 12 cores.
Re-run every one; a line that no longer reproduces is a finding.

- `nice -n 19 node --test tests/saved-orders-sync.test.js
  tests/saved-orders.test.js tests/sync-merge.test.js tests/sync-wipe.test.js
  tests/erase.test.js tests/personal-data.test.js tests/user-schema.test.js
  tests/storage-writers.test.js` → 239 tests, 239 pass, exit 0.
- `nice -n 19 node --test` (whole suite, no path) → 2,200 tests, 2,200 pass,
  exit 0.
- `node tools/sync_check.mjs` (the two-browser check; its own header says read
  the final `OK/FAILED — N passed` line and check N is 52) → **see the
  run-two line below**. Run one (`FAVES_CDP_TIMEOUT_MS=60000`) aborted with a
  harness error, exit 2, after 10 PASS lines and no FAIL: *"timed out waiting
  for the page to actually be back at the top"*, in `openSettings` before
  section 5c2 was reached. Exit 2 says nothing about the site.
- Run two, straight after, `FAVES_CDP_TIMEOUT_MS=90000
  FAVES_CLICK_SETTLE_MS=6000 node tools/sync_check.mjs` → `OK — 52 passed, 0
  failed`, exit 0, no `↻` retry line, load about 50 by its end. All five of
  section 5c2 passed (crosses, is listed, the Worker holds ciphertext only, an
  edit replaces, a delete stays gone), as did the two in 5g that cover a saved
  order under Delete everything. Run it on a quieter machine if you can; an
  abort is exit 2 and leaves later assertions absent, not failed.

Also run each new test in `tests/saved-orders-sync.test.js` and section 5c2
against the parent of `f664b147` (a scratch worktree at `f664b147^`) to show it
fails on the old code; a test the old code passes proves nothing about the
change.

**Live systems.** None is needed. A read of the deployed site (its `sw.js`
`SHELL_VERSION`) is read-only and allowed. Any sync against the deployed sync
Worker is a live write: **NOT RUN, and not to be run by the pass** — use the
local fake blob server `sync_check.mjs` starts.

## Rule 2 — what is barred until your findings are committed

"Committed" means durably written to your draft of this file.

- The four commits' message bodies (read with `coldsweep.py --commit`, above).
- The item files `220/020` and `220/040`, ADR 0177, its entry in
  `docs/decisions/README.md` and `CHANGELOG.md`'s 26b line: the builder's
  account, and `040` carries the builder's own list of what to attack. If
  your onramp reads them, treat them as claims and disclose it.
- `docs/sessions/` and prior verdicts in `docs/reviews/`, which
  `coldsweep.py` bars by default.

## Non-goals

- 26a's save-and-recall itself (ADR 0154 §§1, 2, 4, 5), except where 26b
  changed it.
- 26c (what happens when the menu moves under a saved order): a separate item.
- The Worker's 256 KiB body cap, which 0177 records and does not change; in
  scope only as it bears on C1 and C6.
- Changing the owner's 2026-10-18 ruling to sync saved orders. Where you judge
  it wrong, label the finding *against a ruling*, for the owner.

If a non-goal fences off a risk the work actually carries, say so as a finding.

## The held-back sibling

`2026-12-06-0041-saved-orders-sync-cold.deferred.md`, held user-local outside
the repo (the queue reader finds it by name). Open it only after your findings
are durably written here; then fold it in below your verdict and delete it
(`REVIEW.md` rule 1).
