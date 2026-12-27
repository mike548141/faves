- [ ] **McDonald's — finish the flesh-out** `[M][content]` (parts (a) ✅ done
  2026-08-09 and **(b) ✅ done 2026-08-16** — all 41 dishes now carry McDonald's
  own NZ product photography, ADR 0053, provenance in `data/images/`; **c/d stay
  open**: the record still has no allergen or dietary tags and no prices) —
  added 2026-07-23 as
  a 5-branch listing (6 since 2026-10-17, `080/130`) with
  the enduring menu (items only; **prices "varies"** —
  not published per-store, so null, no fabrication). Remaining, all content (no
  code): (a) ✅ **dev-time geocode the branches** — **done 2026-08-09**
  (wt: faves-coord-audit), so it now shows in Near-me **and the contact card
  shows the 2 *nearest* branches** rather than the first two in data order.
  4 of 5 filled at house-number level; **Courtenay Place stays null** — "200
  Courtenay Place" resolves only to the road centreline and no POI exists, and
  a guessed pin is worse than none. Detail →
  [`reviews/2026-08-09-0207-coordinate-audit.md`](../../reviews/2026-08-09-0207-coordinate-audit.md).
  (b) **self-hosted product photos** — **owner accepted the copyright/IP
  risk on the public site, 2026-07-23** (informed decision on record); needs the
  actual image files (the official site is a JS app — assets weren't scrapeable
  this session); (c) **allergen/dietary tags** from a reliable source
  (deliberately omitted for now — "not stated" ≠ free-of, safety floor); (d)
  revisit prices if a per-store source appears.

  - 🔀 Tidied 2026-11-16 (C0711, verified high; Mike approved 2026-11-16):
    part (b)'s "needs the actual image files" above is already closed and is
    not an ask of Mike: lines 1-3 of this item record (b) done 2026-08-16,
    "all 41 dishes now carry McDonald's own NZ product photography, ADR
    0053". What stays open, (c) tags and (d) prices, is content work, not
    his. Nothing above was changed; the original text is as it was. To
    revert: delete this line (its commit is listed in
    docs/sessions/2026-11-16-0545-asks-tidy-applied.md).

  📌 **`[~]` → `[ ]` 2026-09-27 (session `40d6dea4`):** no claim stamp, no
  branch, no live session behind it. The bracket was standing in for
  "part-done", which the house board does not define — `[~]` means
  *claimed*, and a released claim reverts (atelier `CONCURRENCY.md`
  § Claiming work). What is done is carried in the body below.

  🔎 **(c)'s source found, not readable by a session (2026-11-29, session
  `58f219a0`, read-only research worker).** McDonald's publishes an official
  *NZ Allergen Matrix*, Revision 2, "Information correct as at June 2026"
  (document QAM038), linked from its NZ nutrition page:
  `https://www.mcdonalds.com/content/dam/sites/nz/nfl/About%20us/NZ%20Allergen%20Matrix_June%202026.pdf`.
  <!-- wrapscan:allow: a URL cannot be wrapped -->
  `mcdonalds.com` answers automated fetches with **HTTP 403**, the PDF and
  the product pages alike, and no archived copy exists. So **0 of 41**
  dishes were read, and nothing was tagged or inferred from a dish's name
  (*"not stated" ≠ free-of*). Search snippets, unverified, say it marks
  **P** (present) and **M** (may be present).
  **Re-checked 2026-12-27 (work run `6440e5aa`):** still true. The PDF answers an
  automated request with HTTP 403, and no copy is in the intake folder.

  🎯 **An errand, not a decision.** McDonald's publishes a sheet of what is in
  each item but blocks Claude from opening it. Any one of:
  - **Save the PDF** from a normal browser into `intake/menus/` in the primary
    checkout.
  - **Say yes to a session opening that one page** in the Claude browser
    window, read only.
  - **Leave it**, and 41 dishes keep showing no allergen information.

  Recommended: either of the first two. A session can then read each of the 41
  rows, tag the *present* allergens only, and cite the document and
  its date. *May be present* rows go in the dish's `trace` list with
  `traceSource` naming the matrix (ADR 0136), never as a tag.

