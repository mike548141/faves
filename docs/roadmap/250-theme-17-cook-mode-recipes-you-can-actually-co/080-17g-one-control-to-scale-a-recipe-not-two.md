- [ ] **17g — one control to scale a recipe, not two** `[M][design][ux]` —
      owner-raised 2026-12-03 (session `276ac42f`), from a screenshot of the
      Chocolate Lava Cakes recipe page (Serve [−] 8 [+] people above the
      ½× / 1× / 2× / 3× row). Unclaimed.

  ✅ **Answered 2027-01-02 (session `6440e5aa`): he picked "Servings only"**, from
  options a session wrote, over the recommended "Servings + Double". So the people
  stepper stays, the row of × buttons goes, and there is no Halve or Double. He was
  told that doubling a recipe for 8 takes eight taps. **Ready to build, `[S]`:** the
  recipe page, `recipe_check`, and an ADR replacing that part of 0162. A personal
  recipe with no serving count is the one case left to design: it has no stepper.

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
  - ~~2 of the 20 published recipes have no whole `serves`, so a servings-only
    page leaves them with no control at all.~~ **Corrected 2026-12-27:** those two
    (BBQ Prawns, Caramel Banana) have no line that can scale, so they show no
    control at all as shipped and would lose nothing. The fallback matters only
    for a personal recipe (Theme 11) with no `serves`.
  - **15 of the 18 serving counts are our own estimates** (measured 2026-12-27).
    Only Liège Waffles, Tiramisu and the lava cakes state one. "Serve 6" often
    rests on "about 4"; "double it" never does.
  - At 2×, only three recipes have a line that cannot scale, one line each. Since
    2026-12-20 the page also names the nearest people counts that scale cleanly
    (`060` part 2).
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

  **Answered above. When you want more or less of a recipe, what should the page
  show?** Written 2026-12-27 (work run `6440e5aa`) from the options he framed above.
  The screens are at 390 px, under the "Ingredients" heading. As shipped there are
  three rows: `Serve [−] 8 [+] people`, then "Written for 8 people. Pick 2 to
  32.", then the buttons `½× 1× 2× 3×`.
  - **(a) Servings only.** One row, `Serve [−] 8 [+] people`, with the small line
    under it. Doubling 8 takes eight taps. A recipe with no count shows the ×
    buttons instead. `[S]`. Doubling gets slow, and the number is usually our
    estimate.
  - **(b) Servings, with doubling inside it.** The same row, and the small line
    can be tapped: "Written for 8 · Halve · Double". Double takes the count to 16.
    No row of × buttons. `[S]` to `[M]`. The 3× button goes; [+] still gets there.
  - **(c) One line that opens a sheet.** The page shows only `Serves 8 · Change`.
    Tapping opens a sheet with the stepper and the × buttons. `[M]`. The barest
    page, but every change costs two more taps.
  - **(d) A setting** that picks which control shows. `[M]`. Most readers never
    find it, and it is one more setting to back up and sync.
  - **Recommended: (b).** It follows his lean toward servings, keeps "double the
    mix" to one tap, and leaves one control on the page. (c) if he wants the page
    as bare as possible.

  His answer unblocks the build at once: the recipe page, its browser check, and
  an ADR replacing part of 0162. Cook mode and the shopping list read the scale,
  not the control, so neither changes.

  **Surfaces:** the recipe page (`recipe.js`), cook mode (reads the scale key
  at the tap, `cook-ui.js` `openCookMode`; it has no scale control of its
  own, checked 2026-12-03), the shopping list's stale flag (ADR 0124).
  Te reo for any new label (`060` part 1's note on "Serve"/"people").
