# Cold pass — the shopping list syncs (250/120, ADR 0178; refs-only)

**Board:** `docs/roadmap/250-theme-17-cook-mode-recipes-you-can-actually-co/130-cold-review-owed-shopping-list-sync.md`
**Status:** BRIEF ONLY, queued (2026-12-27) — the review has NOT run. It waits
on the owner's approval of the review tier for the drain that takes it.

## Provenance

Written 2026-12-27 1217 UTC by a brief-writing sub-agent (Claude Opus 5.6)
started by work run `6440e5aa`. Neither built any of the subject. The
brief-writer ran no review, formed no finding, and had no contact with the
subject's author beyond reading the author's records. It wrote the held-back
sibling named at the end.

The pass waits on the owner's approval of the review tier for whichever drain
takes it. **This brief is not that approval**: the session that starts the pass
confirms it with the owner first.

**Barred from taking this pass** (`REVIEW.md` rule 4: the review comes from a
session the author neither started nor instructed):

- work run `505cd8cd`, which built the subject, and any worker it ran;
- work run `6440e5aa`, which started this brief-writer, and its workers;
- this brief-writer.

**Tier: Fable, checked at selection**, the newest model there is within it. A
session not on that tier stops: it neither takes the item on a lower tier nor
proceeds hoping the pass is accepted (`REVIEW.md` rule 4). An off-tier
orchestrator, if any, forms no finding, writes no severity, and is disclosed in
the claim, the pointer and the verdict. The verdict repeats this provenance and
names the exact model that ran.

**Start-up reading: skip the session-log step** (`docs/sessions/`), whatever
your spawn prompt says: the log is on rule 2's barred list and its tail carries
the builder's account (`REVIEW.md` rule 2, *the reviewer's start-up reading*).
If you read it anyway, disclose what you met.

## Subject

Three commits on `main`, built and landed 2026-12-20 UTC by work run
`505cd8cd`. First confirm your tree has them:
`git merge-base --is-ancestor 72b628f0 HEAD` must exit 0 before any reading
starts (an orchestrator merges `origin/main` into the review branch before it
spawns). The parent of the series, the last build without the change, is
`1cbd0095` (`e186b4fc^`).

- **`e186b4fc`, the code and unit tests.**
  - In `site/js/`: `user-schema.js` (`STEP_1_SHOPPING`, `STORE_SCHEMA`),
    `schema-stamp.js` (`USER_SCHEMA` 1 → 2), `profile-registry.js` (new),
    `shopping-record.js` (new), `profiles.js`, `shopping.js`, `shopping-ui.js`,
    `sync-merge.js` (`mergeShopping`, `mergePersonal`, `baselessPeople`,
    `keepTheirsFor`), `sync.js`, `sync-start.js`, `sync-ui.js`,
    `personal-data.js`, `personal-io-ui.js`, `recipe-move.js`.
  - `site/sw.js` (two new shell files, `SHELL_VERSION` 2026-12-21.1).
  - Tests: `shopping-sync.test.js` (new, 29 tests), `shopping.test.js`,
    `user-schema.test.js`, `old-hearts-320.test.js`, `personal-data.test.js`,
    `activity.test.js`.
  - Fixtures: `personal-data-v1.json` (edited), `personal-data-v2.json` and
    `user-storage-v2.json` (new).
- **`a04963e4`, the browser checks and the recipe-move tool.**
  `tools/sync_check.mjs` section 5c3 (52 → 57 assertions),
  `tools/boot_check.mjs` (the stamp assertion), `tools/recipe_check.mjs`,
  `tools/chatty_check.mjs` (budgets raised), `tools/move_recipes.mjs`,
  `CLAUDE.md`.
- **`72b628f0`, the record.** ADR 0178, `docs/ARCHITECTURE.md`, `CHANGELOG.md`,
  `docs/decisions/README.md`, the board.

Later commits on `main` touch three of the code and tool paths for other work
(checked at `4e449ada`): `a190053a` changed `tools/recipe_check.mjs` and bumped
`SHELL_VERSION` again, and `CLAUDE.md` has had pin bumps and a new gate line.
Review the files as they stand.

