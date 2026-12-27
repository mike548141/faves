# `data/substitutes/` — generic ingredient substitutes

The research record behind roadmap **250/070 (17f)**, section 1: *a curated
substitute table, built by research first*. **Nothing renders it yet.** It sits
in `data/`, so it is never served and never precached (ADR 0047); the app does
not read it, and no file under `site/` refers to it. A build that renders
substitutes would read a trimmed copy, as `site/data/` does for the venues.

It is **curated, never generated at runtime**: a wrong substitute ruins a
dinner, so the owner's suggestion features (allergy-driven, habit-driven) read
from this table and invent nothing.

## What is in `generic.json`

One file, three parts: `units` (what each unit means), `sources` (one record
per page fetched) and `entries` (one per ingredient-to-substitute pair, 47 on
2026-12-05, from 24 sources).

Sources are held once in `sources` and cited by key (`ref`) from each entry,
rather than copied into every entry: a page cited by 30 entries is one record,
and a wrong date is corrected once. Each entry still carries, for each source,
a short paraphrase of **what that page says for this pair** (`says`). That is
the claim a reader can check against the page.

### Entry fields

| Field | Meaning |
|---|---|
| `id` | stable slug, `<ingredient>-to-<substitute>` |
| `ingredient`, `substitute` | what is replaced, what replaces it |
| `ratio` | `for` (basis quantity), `use` (components), `text`, `status` |
| `alternativeRatios` | other ratios sources gave, each with its sources |
| `role` | what the original does; the closed list is `ROLES` in `tools/check_substitutes.py` |
| `worksFor` / `failsFor` | where the swap is known to work or to fail |
| `changes` | what changes in the result; "inferred" or "not assessed" where sources are silent |
| `allergenEffect` | `adds`, `addsByVariant`, `removes`, `checkLabel` (below) |
| `dietEffect` | `v`, `vg`, `gf`, `df`, each `holds`, `breaks` or `check-label` |
| `safety` | food-safety and allergy edges, in plain words |
| `sources` | `[{ref, says}]`, at least one |
| `confidence` | `high`, `medium` or `low` (below), with the reason in `notes` |

**Ratios.** `ratio.use` is machine-readable: `qty` and `unit` per component,
`topUp: true` where a source says "enough milk to make 1 cup". Quantities are
proportional parts of a measure, so a US source's "1 cup" is read as the NZ
250 mL cup (tablespoon 15 mL, teaspoon 5 mL); the small difference between a US
and an NZ cup is below the sources' own precision. `status` is `stated` (the
sources agree), `sources-disagree` (the primary is the majority or the NZ-style
source, and every other figure is kept in `alternativeRatios`) or `none` (no
source gives a ratio, so **none is offered**; a build must not invent one).
`approx: true` marks a fraction recorded as a decimal.

**Allergen tags** are the repo's closed vocabulary (`docs/ARCHITECTURE.md`,
*Tag vocabulary*): `contains-nuts`, `contains-peanuts`, `contains-egg`,
`contains-dairy`, `contains-gluten`, `contains-soy`, `contains-sesame`,
`contains-fish`, `contains-shellfish`, so a future build can compose them
through `addons.js`'s union. `adds` is what the substitute **certainly** brings that the original did not
(milk for buttermilk adds nothing, because both are dairy);
`addsByVariant` is what a named variant brings (almond milk is a tree nut, soy
milk is soy); `removes` is what the original carried that the substitute does
not; `checkLabel` is what depends on the product on the shelf. 🛑 **A removal
that depends on the label is never in `removes`**: margarine may carry milk and
NZ cornflour may be wheaten, so both list their allergen under `checkLabel`
and remove nothing. (Tightened 2026-12-05 by the run's orchestrator on five
entries: cornflour for flour, the two plant milks' oat variant, margarine and
browned oats, which add gluten rather than leave it to the label.)

