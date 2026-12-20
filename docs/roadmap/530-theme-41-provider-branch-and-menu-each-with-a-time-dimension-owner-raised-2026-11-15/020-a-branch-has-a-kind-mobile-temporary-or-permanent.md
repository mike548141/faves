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

  🎯 **Owed ask, found 2026-12-20 (work run `505cd8cd`, which looked at
  building this and stopped):** `mobile` cannot be built without settling
  the shape [`520/010`](../520-theme-40-mobile-venues-food-trucks-roadside-stalls-and-market-days-owner-raised-2026-11-14/010-a-branch-that-moves-the-roaming-branch-and-its-dated-spots.md)
  holds as *"⚑ Owner's call on the shape; nothing built until a real truck
  is named"*. A `kind: "mobile"` on a branch that still carries a street
  address picks between that item's options (a pitch as a branch, a roaming
  branch with `spots[]`, a record kind) by the back door. What the owner is
  asked, when this is next put to him: **should `kind` land now for
  `temporary` and `permanent` only, with `mobile` waiting for 520/010's
  shape, or wait whole?** Recommendation: wait whole. Today `kind` would change
  nothing on screen (no venue in the data is a pop-up, and the eight trucks
  already filter through the `food-truck` vibe), so an early field buys
  only a decision made in the wrong item. Not put to him yet.

