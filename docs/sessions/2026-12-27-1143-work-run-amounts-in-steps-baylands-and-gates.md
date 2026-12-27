# 2026-12-27 1143 UTC — work run: amounts in steps, Baylands' real menu

**Owner-started `/atelier:work run`** (*"Dont ask me any questions as I will be
asleep"*), Claude Opus 5.6, transcript `6440e5aa`, messaging name `faves-58`.
Worktrees `faves-qr-6440-*`. One sub-agent (Opus) wrote a review brief; one
(Sonnet) tried a web read. No Fable, no review and no cold pass.

The last run closed *"everything left is blocked"*. Three items on the board were
not: an answer had come back upstream, a dependency had shipped, and a date had
passed. None of them says so on its state line.

## Done

- ✅ **`250/030`, amounts inside the recipe step** (ADR 0179). "Cream the **125g**
  butter, **1 tablespoon** orange rind and **1 cup** sugar", on the recipe page and
  in cook mode, at the reader's scale and units. Read from the step's own words, no
  schema, silent on any doubt. It had been read as blocked behind 36b's unruled
  schema since 2026-09-27; most of it never needed that.
- ✅ **`080/080`, Baylands' own menu and hours.** The brewery has linked its own menu
  since November; ours was a festival menu from August. 32 dishes, seven price
  moves and thirteen departures kept in `data/history/`. No new word from the owner:
  the item had scheduled the re-read.
  - 🔎 `split_data.py` could not hold a whole section leaving. It can now.
- ✅ **`250/070`, the substitutes table's second reading and its gate.** All 47
  entries read; ten tightened, one of which told a build that a flour blend was
  gluten free beside a note saying to check the pack.
- ✅ **`340/350`, the personal-data list reads clean**, on atelier's answer to the
  hand-up. Beside it, 93 short digests in `.leakscanbinaries` widened before they
  block on 2027-03-15.
- ✅ **`340/430`, `cook_check`'s one real notification goes last**, so it can no
  longer hide the window from the sections after it.
- ✅ **`510/420`, one flake named and fixed** (`tests/launch-retry.test.js`).
- ✅ **`530/070` filed:** Theme 41's stage 1, approved in November and never on the
  board. It carries review finding F2, which would have lost every truck heart.
- ✅ **`250/130` briefed** for a cold review, by a sub-agent. Not approved, not run.
- ✅ **Atelier pin `5ddbf637` → `3ce67420`**, floor unchanged.
- ✅ `080/030`: 1841's menu re-checked, still the March 2025 file.
- 🔎 `080/120`: the McDonald's and Subway half pointed at an item that closed in
  October. The rest of the region for both is now owed there in words.
- 🔎 `400/050`: the booking links still show an error, though the API behind them
  has recovered. Still withheld.

## Evidence

`node --test` 2247/0 on `e4ce9d3b`, the commit pushed. Browser checks on that
tree: `boot_check` 42/0 (on the recipe change, before the data was combined),
`recipe_check` 115/0 twice, `cook_check` 95/0 three times, `sync_check` 57/0,
`precache_check` 20/0. `test_validate` 386/386, `test_split_data` 13/13,
`check_substitutes --selftest` 24/24. Live site read back after the deploy: shell
2026-12-28.1, Baylands dated 2026-11-16 with 32 dishes and hours.
`device_check` 91/0 four times, alternating this run's code and the commit before
it. Two earlier runs stopped with a harness error (*"Runtime.evaluate timed out
after 60s"*) in section 11, at different steps; the four show it was not this
run's change, and nothing here names what it was (`510/420`).

## What the gates caught, before the push or after

- ❌ **CI went red on `e4ce9d3b`, on two tests, both this run's doing; fixed in
  `ec9fa75a`.** (1) `test_find_addons` read its one priced pairing from Baylands'
  festival burger, which this run moved to history. The test HAD been run, and
  only the last three lines of its output were read. It plants its own sentence
  now. (2) The new launch-retry case took 1 ms as always too short; the CI runner
  beat it. The site was not affected by either. Every gate CI runs was then run
  here before the second push (40, none red).
- The full suite held the first push: a new "12-inch" on Baylands' pizza note that
  no person had read. That test exists for exactly this.
- `split_data --check` refused the Baylands move until a departed section could be
  rebuilt.
- ⚠️ `chatty_check` was run **after** the push and failed three budgets: one more
  file on a first install. Traced to the new module and raised with the reason
  beside it. It belonged before the push, and the machine's queue is why it was not.

## Reviews

- `250/130` queued and briefed (above). None else is owed: `250/030`'s grounds are
  on its item.
- `split_data.py`: not warranted. Its worst failure is history lost in a move, and
  `--check` rebuilds every venue from both stores on each push; the new branch has
  a break-probe and a refusal case.
- `check_substitutes.py`, and the harness and fixture changes: not warranted. The
  first guards data no code reads, and carries its bar to the build that reads it;
  the rest fail loudly.

## Slips

- ⚠️ `250/030`'s prototype was written about ten minutes before its claim.
- ⚠️ `080/080` was worked under a claim that never landed: the claim commit sat in
  the shared lock's queue and was cancelled once the work was done. No other
  session was in this repo.
- ⚠️ A test fix was committed while its test still failed, because the command did
  not stop on it. Caught at once, amended, never pushed.
- ⚠️ Three guesses were wrong and cost a round trip each: Baylands' web address,
  the live site's address, and the folder a held-back review file belongs in.
- ⚠️ The first two hours ran beside four other repos' queue runs at loads up to 250.
  `shed-b8` set a shared lock; this session followed it.

## For the owner (nothing asked: he was asleep)

- 🎯 `530/070`: Rock Yard's truck. One card or two on the home list, and how a
  reader switches menus.
- 🎯 `080/120`: may the missing McDonald's and Subway branches be read from Google
  Maps, as the hours were?
- 🎯 `460/020`: now smaller. Is a hand pass over the recipes worth it only for
  ingredients split across two steps?
- ⏳ `250/130`: the shopping-list sync review is briefed and waits on his approval.
- Carried, unchanged: nine private-term matches in published records.

## Why it stopped

**Everything left is blocked.** What remains open waits on the owner's answer, on
content only he can supply, on his approval of a review, or on a second region or
a real food-truck schedule that does not exist yet. The last run closed on the
same words and three items were not blocked, so this time the reason on each parked
item that is not marked as the owner's was read, not only its state line. The ones
marked 🎯 were not re-opened, except where a pointer led there.
