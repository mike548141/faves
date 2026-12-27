- [ ] **A branch has a kind: mobile, temporary or permanent**
      `[M][schema][ux]` — owner-raised 2026-11-15: *"Branch a LOCATION which
      can be mobile (like a food truck), temporary (opened with the
      intention of closing it again soon even if you dont know the date it
      will be closed like a pop up restaurant), or permanent (nothing is
      truly permanent but its there until tis not)."* Nothing built.

  **What each kind changes:**
  - **Permanent** — today's branch. Its `lifecycle` already records a
    closure when one happens (ADR 0132).
  - **Temporary** — a pop-up. It has an opening and an *intended* end that
    may be undated. A card can say "pop-up", and a refresh can ask whether
    it is still there sooner than for a permanent branch.
  - **Mobile** — a truck. Where it is comes from dated spots (`520/010`:
    sighting, announced or booked, schedule), not from an address.

  **The Food truck option in the Dining filter is a stand-in for this.** It
  reads the `food-truck` vibe today (`520/050`); once a branch carries
  `mobile`, the option reads the branch instead and the vibe can retire.
  Default when absent: permanent, so no current file changes.

  **Re-checked 2026-12-27 (work run `6440e5aa`):** **nothing here is a question
  for the owner.** The 2026-12-20 note that stood here held this back because
  `mobile` seemed to need a shape `520/010` had not settled.
  [ADR 0169](../../decisions/0169-provider-branch-and-menu-are-three-independent-objects.md),
  written on his *"yes"* (2026-11-15 11:04 UTC, session `1bdd7eb4`), had already
  settled it: a branch is permanent, temporary or mobile; absent means
  permanent; and a mobile branch's place comes from where it is seen or
  announced, *"not from an address"*.

  What is left is build order. ADR 0169 proposes it second, after
  [`070`](070-stage-1-a-branch-can-serve-its-own-menu.md). On its own it changes
  nothing on screen, since no place in the data is a pop-up and the trucks
  already filter by their vibe. So build it with `520/010`'s sightings, the
  first thing to read it.
