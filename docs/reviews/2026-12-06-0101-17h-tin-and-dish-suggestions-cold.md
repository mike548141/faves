# Cold pass — a scaled recipe suggests a tin, or a count of vessels (17h, ADR 0175; refs-only)

**Board:** `docs/roadmap/250-theme-17-cook-mode-recipes-you-can-actually-co/110-cold-review-owed-17h-tin-suggestions.md`
**Status:** BRIEF ONLY, queued (2026-12-06) — the review has NOT run. It waits
on the principal's approval of the review tier for the drain that takes it.

## Provenance

Written 2026-12-06 0101 UTC by a headless brief-writer (Claude Opus 5.5,
transcript `55343feb`), started by a fleet health sweep, orchestrator session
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
- this brief-writer (transcript `55343feb`).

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

Two commits on `main`, built and landed 2026-12-05 UTC by work run `1523cc47`.
First confirm your tree has them: `git merge-base --is-ancestor defda98f HEAD`
must exit 0 before any reading starts (an orchestrator merges `origin/main`
into the review branch before it spawns).

| Commit | What | Files |
|---|---|---|
| `e2f1d726` | the data and its gate | `site/data/restaurants/cook-at-home.json` (`vessels` on five recipes), `tools/validate.py` (`check_vessels`, `_numbers_in`, `VESSEL_*`), `tools/test_validate.py` (new mutation cases), and the regenerated `site/data/summary.json` and `catalogue.json` |
| `defda98f` | the code, tests, checks and record | `site/js/vessels.js` (new: `OWNED`, `AREA_TOLERANCE`, `DEEPER_MAX`, `readVessel`, `nearestOwned`, `suggest`, `stepWithVessels`, `showStep`), `site/js/recipe.js` and `site/js/cook-ui.js` (both switch `convertStep` to `showStep`), `site/sw.js`, `tests/vessels.test.js` (new), `tests/step-units.test.js`, `tools/recipe_check.mjs` (§ 9d), `tools/cook_check.mjs` (§ 12c), ADR 0175, `docs/ARCHITECTURE.md`, `docs/decisions/README.md`, `CHANGELOG.md` |

Two later commits on `main` touch `tools/cook_check.mjs` only (`356ac81e`,
`9bc32074`, item `260/070` and `340/430`: where its US-units notification
assertion sits in the run); no later commit touches any other path above
(checked at `d56fd081`). Review the files as they stand.

