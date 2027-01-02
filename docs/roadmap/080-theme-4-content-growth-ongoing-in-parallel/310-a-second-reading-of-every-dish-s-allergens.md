- [x] **A second reading of every dish's allergens, by something that reads**
      `[M][data][safety]` — filed 2026-12-27 by work run `6440e5aa`.

  🛑 **Closed by the owner, 2027-01-02 (session `6440e5aa`), in his words:** *"You
  are wasting far too much time and energy 2nd guessing menus for allergens,
  ingredients etc. Stop it its a waste of my time and money. It would be fine if they
  were real and valuable but you are regularly asking the same questions repeatedly
  over weeks and months"*. Said when asked about the diet labels below. So no label
  changes, no question here is asked again, and the list of warnings that may be wrong
  is not worked through. What shipped stays.

  ✅ **Read and applied 2026-12-27 (work run `6440e5aa`),
  [ADR 0181](../../decisions/0181-a-dish-takes-the-allergens-its-name-settles-and-no-guess-beyond.md);
  claim released.** Eight readers, all 3,829 dishes, 738 findings, each judged by a
  session that found none of them. **659 tags added on 48 venues, none
  removed.** 82 findings were held, each with its reason, in
  `data/intake/allergen-reading-2026-12-27.json`. About two in five of the tags come
  from new rules in `tag_allergens.py`, so the next menu read gets them too.
  - The ones that mattered most: a nasi lemak and a kung pao chicken with no peanut
    warning, 36 kebab-shop rows with tabouli and no gluten, seven ramen bowls with no
    gluten, 17 BurgerFuel burgers with none (`080/160`'s open gap, closed by the venue's
    own bun-swap line).
  - review: not warranted. Every change adds a warning, each one's tip quotes the menu
    where a rule made it, and a wrong one is one edit to undo.

  **Withdrawn 2027-01-02, kept as history.**
  1. **Nine dishes whose words contradict their diet claim.** Four now warn beside the
     claim: *Gluten free kebab* (Wellington Kebab Grill) and *Falafel Iskender*
     (Abrakebabra), both with tabouli; the Victoria Tavern's vegan squash with labneh;
     Sprig + Fern Berhampore's vegan polenta sticks with aioli. Five are unchanged and
     are questions for the venue: 1841's beef salad (crispy noodles), Crêpes a Go Go's
     croque monsieur (béchamel), Hei's mala fries twice (ponzu mayo), Gold Lining's
     curly fries (aioli or tomato sauce). **Does the claim come off until the venue
     answers?** Recommended: yes for the first four, because the Gluten free filter
     still offers the kebab to a coeliac.
  2. **Is a dish called "sambal" tagged shellfish?** Eight are held (ADR 0181).

  **Warnings the readers think are wrong**, none touched, because taking one off needs
  better evidence than putting one on: ginger beer tagged gluten (Spices Indian,
  Khandallah Trading Company); Hell's Sinister tagged dairy beside *"No cheese"*;
  Charley Noble's ceviche (*"Tiger's milk"*) and zucchini (coconut cream) tagged dairy;
  Hei's glutinous rice dumplings tagged gluten; Crêpes a Go Go's Uncle Green tagged
  dairy, with vegan cheddar. A session can check each against its rule.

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