**Read each commit body-free**, never with plain `git show`: it prints the
message body (the builder's account, barred until phase 2) ahead of the diff,
and reading is atomic (`REVIEW.md` rule 1). From the repo root or any worktree:

```sh
# bash or zsh, from the repo root or any worktree
T="$(git config hooks.atelierTools)"   # atelier's tools directory
D=docs/roadmap/250-theme-17-cook-mode-recipes-you-can-actually-co
A=docs/decisions/0178-the-shopping-list-is-each-persons-and-syncs.md
X=(--also-exclude "$D/120-should-the-shopping-list-follow-you-across-devices.md"
   --also-exclude "$D/130-cold-review-owed-shopping-list-sync.md"
   --also-exclude "$A"
   --also-exclude docs/decisions/README.md
   --also-exclude CHANGELOG.md)
python3 "$T/coldsweep.py" --commit e186b4fc "${X[@]}"
python3 "$T/coldsweep.py" --commit a04963e4 "${X[@]}"
python3 "$T/coldsweep.py" --commit 72b628f0 "${X[@]}"
python3 "$T/coldsweep.py" "${X[@]}" '<pattern>'   # tree search, same exclusions
```

`X` bars every path listed under *Rule 2* below that `coldsweep.py` does not
already bar by default (it bars `docs/sessions/` and `docs/reviews/`;
`--commit` with no `--path` also leaves the board store out).
`docs/decisions/README.md` is barred for its ADR 0178 entry, a summary of the
decision; read any other ADR by its own file. The `docs/ARCHITECTURE.md` hunk
is the compact current truth and is not barred. A tree search also shows
`docs/ROADMAP.md`'s one-line index entries for `120` and `130`; those titles
are not the builder's account. Comments in the code and the tests' own names
and messages are the builder's words too, and cannot be barred: treat them as
claims.

**Intent records** (refs only; read at phase 2, after your findings are
written): item `250/120`, § *Review intent*; ADR 0178; the item `250/130`;
`CHANGELOG.md`'s shopping-list line. Read freely at any time, as the machinery
this builds on: ADRs `0124` (the shopping list, which 0178 supersedes in part),
`0060` (three-way merge), `0145` and `0146` (versioned stores, the upgrade
chain, `storesAhead`), `0167` (Delete everything), `0177` (saved orders,
the build this one follows; its own cold pass was queued and had not run when
this was written, so it is not reviewed ground to lean on).

## Type

Built and shipped code in a public, accountless PWA (a push to `main` is the
deploy), the first real step of the stored-data upgrade chain, and a decision
that forecloses alternatives: ADR 0178 moves a store from the device to a
person, picks a merge rule with an order, and picks which store number older
builds stop on. Whether any part is doctrine by function (`REVIEW.md` rule 3)
is for you to judge and state.

## Why it earns a review

The worst failure is **silent loss of a person's shopping list, on every device
at once**: a step that moves a list to a person the app never shows, a backup's
list dropped on restore, an older build's silence read as "the list was
cleared", or a merge that drops or reorders lines and never settles. The step
runs once per device, on real data, on the first load of this build, so the
next deploy does not undo a wrong one. Two-device and old-build behaviour needs
two browsers on different builds. The tests were written by the same run as the
code.

## Scope and the four lenses — run all four

Scope is the whole commitment: the owner's pick, the decision and what it
rejected, the code, the tests and fixtures (a wrong test verifies nothing), the
browser checks, the docs, and real-world behaviour, exercised wherever this
machine allows. An impossibility claim states its grounds.

1. **Approach & assumptions** — the most important. Name the load-bearing
   assumptions yourself, as your first act, before reading the list below.
2. **Correctness & quality** — does the code do what the decision says;
   anything overclaimed, stubbed or silently cut.
3. **Completeness / harvest** — every table, path and mirror site that
   enumerates stores or names the old key (`REVIEW.md` V3): the upgrade, sync,
   backup, import, erase, purge, the recipe move, the cross-tab listener, the
   UI's wording, the docs, the service worker's file list.
4. **Security & privacy** — a must. A shopping line's text, its recipe name and
   every other field it carries now arrive from another device or a backup file:
   check what anyone holding the sync code, or handing over a file, can make a
   device store and render, what new personal content leaves the device, and who
   on a shared device now sees whose list. Check against open catalogues (OWASP
   ASVS, OWASP Top 10), not memory. Aim `/security-review` at the JS delta by
   staging it in a scratch worktree of your own; weigh it as one input. Never
   run it over this file while the held-back sibling is still unread.

Run the standing checklist (V1–V7) unasked. The one assembled list:

```sh
python3 "$(git config hooks.atelierTools)/checklist.py" \
  --brief docs/reviews/2026-12-27-1217-shopping-list-sync-cold.md \
  --commit e186b4fc --commit a04963e4 --commit 72b628f0
```

## Load-bearing claims to attack

The record's own claims, in its own terms — a floor, never a fence. Damage each
with a probe or confirm it by re-driving it; do not reason about it.

- **C1** — The list is per person: it is read and written only through the
  active person's scoped key, a switch of person re-points every open screen,
  and deleting a person takes their list and no one else's.
- **C2** — The storage half of the 1 → 2 step moves the device's list, bytes
  unchanged, to the person the app will show as active, whatever shape the
  stored registry is in (a stale `activeId`, no registry, an unreadable one).
- **C3** — The step never overwrites or loses a list: a person who already
  holds one keeps it and the old key stays, and a step that fails or cannot
  save its snapshot writes nothing.
- **C4** — The snapshot half moves a schema-1 backup's list from the `other`
  bag to the active person, and never invents an empty list on a sync copy or
  base that held none.
- **C5** — "Who is active" has one implementation (`profile-registry.js`), and
  nothing the upgrade chain imports reads storage as it loads.
- **C6** — The merge is three-way by line: an add, a tick, a new amount and a
  removal on one device reach the other; a change beats a removal; two edits
  of one line resolve to one answer, the same on both devices, reported as a
  `shopping-line` conflict.
- **C7** — The merged order is symmetric in the two devices, keeps the recipe's
  order for new lines, and settles: a pair stops rewriting the list.
- **C8** — A copy with no `shopping` list is "no opinion", never "cleared", in
  the merge, `writeSnapshot`, `baselessPeople` and `keepTheirsFor`; a real
  empty list is an opinion.
- **C9** — Every build before this one pauses ("Update Faves") on any copy or
  backup this build writes, because `STORE_SCHEMA.profiles` is 2, and writes
  nothing. Numbering `shopping` alone would have paused none of them. An older
  build is in git: `e186b4fc^`.
- **C10** — A line added while a sync cycle is in the air is merged in, not
  overwritten; a change to the list schedules a sync; a pull reloads the open
  screen.
- **C11** — A merge import adds the lines a person lacks and keeps their own
  copy of a shared line; a replace import restores the list; a raw scoped
  shopping key in a file's `other` bag is refused.
- **C12** — "Delete everything" (ADR 0167) reaches the list on every device,
  including a line added on another device since the last agreement.
- **C13** — The sanitiser cleans any value without throwing, carries fields it
  does not know, and cuts at `MAX_SHOPPING_LINES` (500) the same way on both
  devices.
- **C14** — A recipe move (`recipe-move.js`, `tools/move_recipes.mjs`)
  follows a line on each person's list, in storage and in a backup of either
  schema.
- **C15** — `boot_check`'s stamp assertion, changed to accept a pre-upgrade
  snapshot marked done on every screen after the first, "proves more, not less".
- **C16** — The Worker needed no change: it stores an opaque sealed blob.

## Grounding — re-run lines

Re-run every one, from the root of your own worktree; a line that no longer
reproduces is a finding. The brief-writer ran each line in this first group
once, on 2026-12-27, in a worktree at `4e449ada`, Node v24.18.0:

- C1 to C14, the subject's own test files:
  `nice -n 19 node --test tests/shopping-sync.test.js tests/shopping.test.js
  tests/user-schema.test.js tests/old-hearts-320.test.js
  tests/personal-data.test.js tests/activity.test.js`
  → 193 tests, 193 pass, exit 0 (29 of them in `shopping-sync.test.js`).
- C5, C6, C12, C14, the neighbours the change leans on:
  `nice -n 19 node --test tests/erase.test.js tests/sync-wipe.test.js
  tests/storage-writers.test.js tests/recipe-move.test.js
  tests/move-recipes.test.js tests/activity-wiring.test.js
  tests/sync-merge.test.js` → 86 tests, 86 pass, exit 0.
- The shell version moved with the shell:
  `python3 tools/check_versions.py --range 'e186b4fc^..72b628f0'`
  → `Version lockstep holds: SHELL_VERSION 2026-12-06.6 → 2026-12-21.1`, exit 0.
- Do the new tests fail on the old code? The block below puts today's six test
  files and the fixtures over the last build without the change:

  ```sh
  OLD="$(mktemp -d)"
  git archive 'e186b4fc^' site tests tools worker data package.json |
    tar -x -C "$OLD"
  for t in shopping-sync shopping user-schema old-hearts-320 personal-data activity
  do cp "tests/$t.test.js" "$OLD/tests/"; done
  cp tests/fixtures/*.json "$OLD/tests/fixtures/"
  (cd "$OLD" && nice -n 19 node --test tests/shopping-sync.test.js \
    tests/shopping.test.js tests/user-schema.test.js tests/old-hearts-320.test.js \
    tests/personal-data.test.js tests/activity.test.js)
  ```

  → 165 tests, 155 pass, 10 fail, exit 1. One of the ten is the whole of
  `shopping-sync.test.js`: it stops at its imports (`ERR_MODULE_NOT_FOUND`,
  `shopping-record.js`), so this line says nothing about its 29 cases one by
  one. For those, break the new code in a scratch copy, one rule at a time, and
  watch which case fails.

The second group the brief-writer did **not** run. The counts are the record's
claims, not the brief-writer's measurements:

- C6, C7, C1: `node tools/sync_check.mjs` (two real browsers) → the record says
  `OK — 57 passed, 0 failed`. Read the final summary line and check N is 57;
  the shopping list is section 5c3.
- C15, C2: `node tools/boot_check.mjs` → the record says 42 passed, 0 failed.
- C1: `node tools/recipe_check.mjs` → the record says 109 passed, 0 failed, at
  the landing; `a190053a` has changed this check since, so N may be higher.
- C1: `node tools/device_check.mjs` → the record says 91 passed, 0 failed.
- The raised budgets: `node tools/chatty_check.mjs` → the record says 320
  requests and 1,258 KB on a cold install, 137 requests on an update.
- `nice -n 19 node --test` (the whole suite, no path) → exit 0 expected; the
  item and the ADR give no count.

A browser check that exits 2 is a harness abort: it says nothing about the site
and leaves later assertions absent, not failed. Run it again. A `FAIL` line with
exit 1 is a claim about the site.

**Live systems.** None is needed. A read of the deployed site (its `sw.js`
`SHELL_VERSION`) is read-only and allowed. Any sync against the deployed sync
Worker is a live write: **not to be run by the pass**. Use the local fake blob
server `sync_check.mjs` starts, or the test harness's Worker.

## Rule 2 — what is barred until your findings are committed

"Committed" means durably written to your draft of this file.

- The three commits' message bodies (read with `coldsweep.py --commit`, above).
- The item files `250/120` and `250/130`, ADR 0178, its entry in
  `docs/decisions/README.md` and `CHANGELOG.md`'s shopping-list line: the
  builder's account, and `120` carries the builder's own list of what to
  attack. If your onramp reads them, treat them as claims and disclose it.
- `docs/sessions/` and prior verdicts in `docs/reviews/`, which
  `coldsweep.py` bars by default.

## Non-goals

- The shopping list itself as ADR 0124 built it (§§1, 3, 4, 5: a line is an
  order line, no combining across recipes, the ways out, which ticks survive a
  re-scale), except where this change altered it.
- Saved orders' own sync (ADR 0177), which has its own queued pass; in scope
  only where this change copied its rules or touched its code.
- The Worker's 256 KiB body cap itself; in scope as it bears on what this store
  adds to each person's copy.
- Changing the owner's 2026-12-05 pick that the list syncs. Where you judge it
  wrong, label the finding *against the owner's pick*, for the owner.

If a non-goal fences off a risk the work actually carries, say so as a finding.

## Landing the verdict

Append it to this file below a `---` divider: your method, every check with its
exact command and result, findings numbered with evidence and a counselled fix,
non-findings with their grounds, and one of **Sound**, **Sound with findings**
or **Not ready to use** (`REVIEW.md` § *The lifecycle*).

## The held-back sibling

`2026-12-27-1217-shopping-list-sync-cold.deferred.md` exists, held user-local
outside the repo. Open it only after your findings are durably written here;
then fold it in below your verdict and delete it (`REVIEW.md` rule 1).
