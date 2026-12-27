- [ ] 🎯 **Which of the other 55 places deliver?**
      `[S][data][owner-input]` — opened 2026-09-09 by the Delivery filter
      ([ADR 0117](../../decisions/0117-a-door-is-declared-never-derived.md)),
      which shipped the option the owner asked for and can only answer for the
      places the corpus can evidence.

      **Re-checked 2026-12-27 (work run `6440e5aa`):** this said 10 of 57 and
      47 silent. It is **10 of 65 marked, 55 silent**: 8 food trucks, 10 places
      with no menu yet, and 37 others. The nine with an *"order on our site"*
      link are all still unmarked.

      🛑 **The 55 are SILENCE, not a no.** The filter treats them as
      not-delivering because the other mistake is worse: a reader rings a shop
      and is told no. Nothing here is a finding about those places.

      🎯 **One question.** The Delivery filter finds 10 places. May Claude read
      the other places' own websites and mark the ones that say they deliver?
      - **Yes, every place with its own website** (39, trucks left out;
        recommended). Marked only where the site says so, and silence stays
        unmarked, so it should not produce a false yes. Some deliver and don't
        say.
      - **Only the nine with an online-ordering link:** `crepes-a-go-go` ·
        `dragonfly` · `gong-cha` · `pandan-asian-cuisine` ·
        `rock-yard-restaurant` · `rs-satay-noodle-house` ·
        `satay-kingdom-cafe` · `sushi-bi` · `the-catch-sushi-bar`. Quicker, and
        leaves most of the gap.
      - **Leave it.** Someone choosing Delivery keeps seeing 10 places.

      It is his to say because menu content is owner-supplied or owner-directed
      (`CLAUDE.md`). His words on this filter (2026-09-09, session `7c08e642`)
      asked for the option, not for how to fill it.

      🔎 **One needs no answer.** Abrakebabra's own home page, saved 2026-10-16
      on his direction for `200/180`, says *"We now have delivery and online
      ordering options available"* and names Uber Eats, Delivereasy and
      DoorDash. ✅ Marked 2026-12-27 from the saved page (work run
      `6440e5aa`), so 11 of 65 carry it. The saved pages for
      The Catch and Satay Kingdom do not settle those two.

      ⚠️ **Do not "fix" this by deriving the answer.** ADR 0117 §2 rejects
      deriving delivery from a dish's `prices.delivery` and from the raw
      `ordering` list. The second will look tempting: it is right there and
      already structured. It mixes couriers with pickup links, which is why the
      nine above are unmarked.
