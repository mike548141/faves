- [ ] 🚩 **URL stability is NOT a constraint yet, and the day it becomes one is
  not marked on anything** `[S][design]` — owner-ruled 2026-08-17, in his own
  words, correcting a record that had said the opposite:

  > *"its fine to break URL's now because there are minimal users but ONCE there
  > are lots of users we don't want to break URL's"*

  **What this settles, immediately.** A query key, a path or a fragment may be
  renamed or retired outright **today**, with no compatibility path, because the
  audience is small enough that the cost is near zero. That is why the
  `?service=` shim was **dropped** rather than kept (`010`, and the note above
  `orderModeFromQuery` in `site/js/filters.js`).

  🔑 **What it does NOT settle, and this is the whole item: nothing tells a
  future session that the rule has flipped.** The condition is *"once there are
  lots of users"*, and this repo measures no users at all — there is no
  analytics, deliberately, and the [ADR 0001] zero-dependency floor plus the
  no-personal-data rule make most of the obvious answers unavailable. So a
  session in six months reads *"it is fine to break URLs"*, and it is a live
  instruction with an expired premise. **That is the same shape as a guard whose
  verdict does not depend on the thing it guards** ([ADR 0072]): the sentence
  reads identically whether the condition holds or not.

  🎯 **One question, low value, not put to him.** How will we know Faves has
  enough users that old links must keep working? Options:
  - **A date he sets.** Needs no measuring, and is wrong whichever way
    reality goes.
  - **The day he shares the site publicly.** The real trigger, but it relies on
    him telling a session.
  - **Check the visitor log when a change would break a link** (recommended).
    If anyone outside the household has visited in the log's 31 days, the old
    link keeps working. Nobody has to remember to flip anything.

    📎 **2026-09-28 — the premise above changed; the ruling is still open.**
  *"This repo measures no users at all"* was not true of the live site:
  Cloudflare Web Analytics has been injected zone-wide on `myspot.nz` since
  2025-10-20, and the owner ruled to keep and disclose it ([ADR 0134]). The
  edge request logs (31 days, per IP and browser) are the usable signal; that
  day they showed no visitor from outside the household in the window.

  **Re-checked 2026-12-27 (work run `6440e5aa`):** the question is still open and
  nothing has answered it. The visitor log was not re-read, so the
  2026-09-28 reading is the latest there is.

  ⚠️ **Until he rules, treat the permission as live but SAY SO at every use.**
  Read the visitor log first (a session's working rule, not his ruling). Any
  commit retiring a URL key must name this item, so the change is
  attributable to a permission with a stated expiry rather than to nobody's
  decision. Two places already do: `filters.js`'s `orderModeFromQuery` note and
  `010`'s record of the rename.

  📎 **Related and NOT the same question:** [ADR 0050] fixes *which* facets a
  shared link carries (area and cuisine, plus style from 37k). That is about
  what we choose to put in a URL. This is about what we owe a URL once it exists.

[ADR 0001]: ../../decisions/0001-zero-build-vanilla.md
[ADR 0050]: ../../decisions/0050-a-facet-link-filters-the-list-rather-than-searching.md
[ADR 0072]: ../../decisions/0072-a-guard-is-decorative-when-its-verdict-does-not-depend-on-the-thing-it-guards.md
[ADR 0134]: ../../decisions/0134-anonymous-visit-analytics-are-allowed-and-disclosed.md
