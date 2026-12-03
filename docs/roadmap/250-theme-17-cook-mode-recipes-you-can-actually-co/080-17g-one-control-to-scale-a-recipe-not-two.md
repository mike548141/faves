- [ ] 🎯 **17g — one control to scale a recipe, not two** `[M][design][ux]` —
      owner-raised 2026-12-03 (session `276ac42f`), from a screenshot of the
      Chocolate Lava Cakes recipe page (Serve [−] 8 [+] people above the
      ½× / 1× / 2× / 3× row). Unclaimed.

  **The ask (owner, 2026-12-03, spelling corrected, verbatim otherwise):**
  *"I don't like the clutter of having both the multiplier and the number of
  people to serve as controls to adjust the cooking time, ingredient volumes
  etc. I don't know if I prefer the multiplier (which is what I would typically
  think of it as i.e. we have lots of people so let's double the mix) or the
  number of servings. I am leaning toward the number of servings as the control
  to adjust the recipe — but I am wondering if we make it a user preference as
  to which type of control they use or if there is a UI/UX design that allows
  them to use either (e.g. an adjust servings button) that shows them both
  controls and they can use either. Undecided — but what I can tell you is I
  don't like having both controls on the page because (a) it looks cluttered
  and (b) I don't like having two controls that do [basically] the same
  thing."*

  **Settled by his words:** both controls must not show on the page at once.
  **Open, his to decide:** which one, or how a reader picks.

  **How it got this way.** [ADR 0162](../../decisions/0162-serve-n-people-and-makes-are-labelled-facts.md)
  (2026-10-18, 17a's finish) added the people stepper *above* the multiplier
  row, both moving one scale. It considered and **rejected** "replace the
  multiplier buttons with the stepper". That was a build session's judgement,
  not an owner ruling; this ask reopens it, so the build supersedes 0162 §3
  with a new ADR (never an edit to 0162).

  **Facts any option has to answer (checked 2026-12-03):**
  - **2 of the 20 published recipes have no whole `serves`** (BBQ Prawns,
    Caramel Banana, deliberately) — the stepper is not shown there today, so a
    servings-only page leaves them with **no control at all** unless they fall
    back to the multiplier. A personal recipe (Theme 11) may also lack `serves`.
  - The stepper is offered only within a quarter to four times the recipe, and
    odd counts leave many lines "as written" (`060` part 2: 14 people from a
    recipe for 12 left 7 lines unscaled). A multiplier only ever offers scales
    that mostly work; the stepper offers ones that mostly don't.
  - Both already write one scale key (`double`, `x3/2`, …) that the page, cook
    mode and the shopping list read, so the choice is about **the control,
    not the machinery**: no data or scaler change is needed for any option.
  - `recipe_check` and `cook_check` assert on both controls; whichever goes
    must take its assertions with it rather than leave them to fail or, worse,
    be deleted unread.

  **The options, as he framed them (for the build to put properly, with a
  mock-up; not asked now):**
  1. **Servings only** (his lean), with the multiplier as the fallback where a
     recipe states no `serves`. One control on most pages; the two outliers
     keep "double it".
  2. **A Settings preference** — servings or multiplier, one shown. Clean page,
     but a setting most readers will never find, and the no-`serves` recipes
     still need the multiplier.
  3. **One "Adjust" control that opens both** — e.g. the page shows `Serves 8`
     as a single tappable line; tapping opens a small sheet with the stepper and
     the ½×/1×/2×/3× presets side by side. Uncluttered at rest, both mental
     models available, nothing hidden in Settings. Costs a tap for every
     adjustment.
  A variant of 1 and 3 together: the stepper alone on the page, with the
  presets reachable inside it ("×2" as a shortcut on the stepper).

  **Surfaces:** the recipe page (`recipe.js`), cook mode (reads the scale key
  at the tap, `cook-ui.js` `openCookMode`; it has no scale control of its
  own, checked 2026-12-03), the shopping list's stale flag (ADR 0124).
  Te reo for any new label (`060` part 1's note on "Serve"/"people").
