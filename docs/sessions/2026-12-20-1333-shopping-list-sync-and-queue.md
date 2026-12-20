# 2026-12-20 1333 UTC — work run: the shopping list syncs, the cleaner-counts hint, two owner asks written up

**Headless work run (Claude Opus 5.5, transcript `505cd8cd`), started by the
orchestrating session `5ec7b52c`** to use the week's remaining budget on work
that needs no answer from the owner. Detached worktree off `origin/main` at
`861ed15c`; every commit landed on `main` by rebase and push. No Fable, no
review and no cold pass. One subagent (Sonnet, read-only survey for `260/090`).

## Done

- ✅ **`250/120` — the shopping list follows you across devices** (owner's pick
  2026-12-05, "Yes, sync it"). ADR 0178 supersedes ADR 0124 §2. The list is per
  person now, moved there by the **first real step of the upgrade chain**
  (`USER_SCHEMA` 1 → 2: each device's list goes to whoever was active, decided
  by profiles.js's own sanitiser, split into the pure `profile-registry.js` so
  the chain may import it). A named per-person `shopping` field in backup and
  sync, merged three-way by line, new lines kept in the recipe's order by a
  rule symmetric in the two devices. `STORE_SCHEMA.profiles` 1 → 2 is the
  pause, because no older build knew the list as a store to pause on.
  Commits `e186b4fc`, `a04963e4`, `72b628f0`, then `95f4349b` (review pointer
  names its intent record). SHELL_VERSION 2026-12-21.1. CI green at
  `72b628f0`.
  - Evidence: `node --test` 2229/0; `tests/shopping-sync.test.js` 29 cases;
    **14 break-probes**, each failed named tests, files restored; `sync_check`
    52 → 57, its probe (pull write removed) failed 4 of the 5; `boot_check`
    42/0, `recipe_check` 109/0, `device_check` 91/0, `chatty_check` 45/0,
    later `activity_check` 28/0, `precache_check` 20/0, `rename_check` 13/0,
    `fetch_check` 19/0, `fixture_check --selftest` 24/0.
  - 🔎 `boot_check` found a real consequence of the first step: it removes the
    schema stamp between screens, so every later screen now upgrades for real
    and leaves the pre-upgrade snapshot for one more load, by design. Its
    assertion now accepts a snapshot this page's render marked done; the first
    screen keeps the strict form.
  - `chatty_check` budgets 316/1256/135 → 320/1263/137, attributed to the two
    new SHELL modules. My first comment there claimed main was measured this
    session; it was not, and the comment was corrected before commit.
  - The cold review it owes is queued as `250/130` (waits on the owner's Fable
    approval; a session that did not build it writes the brief).
- ✅ **`250/060` part 2 — the cleaner-counts hint.** Under the page's existing
  "N lines below are marked" note: "At 12 or 16 people, no line is left as
  written." (Liège waffles at 14: 7 marked, re-measured.) `cleanerCounts` in
  `quantity.js` (pure, 2 tests), one `recipe_check` assertion, break-probed.
  Commits `a190053a`, `46a829ba`. SHELL_VERSION 2026-12-21.2.
- ✅ **`260/090` — the locale design, proposed** (no build): the units setting
  becomes a region whose row in one table decides every kind of measure, and a
  new kind fills its column for every row once. Four owed asks (A–D) on the
  item. Commit `7bc7c820`.
- ✅ **Atelier pin `903991f` → `5ddbf637`, floor re-copied verbatim**
  (`86caddbb`). The floor moved in one paragraph (look in the estate root for a
  credential before asking the owner to act at a provider by hand). Delta read
  by its 17 doctrine files; every house section the onramp cites still
  resolves. `pins.py --floor --child .` identical; the CLAUDE.md hand check
  clean.
- ✅ **`530/020` — recorded why it waits**: `mobile` would decide `520/010`'s
  owner-held shape by the back door. Owed ask on the item. Commit `054f3bce`.

## Slips

- ⚠️ **`250/060` part 2 was started before it was claimed.** Found mid-work,
  claimed at once with the lateness written into the claim line (`c160ce17`),
  released when done. No other session held it.
- ⚠️ **`ccopen` said "recover first" (pin and floor stale) and I deferred it
  as a sweep's job.** The session-open prompt says act on `ccopen` before new
  work; `ccclose` red-flagged it at the end and it was done then (above).
- ⚠️ A unit test's hand-worked expectation was wrong (I had 2⅓ cups as
  unwritable); the function was right, the test was corrected.

## For the owner

- 🎯 `250/060` part 3: does a yield stated in the publisher's structured data
  (the lava cakes' `8 cakes`) count as stated? ADR 0162 left it to him.
- 🎯 `260/090` asks A–D (region instead of units; per-kind override; currency's
  Local following the region; the `settings: 2` pause).
- 🎯 `530/020`: land `kind` now without `mobile`, or wait for `520/010` whole
  (recommended: wait).
- ⏳ `250/130`: the shopping-list sync review, on his Fable approval.

## Owed elsewhere

- PR #140 is the weekly FX refresh the workflow opened at 14:18 UTC; it waits
  on the owner's "Approve and run" (CLAUDE.md, exchange rates). Not this run's.
- pointerscan (atelier main) asks a queued review pointer to link an `Intent
  record`; `220/040` and `250/110` predate the rule and still carry their
  answers inline. Warn-only; left as found.

## Why it stopped

**Everything left is blocked**: the remaining open items are owner-gated
(rulings, design calls) or need owner-supplied content. Machine load reached
128 near the end, so `cook_check` was not run (the recipe-page change is
covered by `recipe_check`).