**Read each commit body-free**, never with plain `git show`: it prints the
message body (the builder's account, barred until phase 2) ahead of the diff,
and reading is atomic (`REVIEW.md` rule 1). From the repo root or any worktree:

```sh
# bash or zsh, from the repo root or any worktree
T="$(git config hooks.atelierTools)"   # atelier's tools directory
D=docs/roadmap/250-theme-17-cook-mode-recipes-you-can-actually-co
X=(--also-exclude "$D/090-17h-a-scaled-recipe-needs-a-different-tin.md"
   --also-exclude "$D/110-cold-review-owed-17h-tin-suggestions.md"
   --also-exclude docs/decisions/0175-a-scaled-recipe-suggests-a-tin-beside-its-own-words.md
   --also-exclude docs/decisions/README.md
   --also-exclude CHANGELOG.md)
python3 "$T/coldsweep.py" --commit e2f1d726 "${X[@]}"
python3 "$T/coldsweep.py" --commit defda98f "${X[@]}"
python3 "$T/coldsweep.py" "${X[@]}" '<pattern>'   # tree search, same exclusions
```

`X` bars every path listed under *Rule 2* below that `coldsweep.py` does not
already bar by default (it bars `docs/sessions/`, `docs/reviews/` and the
pre-split done board; `--commit` with no `--path` also leaves the board store
out). `docs/decisions/README.md` is barred for its ADR 0175 entry, a summary of
the decision; read any other ADR by its own file. `defda98f`'s
`docs/ARCHITECTURE.md` hunks (the `vessels` field and the `vessels.js` module
line) are the compact current truth and are not barred. A tree search also
shows `docs/ROADMAP.md`'s one-line index entries for `090` and `110`; those
titles are not the builder's account.

**Intent records** (refs only; read at phase 2, after your findings are
written): ADR 0175; the item files `250/090` and `250/110`; `CHANGELOG.md`'s
17h lines. Read freely at any time, as the machinery this builds on or is
measured against: ADRs `0076` (a quantity is scaled only if it can be written
back unchanged), `0172` (method-step measures convert for a US reader, and its
tin rounding), `0162` (a yield is prose), `0103` (a thing named by position);
`site/js/step-units.js` and `site/js/quantity.js` (`SCALES`, `scaleFor`); and
the research `data/cooking-times/` (`README.md`, `scaling-rules.json`), above
all its cases `batch-same-item`, `tin-same-tin-deeper`, `bake-halved` and
`oven-crowding-multiple-trays`.

## Type

Built and shipped code in a public PWA (a push to `main` is the deploy), plus a
new data field and its validator, plus a decision that forecloses alternatives:
ADR 0175 fixes how a suggested tin is computed (area at the same depth, a table
of owned sizes, a 10% area tolerance), what is said when nothing fits, and that
a vessel is keyed by its words rather than a step number. The suggestion is
advice a person acts on in a kitchen. Whether any part is doctrine by function
(`REVIEW.md` rule 3) is for you to judge and state.

## Why it earns a review

The worst failure is **a suggestion that reads plausibly and is wrong**, taken
as the recipe's own advice because it sits inside the step's words: a tin too
small (batter too deep, a raw centre, an overflow in the oven), a count that
crowds one tray, or a count that means something other than what it says. The
unit tests prove the arithmetic and the wording against expectations written by
the same run; nothing proves a 28 cm tin bakes a doubled cake, the size table
is partly unsourced, and in normal use a plausible bracket raises no flag. A
wrong tin costs a bake, not data, but every reader who scales one of these five
recipes meets it.

## Scope and the four lenses — run all four

Scope is the whole commitment: the owner's ask, the decision and what it
rejected, the size table and tolerance, the code, the data, the validator, the
tests (a wrong test verifies nothing), the two browser checks, the docs, and
real-world behaviour, exercised wherever this machine allows. An impossibility
claim states its grounds (no pass can bake a cake; say what stands in for it).

1. **Approach & assumptions** — the most important. Name the load-bearing
   assumptions yourself, as your first act, before reading the list below.
   Measure the approach against `data/cooking-times/`, which the decision says
   it follows and which nothing in the code reads.
2. **Correctness & quality** — does the code do what the decision says, at
   every scale a reader can reach (the four presets in `quantity.js` `SCALES`
   and the by-people scales such as `x3/2` and `x5/4`); anything overclaimed,
   stubbed or silently cut.
3. **Completeness / harvest** — every surface that shows a method step
   (`REVIEW.md` V3): the recipe page, cook mode's face, what it speaks, its
   timer notification, the collection preview, a personal recipe, the
   shopping list; every recipe in the corpus that names a vessel by size or
   count and carries no record; the docs.
4. **Security & privacy** — a must. `vessels` also reaches the renderer from a
   person's own recipes (localStorage, and sync): check what a crafted record
   can make the page insert into a step and how that text is rendered, and
   whether a hostile record can cost more than one step. Check against open
   catalogues (OWASP ASVS, OWASP Top 10), not memory. Aim `/security-review`
   at the JS delta by staging it in a scratch worktree of your own; weigh it as
   one input. Never run it over this file while the held-back sibling is
   still unread.

Run the standing checklist (V1–V7) unasked.

## Load-bearing claims to attack

The record's own claims, in its own terms — a floor, never a fence. Damage each
with a probe or confirm it by re-driving it; do not reason about it.

- **C1** — At scale `f` the same depth needs `f` times the area, so a round or
  square tin's side grows by √f and a rectangle's area by `f`; keeping the
  depth keeps the recipe's times and cues about right.
- **C2** — The owned-size table (`vessels.js` `OWNED`, cm and inch, round,
  square and rect) lists sizes people own, and a size whose area is within 10%
  of the need is a safe answer.
- **C3** — Where no owned size fits, the fallbacks are honest: a whole number
  of the recipe's own tins (2× and up); "the same tin, deeper" only to 1½× and
  only with the recipe's own doneness cue; "shallower" below 1× only with the
  cue; else nothing, and the step reads as written (ADR 0076).
- **C4** — A count vessel scales by count, to a whole number only, and the
  number shown is the number of vessels the reader needs.
- **C5** — Nothing is shown at 1×, and nothing for an area vessel within 10% of
  1×.
- **C6** — The suggestion sits beside the recipe's words, never instead of
  them, and the recipe page, cook mode's face, its speech and its notification
  all show the same text because all call `showStep`.
- **C7** — A US reader gets the suggestion in inches by ADR 0172's tin
  rounding, with no second code path; a metric reader of an inch recipe sees
  inches, the author's unit.
- **C8** — A vessel keyed by its words cannot land on the wrong step: a record
  whose text is not in the step exactly once is skipped there, and
  `validate.py` requires the text exactly once across the method, every figure
  in `size`/`count` to be a figure the text writes, and `doneness` verbatim
  with no digit.
- **C9** — A malformed vessel from a personal recipe is no record at all
  (`readVessel` returns null) and its step shows as written.
- **C10** — No cooking time is shown, changed or computed; the only time words
  are "check early" and "expect it to take longer".
- **C11** — The five records in `cook-at-home.json` are right: each tin or
  count is what its recipe means, and no other recipe in the corpus names a
  sized tin or a count that should carry one.

## Grounding — re-run lines

Each run once by the brief-writer on 2026-12-06, in a detached worktree of
`origin/main` at `d56fd081`, Node v24.18.0, Python 3.14.6, machine load about
20 on 12 cores. Re-run every one; a line that no longer reproduces is a
finding.

- `nice -n 19 node --test tests/vessels.test.js tests/step-units.test.js` →
  44 tests, 44 pass, exit 0.
- `python3 tools/validate.py` → `All 66 restaurant file(s) valid (75
  warning(s)).`, exit 0.
- `python3 tools/test_validate.py` → `All 386 mutations behaved as specified.`,
  exit 0, about 15 minutes wall-clock at load 8–20 (a first attempt was cut
  off by the brief-writer's 10-minute tool limit, not by the test; CI runs
  the same line in about 7 minutes).
- `FAVES_CDP_TIMEOUT_MS=90000 FAVES_CLICK_SETTLE_MS=6000 node
  tools/recipe_check.mjs` → `OK — 109 passed, 0 failed`, exit 0,
  no `↻` retry line; § 9d's eight assertions all PASS.
- `FAVES_CDP_TIMEOUT_MS=90000 FAVES_CLICK_SETTLE_MS=6000 node
  tools/cook_check.mjs` → `OK — 93 passed, 0 failed`, exit 0, no
  `↻` retry line; § 12c's two assertions PASS.

Also run each new test in `tests/vessels.test.js`, the new `test_validate.py`
cases, `recipe_check` § 9d and `cook_check` § 12c against the parent of
`e2f1d726` (a scratch worktree at `e2f1d726^`, with the test files copied in)
to show each fails on the old code; a test the old code passes proves nothing
about the change.

**Live systems.** None is needed. A read of the deployed site (a recipe page
at 2×, its `sw.js` `SHELL_VERSION`) is read-only and allowed. No live write is
in scope; any write to a deployed system is **NOT RUN, and not to be run by the
pass**.

## Rule 2 — what is barred until your findings are committed

"Committed" means durably written to your draft of this file.

- The two commits' message bodies (read with `coldsweep.py --commit`, above).
- The item files `250/090` and `250/110`, ADR 0175, its entry in
  `docs/decisions/README.md` and `CHANGELOG.md`'s 17h lines: the builder's
  account, and `110` carries the builder's own list of what to attack. If your
  onramp reads them, treat them as claims and disclose it.
- `docs/sessions/` and prior verdicts in `docs/reviews/`, which `coldsweep.py`
  bars by default.

## Non-goals

- 17i (`250/100`): whether and how cooking times follow the scale. The owner
  holds it open; in scope only as far as C10 and the words this change uses.
- 18e and ADR 0172's unit conversion itself, except where a suggestion passes
  through it (C7).
- A reverse inch-to-metric conversion, which ADR 0172 rejected.
- The 17a scaler and the scale control (ADR 0076, `250/080`), except where a
  scale reaches `suggest`.

If a non-goal fences off a risk the work actually carries, say so as a finding.

## The held-back sibling

`2026-12-06-0101-17h-tin-and-dish-suggestions-cold.deferred.md`, held user-local
outside the repo (the queue reader finds it by name). Open it only after your
findings are durably written here; then fold it in below your verdict and
delete it (`REVIEW.md` rule 1).