**Diet effects describe the substitute as written**, never a promise about the
dish. `holds` means the substitute is inherently suitable for that claim,
`breaks` that it is inherently not, `check-label` that it depends on the
product. A dish claim still holds only when every part holds and is positively
tagged (22e: an untagged part leaves a label unknown, never true). No
substitute is called allergen-free unless that is inherent to it: buttermilk
made from milk and lemon juice still contains milk.

⚠️ **The allergen and diet fields are a classification of the plain
ingredient, not claims read from the cited pages**, except where an entry's
`says` text states them. The ratios, the textures and the cautions are what the
pages say.

**Second reading, 2026-12-27** (work run `6440e5aa`, which wrote none of the
entries; all 47 read). It only ever tightened. Every change moves a claim from
"safe" to "check the pack":

| Entries | Was | Now, and why |
|---|---|---|
| `plain-flour-to-gluten-free-blend` | removed gluten; vegan and dairy free held | removes nothing: its own note said some blends contain wheat starch. Blends also vary in milk, egg, soy and nuts |
| `dry-breadcrumbs-to-bread` | vegan and dairy free held | depends on the loaf, as its own safety note already said |
| `egg-to-baking-powder-*` (2) | gluten free held | baking powder filled with wheat starch is not gluten free ([Coeliac NZ](https://issuu.com/coeliacnz/docs/5946_cl_autumn_40pp_hres-r/s/10548700)); malt vinegar is barley |
| the four yoghurt swaps | vegetarian held | some yoghurt is set with gelatine (a [NZ yoghurt](https://www.anchorfoodprofessionals.com/nz/en/our-products/culinary/fresh-n-fruity-natural-1kg.html) range was found listing it, and calling itself not vegetarian) |
| margarine, and the two vegetable-oil swaps | no soy note | margarine and "vegetable oil" may be soybean oil |

The two outside facts come from search summaries of the linked pages, not from
the pages read in full; both point the cautious way, so nothing rests on them
being exact.

**Confidence.** `high`: several independent sources agree, or a test kitchen
tested it. `medium`: one or two sources, or a stated disagreement. `low`: one
source, no ratio, or a source that is a single cook's or a retailer's page.

## Provenance rule

Every entry cites at least one page that was **actually fetched** on the
`accessed` date (2026-12-05, UTC). Facts are paraphrased, never copied text.
Where sources disagree the entry records both and says so in `notes`. Where
no fetched source gave a ratio, the entry has `status: none`, not a guess.
Pages that could not be fetched (for example Health NZ's coeliac page, 403)
are not cited, even where a search result summarised them.

Source quality is stated per source in `kind`: `extension` (a US university's
cooperative extension), `test-kitchen`, `health-authority`, `manufacturer`,
`cook-publisher`, `food-allergy-site`, `recipe-site`, `retailer-blog`. The
extension sheets are US pages and use US cups, US cream grades and US flour
names; the entries say where that matters for NZ shelves.

## What checks it, and what cannot

`python3 tools/check_substitutes.py` (in CI, with `--selftest`) refuses a
broken shape, an unsourced claim, and an entry whose allergen half contradicts
its diet half: that last one is what the second reading found shipped. **It
cannot tell whether a classification is true.** It passes "arrowroot is gluten
free" because the fields agree, so a new or changed entry still needs a second
reader who did not write it.

## Which of these ingredients the published recipes use

Counted over the ingredient lines of `site/data/restaurants/cook-at-home.json`
on 2026-12-05: **20 recipes, 167 ingredient lines**. The lines are nested
objects, so a plain `grep -o` over the file cannot isolate them; the count is a
case-insensitive regex over the strings of each `ingredients` list (a line can
match more than one row).

| Ingredient | Lines | Recipes | Entries here |
|---|---|---|---|
| eggs | 12 | 12 | `egg-to-*` (10) |
| butter | 18 | 14 | `butter-to-margarine`, `butter-to-oil` |
| sugar, all kinds | 17 | 14 | |
| of which caster sugar | 4 | 4 | `caster-to-granulated` |
| of which brown sugar | 7 | 7 | `brown-sugar-to-*` (2) |
| flour (any) | 12 | 12 | `plain-flour-to-gluten-free-blend` |
| self-raising flour | 1 | 1 | `self-raising-flour-to-plain-and-baking-powder` |
| baking powder | 6 | 6 | `baking-powder-to-*` (2) |
| baking soda | 5 | 5 | none (see below) |
| milk | 4 | 4 | `milk-*` (3) |
| cream | 5 | 5 | `cream-*` (2), `light-cream-*` |
| natural yoghurt | 2 | 2 | none (it is the substitute, not the original) |
| honey | 1 | 1 | `honey-to-sugar-and-liquid` |
| golden syrup | 1 | 1 | `golden-syrup-to-honey-or-maple` |
| maple syrup | 2 | 2 | none |
| dry white wine | 2 | 2 | `white-wine-to-juice` |
| stock | 2 | 2 | `stock-to-bouillon` |
| garlic | 6 | 6 | `garlic-clove-to-powder` |
| lemon juice | 2 | 2 | `lemon-juice-to-vinegar` |
| lime juice | 2 | 2 | none |
| vinegar | 1 | 1 | none |
| herbs and coriander | 3 | 3 | `fresh-herbs-to-dried` (coriander is not covered) |
| vanilla | 6 | 6 | `vanilla-extract-to-bean` |
| cocoa | 2 | 2 | none |
| chocolate | 4 | 3 | none (the sources cover unsweetened chocolate) |
| peanuts, peanut oil | 2 | 1 | `chopped-nuts-to-browned-oats` |
| oil | 3 | 3 | none |
| yeast | 2 | 2 | none |

**Not in any published recipe today:** cornflour, buttermilk, sour cream,
icing sugar, breadcrumbs, almonds or ground almonds, other tree nuts, soy
sauce. The owner's own examples (cornflour, buttermilk, almonds) are therefore
research for the generic table, and nothing in the 20 recipes would show a
substitute for them. The 17f build would have to start from what the recipes
do use: eggs, butter, caster and brown sugar, milk, cream, baking powder.

## Things a build must not paper over

- **NZ cornflour is not always corn.** Edmonds' Fielder's is maize and marketed
  gluten free; but "wheaten cornflour" is wheat starch and contains gluten, and
  the Victorian Better Health page warns *"some cornflours are not made from
  corn, so always check the label"*. A `cornflour` line is not `gf` until it
  says maize or gluten free.
- **Honey**: NZ health authorities say no honey for babies under 12 months.
  Entries that offer honey carry this in `safety`.
- **Nut-free swaps are not allergy-proof.** Sunflower seed meal and butter are
  not nuts, but seeds are not in the repo's vocabulary and shared equipment can
  put nuts or peanuts on them; the entries say to read the pack. The nut-butter
  egg swap is in the table only so a build can refuse it for nut profiles.
- **Baking-only swaps** (egg replacers, cream from milk and butter) are for
  cooked results. The sources tested baking, not uncooked dishes.
- **Where the ratio is `none`** (golden syrup, gluten-free flour, almond meal,
  peanut butter, caster sugar) no source stated one, and the entry says so.

## Owner's call before a build

Facts this pass could not settle, none decided here: whether coconut is tagged
as a tree nut (no fetched source says; the repo vocabulary has no coconut tag);
whether sunflower seed becomes a tag so a seed-allergic profile is protected;
and whether a range (rather than a single primary) is shown where sources
disagree on a ratio (9 entries do, notably honey for sugar and self-raising
flour's baking powder).

## Adding an entry

Fetch the page first; cite only what the page says; paraphrase it. Give the
role, where it fails, the allergen and diet effect, and a `safety` line, even
if it is "None." Run `python3 tools/check_substitutes.py` before committing. A
source that cannot be fetched is not cited.
