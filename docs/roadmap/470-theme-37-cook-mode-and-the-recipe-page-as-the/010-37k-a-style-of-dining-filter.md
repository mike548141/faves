- ⏳ **WAITING ON THE OWNER — the build is done; what is left is his data
      entry.** Re-marked 2026-08-17 under the work-owed tri-state: no session
      can move this, so `[ ]` was inviting one to try.
      
      **Re-checked 2026-12-27 (work run `6440e5aa`):** of 65 places, 18 have
      a style, 8 are food trucks (which moved to the Dining list on 2026-11-15)
      and **39 have none**, so picking any style hides most of the list. He said
      he would fill them: *"Build it fully, I'll supply the values"*, a pick from
      options (2026-08-16 23:06 UTC, session `89409a01`).

      🎯 **Which of these 39 are wrong?** Below is Claude's guess at each, to
      correct instead of starting from nothing.

      🛑 **A DRAFT, NOT DATA.** Nothing goes into `site/data/` until he has
      corrected it. The guesses come from each place's cuisine, whether it has
      dine-in, and how similar places are already marked. Nobody checked them
      against the places. The choices are Quick eats, Counter order, Sit-down,
      Banquet and Fine dining; the last two are proposed for none.

      | Place | Draft style | How sure |
      |---|---|---|
      | 1841 Bar & Restaurant | Sit-down |  |
      | Babaili Malatang | Counter order | unsure |
      | Baylands Brewery | Sit-down | unsure |
      | BurgerFuel | Quick eats |  |
      | Caffiend | Counter order |  |
      | COSMIC Vape & Coffee | Quick eats | unsure |
      | Cozy Cake Shop | Quick eats | unsure |
      | Daily Bakery | Quick eats |  |
      | Gold Lining | Counter order |  |
      | Golding's Free Dive | Sit-down | unsure |
      | Gong Cha | Quick eats |  |
      | Groundup Cafe | Sit-down | unsure |
      | Hell Pizza | Quick eats |  |
      | Kaffee Eis | Quick eats |  |
      | KC Cafe | Sit-down | unsure |
      | Khandallah Trading Company | Sit-down |  |
      | KK Malaysian | Sit-down | unsure |
      | Little Sprig Seatoun | Sit-down |  |
      | Marigold Takeaway | Quick eats |  |
      | McDonald's | Quick eats |  |
      | Moore Wilson's | Counter order | unsure |
      | New Chapter | Counter order |  |
      | Pandan Asian Cuisine | Sit-down | unsure |
      | Pizza Pomodoro | Counter order | unsure |
      | R & S Satay Noodle House | Sit-down | unsure |
      | Satay Kingdom Cafe | Quick eats | unsure |
      | Simmer | Counter order |  |
      | Southern Cross Garden Bar & Restaurant | Sit-down |  |
      | Spices Indian | Quick eats | unsure |
      | Sprig + Fern Berhampore | Sit-down |  |
      | Sprig + Fern Petone | Sit-down |  |
      | Sprig + Fern Tawa | Sit-down |  |
      | Sprig + Fern Thorndon | Sit-down |  |
      | Takeaway @ Churton | Quick eats |  |
      | Thai Tara Express | Quick eats |  |
      | The Borough | Sit-down |  |
      | The Catch Sushi Bar | Quick eats | unsure |
      | Wellington Kebab Grill | Counter order |  |
      | Wellington Sourdough | Quick eats | unsure |

      **37k — a "style of dining" filter** — ⚠️ **CLAIM RELEASED 2026-08-16
      23:32 UTC. Build complete; what remains is OWNER DATA ENTRY, not open
      work.** Former claim (wt: faves-cook2, branch `style-37k`). **RE-CLAIMED
      2026-08-16 23:08 UTC (wt: faves-cook2, branch `style-37k`)** on the four
      rulings above. Files: `site/data/restaurants/*.json` (vibe values only),
      `tools/validate.py`, `site/js/filters.js`, `site/js/app.js`,
      `site/index.html`, `site/js/reo.js`, `site/css/app.css`.
      🚩 **Overlaps everyone**: the venue files and `app.js` are wide surfaces.
      Shout before touching a venue file's `vibe` array or the home-card chip
      render. Superseded claim note below.
