- [~] 🔎 **A second reading of every dish's allergens, by something that reads**
      `[M][data][safety]` — filed 2026-12-27 by work run `6440e5aa`.

  (claimed 2026-12-27-2228 UTC, session 6440e5aa, worktree
  faves-qr-6440-allergens)

  **Why.** Allergen tags on the corpus come from the venue's own words, from a
  hand at transcription, and from `tools/tag_allergens.py`, which matches words.
  `080/160` showed what matching misses: a food named by a word no rule knows. No
  reader, person or model, has been over every dish. A reading of the 47 ingredient
  substitutes the night before (`250/070`) tightened ten.

  **What it does.** Readers go through every dish in every venue, each with the
  tags it carries, and report two things only: an allergen the menu's own words
  imply and the tags lack, and a diet claim the words contradict. Each finding
  quotes the menu. A second reader, not the one who found it, judges each before
  anything is written.

  **Bounds.** ADR 0025's one-way rule holds: a reading may add a `contains-*` tag
  and never `gf`, `df`, `v` or `vg`. A contradicted claim is reported, not removed.
  Dishes the menu says nothing about stay untagged: "not stated" is an answer.
