- [ ] 🎯 **`prices` and `priceChannels` ship to every phone and nothing renders
      them** `[S][schema][docs]` — owner's decision, put by the Theme 38 review
      (`../../reviews/2026-09-07-1216-theme-38-cold-review.md` §5 strand 8, §6 C3,
      §7 D1).

  **Re-checked 2026-12-27 (work run `6440e5aa`):** still open, on one question
  only: what the screen looks like. This block is the live one. What follows
  it is history, corrected where it was wrong.

  - **His objection was misquoted here.** The words he typed (session
    `b1fe440b`, 2026-09-06 11:08 UTC): *"this is not how we are going to show
    pricing variances over time, per channel, delivered vs in-store. You have
    already been tasked with building a proper feature for more complex pricing
    situations and this is just you being lazy and dumping more content in the
    UI"*. So he expects a proper feature; he did not refuse one. ADR 0089's
    note and the comment in `site/js/menu.js` carry the same trimmed quote.
  - **What he picked, from options a session wrote:** "Build per-channel
    pricing now" (`b1fe440b`, 2026-09-06 08:04 UTC), then "Design a render you
    would accept" (`a7a8d169`, 2026-09-07 23:51 UTC).
  - **The data, counted at `72cd7235`.** 101 dishes at 2 venues. KK Malaysian:
    29 of its 47 dishes, delivery, $1 to $5 over the counter, mostly 22 to 26%.
    R & S Satay: 72 dishes, its own online ordering, 47 to 92% over, 65% on
    most. Both were read on 2026-07-06; the counter prices on 2026-08-26.
    Nothing in `site/js` reads them. They cost about 578 bytes gzipped.
  - **A fee on the order, or a price on the dish?** (`370/010`, closed into
    this item.) A price on the dish: the gap differs dish by dish, so no
    single fee on the order could produce it. His idea there was choosing
    *"dine-in vs takeaway (pickup) vs delivery"*, which is option 2 below.

  🎯 **For the owner: where should Faves say that a place charges more online
  or for delivery?** Not put to him yet.
  1. **One dated sentence beside the ordering link**, such as "Delivereasy's
     prices were about 25% above the counter in July 2026". Small. It does not
     give any one dish's price.
  2. **A "Counter / Delivery" switch above the menu** that re-prices the dishes
     and the order total. The fullest answer. Medium to large; only two places
     would have it, KK's would have gaps, and a dish with a size or meat choice
     cannot carry a second price yet (ADR 0130 §4).
  3. **Only on the order sheet**, under the total. Medium, with the same gaps,
     so many totals would be partial.
  4. **Move the prices to the record store.** Small, and reverses his pick.

  **Recommended: 1.** It is one line for each place, not one for each dish, it
  uses what is already held, and it does not block 2 later. The date has to
  show, because the reading is old.

  ---

  **History.**

  ✅ **OWNER RULED 2026-09-08 — OPTION 3, DESIGN A RENDER HE WOULD ACCEPT.**
  Not option 1 (keep them shipping on a promise) and not option 2 (move them to
  `data/`). So the fields stay in the payload **and** ADR 0047's test now has a
  deadline rather than an exemption: a screen must be named.
  🛑 **What the ruling does NOT license.** The thing he rejected on 2026-09-06
  is on the record in `site/js/menu.js`, trimmed (his full words are in the
  block at the top). A quiet second
  line under every price is the design that already failed. Anything proposed
  here has to be a different idea, not the same idea in a smaller font.
  That session put the disposition to him, not the design, and asked the next
  one to bring sketched alternatives with costs: the block at the top.
  📌 ~~And whichever lands, ADR 0089 is accepted, so his 2026-09-06 reversal
  needs a superseding note. It currently lives **only in a code comment**, which
  is the narrowest possible home for a ruling that changed a shipped feature.~~
  🛑 **FALSE — CORRECTED 2026-09-09. The superseding note ALREADY EXISTS and the
  reversal is NOT only in a code comment.**
  `docs/decisions/0089-a-dish-has-a-price-per-door.md` carries a section headed
  **`## Partly superseded, 2026-09-08 — the render, not the model`**
  (line 122), which opens *"Recorded here as a pointer, not as an
  edit. The Decision above is unchanged and its model still ships. One clause of
  it does not"*, quotes the removed line, and then quotes him (trimmed,
  though this said "verbatim": see the block at the top;
  lines 130-133), the same words this item attributes to the code comment
  alone. It also records his reasoning (*the ruling he had given was about the
  DATA MODEL … putting a second price on every row was a rendering decision
  nobody asked for*) and closes by routing the ADR 0047 question to this very
  item by number.
  🔑 **Why this correction matters rather than being pedantry: it inflates the
  item's own ask.** As written, this item tells the next session it owes a
  superseding note on an accepted ADR — a real piece of work, done carefully or
  not at all. That work is done. Left standing, the likely outcomes are a
  session writing a second superseding note on the same clause, or a session
  editing the accepted record because it believes nothing else covers it. The
  repo forbids the second outright.


  **The facts, measured at `de6d2b7`.** ADR 0089 (accepted 2026-09-06, owner-ruled)
  put a per-door price on the dish and a `priceChannels` block on the venue: **101
  dishes in 2 venues** (`kk-malaysian` delivery ×29, `rs-satay-noodle-house` online
  ×72). Its Decision says *"The dish row renders a quiet second line"*. The line
  shipped the same day and **the owner removed it the same day** (his words are
  in the block at the top). `grep -rn "priceChannels\|\.prices\b"
  site/js` finds no reader. Cost: 582 bytes gzipped across the payload.

  🚩 **Three records are wrong about it.** ADR 0089's Decision text; CLAUDE.md's
  `focus_check` blurb (*"the price on a row is the COUNTER price with the delivery
  one subordinate to it"* — the check asserts the **absence** of a second price);
  and this theme's own `010` item, which said it *"already renders"*.

  **Why it is a decision and not a tidy-up.** ADR 0047's test is *"name the screen
  that renders it"*, and the answer as at 2026-09-08 is none. ADR 0085 §5 already
  permits a channel note in `data/` as provenance. So three shapes are open:

  1. **Keep the fields in the payload** on the record that a render is owed and
     will be designed as its own piece of work. Cheapest; ADR 0047 stays
     unsatisfied on the newest field in the schema meanwhile.
  2. **Move them to `data/` as provenance** (ADR 0085 §5), keep `price` as the
     counter, let the `verifiedBy` caveat keep saying where a fallback price came
     from. `split_data.py` gains a third relocation; `--check` proves it.
  3. **Design a render the owner would accept** — not a second number on every
     row — and ship it, which satisfies ADR 0047 as ADR 0089 intended.

  Whichever he picks: ADR 0089 is accepted, so the correction is a superseding
  note, never an edit. ~~and his reversal needs a home other than a code
  comment.~~ ✅ **It has one — ADR 0089 § *Partly superseded, 2026-09-08*. See
  the correction above (2026-09-09).**
  🔑 `370/010` (30g)'s question, a fee on the order or a per-dish price, is
  answered by the data in the block at the top.

  📝 **BOARD HYGIENE 2026-09-09 — what this item still owes, and what it does
  not.**
  - ❌ **Owed and now removed from the ask: the superseding note on ADR 0089.**
    It exists. Corrected in both places above; the wrong text is struck through
    rather than deleted so the diff is legible.
  - ✅ **Re-measured and CORRECT as written: "101 dishes in 2 venues"**
    (`kk-malaysian` ×29, `rs-satay-noodle-house` ×72 — counted from
    `site/data/restaurants/*.json` on 2026-09-09, exactly 101). And
    `grep -rn "priceChannels\|\.prices\b" site/js` still finds **no reader**.
  - **Still his: what the render actually is.** The options are in the block at
    the top.
  🛑 **The bracket stays `- [ ]`.** A screen is owed and none exists.
