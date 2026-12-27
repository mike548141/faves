- [ ] **28p — The 70 ladders a human must rule on, one at a time** `[L][data]
      [design]` — population B's hard half, and the part that must not be
      automated.

  **Re-checked 2026-12-27 (work run `6440e5aa`), counted at `72cd7235`.** This
  can start. `find_variants.py` lists 94 groups (341 rows, 21 venues):
  - **40 wait on the owner** (`060`, 28i): their variants differ on a dietary
    claim.
  - **9 wait on a shape:** KK Malaysian 4 and R & S Satay 5 carry a second price
    (`490/030`), which cannot sit beside a choice yet (ADR 0130 §4).
  - **45 are free**, one at a time. Two are plain merges: the small and large
    fries at Taj on Wheels and at Yalla Fried Chicken. Leave Yalla's chicken and
    falafel salad bowls until `060` is answered: neither carries a claim yet,
    and the falafel one may earn one.
  - **Carried from `170` (28t):** let an option carry its own order `code` and
    note, with a short decision record. It frees three groups (Regal's stir-fry
    with seasonal vegetables, The Catch's teriyaki, Churton's steamed rice).
    Also, on the next reading of Hell's menu, find out what a 1.5L bottle costs.
  - **Carried from `490/050`:** a size and a protein together on one dish
    (Abrakebabra) has no shape yet (ADR 0130 §4).

  The counts below are the 2026-09-09 ones and are superseded.

  **Measured at `e50c0ee`.** Of the 133 split-row groups, **70 have siblings
  that differ in more than name and price**: `tags` diverge in **58**, `desc`
  in **46**, `prices` in **6** (a group is often both). Every one is a
  judgement about whether the venue is selling one dish or two.

  🔎 **`28a` is right about these and wrong about the other 63, and this item
  is where its reasoning survives.** Its argument — *"a size variant needs its
  own desc, tags, section, availability and `addOns`, and once it needs all
  five it **is** a dish"* — is a test, and applying it to the corpus splits it
  53/47. Do not discard the argument; use it as the rubric.

  🛑 **36 of these 70 are the dietary-claim groups from `28i` and cannot be
  touched until that is ruled.** They cost 58 rows a claim they carry today.

  **The rest divide by why they diverge, and each wants a different answer:**
  - **`desc` differs but says the same thing** — Abrakebabra's kebabs read
    *"Served in white flat bread…"* plus the meat. The description is the
    choice restated; it merges into the option's own words.
  - **`desc` differs materially** — Regal's Half/Whole duck, 1841's Ironside
    200g/400g. The base keeps what is true of both; the gram weight belongs to
    the option.
  - **`prices` differ in shape** (6 groups) — a per-channel price on one
    sibling and not the other (ADR 0089). A `selects` option carrying a price
    per door is a shape neither ADR describes. **Likely a further ask.**
    - 🔀 Tidied 2026-11-16 (C0728, verified high; Mike approved 2026-11-16):
      the "Likely a further ask" above is a forecast, not an ask of Mike
      yet. It is this item's: the 70 groups are worked first, and any group
      that does need him is deferred to him one at a time, as "What proves
      it landed" below says. Nothing above was changed; the original text is
      as it was. To revert: delete this line (its commit is listed in
      docs/sessions/2026-11-16-0545-asks-tidy-applied.md).
    - 🔀 2026-11-16 (C0728): removed the 🎯 marker from the line above, because
      this ask is closed / not Mike's (tidy line above). Original: a 🎯 stood
      just before "**Likely a further ask.**" on that line. To revert:
      git revert this repo's marker commit (listed in
      docs/sessions/2026-11-16-0638-asks-markers-removed.md).
  - **Not a ladder at all.** `28b` already found these and they must be
    honoured: Heineken on-tap / bottle / **0.0 alcohol-free** is not a size
    ladder, and Sushi Bi's Platters 1–9 are nine compositions. `28h`'s
    enumerator will offer some of these; **refusing one is a result, not a
    gap.**

  ✅ **What proves it landed.** Not a count — a **decision recorded per
  group**. Each group ends in one of three states, written down: merged (with
  the same evidence `28o` demands), refused with a reason, or deferred to the
  owner. `28h`'s enumerator reports zero groups in no state at all, which is
  the only claim worth making here.

  **Depends on:** `28i` for the 40 groups above only. `28o` is done.
