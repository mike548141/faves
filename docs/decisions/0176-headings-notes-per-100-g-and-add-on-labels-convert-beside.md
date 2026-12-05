# 0176 — Section headings, notes, `per 100 g` and add-on labels convert beside too; a spelled-out metre converts

**Status:** accepted — extends
[0173](0173-a-dish-s-own-measures-convert-beside-the-menu-s-words.md) §5 and §7
to the four surfaces it left as written and settles the metre; supersedes
nothing else
**Date:** 2026-12-06
**Follows:**
[0126](0126-an-add-on-option-has-an-id-and-its-name-is-not-it.md) (the order is
recorded in the venue's words) ·
[0047](0047-the-app-ships-only-what-it-renders.md) · **Roadmap:** `260/080`

## Context

0173 converted a dish's name and description and listed what it left out, to be
filed if the owner wanted it. He did, on 2026-12-05, with the same two rules: the
figure goes **beside** the venue's words, never instead; a name never converts.
This extends the one rewrite, `menu-units.js`, to the rest. Nothing else in 0173
changes: the gate, the rounding, the `measure` marker, the exact per-reader list.

The corpus today, by running the converter over each field of the 65 restaurant
menus (505 section headings, 70 section notes, 18 `unit`s, 489 add-on option
labels, 188 group names):

| field | NZ reader | US reader |
| --- | --- | --- |
| section heading | 0 | 1 (`hei`'s *Beer (330ml)*) |
| section note | 0 | 3 (`330ml (11 fl oz) bottles & cans`; `125ml (4 fl oz) glass`) |
| dish `unit` | 0 | 2 (Charley Noble's two `per 100 g` steaks) |
| add-on option label | 0 | 12 (`500ml`, `1L`, `425ml`, `560ml`, `570ml`) |
| add-on group name | 0 | 0 |
| a metre, in a description | 0 | 1 (Pizza Hut's *a metre box*) |

No NZ reader sees a change from any of this today: every measure on these
surfaces is metric already. The work is for the US reader, and for the next venue
that writes `16 inch` on a size option.

## Decision

**1 · Four surfaces join the dish.** Through `menu-units.js`, no second parser:

| surface | drawn as | why |
| --- | --- | --- |
| section **heading** and its jump chip | converted, beside (`Beer (330ml [11 fl oz])`) | the chip reads the same as the heading it lands on, as a picks chip does (0173 §7); a figure inside the brackets the heading already opened takes a square one |
| section **note** and a section's `available.note` | converted, beside | prose the venue prints under the heading |
| a dish's **unit**, `per 100 g` | converted, beside (`per 100 g (3½ oz)`) | 100 g is 3.53 oz; the ounce is the one an ingredient line prints |
| an add-on option's **label** in the picker (the variant radios and the sauce checkboxes) | converted, beside (`1L (34 fl oz)`) | the reader chooses a size by reading it |

A dish marked `measure: "fluid"` reads a bare `oz` in its own option labels as a
fluid ounce, as it does in its description; the corpus has no case. `measure:
"name"` is about the dish's name and never reaches any of these.

**2 · What the order records does not change.** An option's label is *drawn*
converted; its radio `value`, the selection, the order line, the cart, saved
orders and the share text keep the venue's word (`1L`). 0173 §7's table already
said so for a dish; this is the same line for an option. `addons-ui.js` joins
`menu.js` as the second module allowed to import the converter, deliberately,
and `tests/menu-units.test.js` pins which three expressions in it may draw a
converted label and that none of what is recorded does. The cart's unit price
(`$26 per 100 g`) is the closed vocabulary's own words, not the menu's drawn text.

**3 · Not converted, and why.**

- **A group's name** (`Size`, `Sauce`): no corpus group carries a measure, and the
  ask was the option. A group that did would be drawn as written until someone
  asks.
- **A photograph's `alt`.** It is the image's accessible name, and a Quarter
  Pounder's alt would read `110 g`; 0173 §7 keeps accessible names raw.
- **A venue's `closure` banner and hours.** No measure to convert.

**4 · The metre: a spelled-out `metre` or `metres` converts for a US reader; a bare
`m` never does.** Pizza Hut's *a metre box* is a box a metre long: the reader's
figure is the whole point (`a metre (39 inches) box`, 1 m = 39.37 in on the ruler
grid), and no menu uses *metre* for anything else. A bare `m` stays: `5m` is as
often minutes, and a unit that can be a different dimension is exactly the guess
0173 refused for `pint`. A NZ reader's own metre gets nothing. `kilometre` and
`millimetre` are separate words and unaffected.

## Rejected

- **Converting a group's name too.** One more call site for no corpus line.
- **A figure in the order line "so the venue can see what you saw".** The order
  is placed in the venue's words; the figure is for the reader.
- **Leaving the jump chip raw.** A chip that differs from the heading it jumps to
  is the wrong label by construction; it costs about a dozen characters on one
  venue.
- **Converting `m`.** See §4.

## Consequences

- ⚠️ **A US reader of `hei` sees `Beer (330ml [11 fl oz])` in a jump chip,** a
  longer chip than before (0057's budget); one venue today.
- ⚠️ **A new option label that writes `8oz` reads grams** to a NZ reader unless
  its dish is marked `"fluid"`, as 0173 says of a description; the per-reader
  fixture shows it first.
- The exact list (`tests/fixtures/menu-units-changes.json`) gains 20 lines, all
  US-reader lines: 1 description (the metre), 2 units, 1 heading, 3 notes, 12
  option labels, plus one comma.
- Gates: `tests/menu-units.test.js` (the beside-proof over the new fields, the
  surface allow-list, the order-line proofs, the metre), `tools/measure_check.mjs`
  (a heading, chip and note, `per 100 g`, a real picker and the order line a
  choice makes, for both readers).
