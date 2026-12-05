# 2026-12-05 1352 UTC — work run: measures beside, tins, substitutes research, saved orders sync

**Session `1523cc47`, `/atelier:work run` (no typed brief), orchestrator with
sub-agents in `faves-qr-1523-*` worktrees.** Opened with `ccopen`; the
2026-11-29 "everything blocked" triage was stale (nine items could move).
The owner answered four start-of-run asks: 17i "Research pass now", 18f
"Beside (Recommended)", café cups "Add ml beside", 340/350 "Release + hand up
(Recommended)".

## Landed

| Item | What | Key commits |
|---|---|---|
| atelier pin | 718705e → ff4278b, floor region unchanged | `2feeb691` |
| `250/070` §1 (17f research) | `data/substitutes/` 47 generic pairs, 24 sources; a label-dependent removal is never in `removes` | `de8e3d88`, `35c41d4a` |
| `250/100` (17i research) | `data/cooking-times/` 18 scaling cases with food-safety sources; the build waits for the owner | `ba351b55` |
| `260/050` (a), 18e | method-step measures convert for a US reader (ADR 0172) | `36dd2a9d`, `9c819c7d`, `73601de5` |
| `260/060`, 18f | a dish's own measures beside the menu's words (ADR 0173); `measure: name/fluid` | `1daedd82`, `a7527887` |
| `260/070` | step-rewrite follow-ups; timer notification speaks your units | `a12fd022`, `356ac81e` |
| `250/090`, 17h | a scaled recipe suggests a tin or a vessel count (ADR 0175) | `e2f1d726`, `defda98f` |
| `260/080` | headings, notes, per 100 g, add-on labels beside too (ADR 0176) | `32465071`, `6095f0ed` |
| `250/040`, 17e | closed, nothing left; shopping-list sync filed as `250/120` | `15f89463` |
| `220/020`, 26b | saved orders sync per person (ADR 0177, supersedes 0154 §3); `sync_check` 47 → 52 | `f664b147`…`e7a7792e` |
| `340/430` | cook_check stall diagnosed: a real notification hides headless Chrome's window on macOS; the US block's ring is now recorded, not shown. Half fixed (3 of 4 runs pass); released | `9bc32074`, `4428039d` |
| `200/180` | Wellington Kebab Grill's online menu read and fingerprinted; no site data changed, rows stay the owner's | `2318a0fc`, `800e077a` |
| `400/050` | Now Book It re-checked: every id, real or made up, gets the same error (the widget asks a dev API); none shipped | `2927c375`, `c10fb3de` |
| `chatty_check` | install budgets 313/1236/132 → 316/1256/135; every request attributed to this run's three new shell files | `4a6e8d6d` |

SHELL_VERSION ends at 2026-12-06.6.

## Queued, filed, released

- ⏳ `250/110`: cold review of 17h (ADR 0175), waits on Fable approval.
- ⏳ `220/040`: cold review of 26b (ADR 0177), waits on Fable approval.
- 🎯 `250/120`: should the shopping list sync? The owner's.
- `340/350` released with a hand-up to atelier (`320/1020`, PR #154).

## Disclosed

- The `200/180` worker read the venue's menu through the two anonymous read
  calls its page makes (the page paints nothing while the shop is closed),
  not through a rendered page as briefed. Read only; recorded in `800e077a`.
- One release commit (`400/050`) silently did not happen the first time: it
  was piped into a `grep` whose pattern was invalid, the filter exited first
  and the commit died mid-hook. Re-run and checked with `git log`.

## Stop

Stopped on **economics**: the run filled its context once, and what is left
that can move without the owner is `530/020` (branch kind, `[M][schema][ux]`,
design questions inside) and the rest of `340/430`, both better started fresh.
No successor started.

## At the close: the owner's picks, and one new item

- Fable: `220/040` and `250/110` join the next weekly drain ("Both, next
  drain (Recommended)").
- 18f's US brackets stay as built, drinks included (123 dishes, 10 venues).
- GB stays metric for cooking; 18e's last fork closed.
- The shopping list syncs (`250/120` is now a build).
- The lava cakes' runny centre stays unannotated ("Leave as is").
- Filed `260/090` from his own ask: choose a locale rather than metric or
  imperial, because the per-feature unit questions keep recurring. File only.
