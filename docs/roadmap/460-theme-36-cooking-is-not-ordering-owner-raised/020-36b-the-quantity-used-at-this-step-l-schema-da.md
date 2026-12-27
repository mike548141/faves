- [x] **36b — the quantity used at this step** `[L][schema][data]`

✅ **Closed 2026-12-28 NZ (2026-12-27 UTC, work run `6440e5aa`).** Liège Waffles
step 2 reads "the remaining 1¾ cups of flour and the salt". That is the recipe's own
2¾ less the 1 in step 1, and a test holds the two together at every scale. The owner
is told, because it is a sentence in his recipe. No schema. review: not warranted.

**Re-checked 2026-12-27 (work run `6440e5aa`): the question is answered by
measurement, and nothing is left to ask the owner.** The question left was whether
a hand pass over the recipes is worth it for lines split across two steps.
- All 20 published recipes were read (100 steps, 165 ingredient lines). **Exactly
  one splits a measured ingredient across steps:** Liège Waffles, 2¾ cups flour,
  "1 cup of flour" in step 1 and "the remaining flour" in step 2.
- Near misses that need nothing: the hotcakes (extra butter for frying, no amount
  given), the tiramisu (biscuits in two layers), and the orange and plum cakes,
  which split inside one step ("half", "a third").
- **The fix is one sentence, not a schema.** If step 2 says "the remaining 1¾ cups
  of flour", the shipped code (ADR 0179) scales it: 3½ cups at 2×, ⅞ cup at ½×.
  Tried in the module on 2026-12-27, not in a browser. The amounts fixture has to
  change with it.
- A schema (`steps[].uses`) would be `[L]` for that one sentence. Reopen the idea
  only if a recipe arrives that words cannot handle.

Everything below is the history. Its counts ("23 recipes", "184 lines") and its
"shipped" paragraph are from before 17c.

The owner's example: *"lets say a recipe called for 2 cups of sugar in total,
but only 1 cup is used at this step… show just the 1 cup."*

~~Shipped today: the step shows the lines it names, at the recipe's **stated**
quantity.~~ Superseded 2026-12-27 by 17c (ADR 0179): a step carries the amount of
an ingredient the recipe uses once, at the reader's scale, and says nothing where
a line is split. ~~Every case in the current corpus uses an ingredient all at
once.~~ One does not (above).

**Not shipped, because it does not exist.** `ingredients` is a flat list of
free-text lines; `steps` is a flat list of sentences; nothing links the two and
no line records a split. Getting there means `steps` becomes objects carrying
`uses: [{ ingredient, amount }]`, an ADR for the schema, and a hand pass over
**all 23 recipes with a method** — the work is the data entry, not the code.
~~Note the corpus is already doing this by hand and badly: Chocolate
Self-Saucing Pudding has `"1 tbsp cocoa"` and `"Sauce: ¼ cup cocoa"` as two
lines, and Upside-Down Plum Cake prefixes every line `Topping:` or `Batter:`.
The `"Sauce:"` convention *is* a per-step grouping, invented by whoever typed it
in. That is the strongest argument that the model wants the structure.~~

## ⚠️ BOTH EXAMPLES WERE FIXED ON 2026-08-17 — re-measured 2026-09-09

The paragraph above is kept because its **argument** survives; its **evidence**
does not. Both cited lines were repaired by commit
[`cad8466`](https://github.com/mike548141/faves/commit/cad8466) —
*"data: the four recipes that faked grouping now carry it as a field (37l)"* —
which landed the very next day and which nobody folded back into this item.

**What those two records hold today**, read from
`site/data/restaurants/cook-at-home.json` at this commit:

```json
{"component": "Sauce", "items": ["½ cup (125 ml) brown sugar",
  "¼ cup (60 ml) cocoa", "1 tbsp (15 ml) cornflour", "2 cups (500 ml) boiling water"]}
{"component": "Topping", "items": ["2 tablespoons butter, melted", …]}
{"component": "Batter", "items": ["1⅔ cups plain flour, sifted", …]}
```

So the `"Sauce:"` string prefix is gone and the grouping is a **field**.
🔎 **Swept the whole corpus, not just the two named records: `0` ingredient
lines out of `184` carry an `Xxx:` prefix.** The convention this item calls
*"doing it by hand and badly"* no longer exists anywhere in the data.

🔑 **The structural claim STANDS, and this is the important half.** Nothing here
weakens the item. `ingredients` and `steps` are still two flat lists with
**nothing linking them**, and no line records a split — which is exactly what
36b is about. Components group ingredients by *part of the dish*; they do not
say *which step consumes how much*, which is the owner's actual example (2 cups
of sugar in total, 1 cup at this step).
⚠️ **What changed is the argument's strength, so it should be made honestly.**
The old evidence was *"whoever typed the data invented a grouping, so the model
wants the structure"*. Since 2026-08-17 that inventiveness has an official home,
which means the corpus is **no longer straining against the schema in the way
this item claimed**. The case for 36b now rests on the owner's own example and
on the absent ingredient↔step link — not on hand-typed prefixes. A session
re-reading the struck paragraph, finding both examples false, and concluding the
item is obsolete would be wrong; a session quoting them as current evidence
would also be wrong. Hence both, said here.

🛑 **The bracket stays `- [ ]`** — nothing in 36b is built, and the `[L]` data
pass over all 23 recipes with a method is untouched.
~~**The 🎯 on the title line is left standing deliberately.**~~ Retired 2026-12-27
(see the top). As it stood on 2026-09-09: this item has never been ruled on. It
proposes a schema change (`steps[].uses`) plus a hand pass over the whole recipe
corpus, and that is a genuine owner call that nobody has put to him.
This pass verified the item's facts; it did not answer its question.

📎 **2026-12-27 (work run `6440e5aa`).** 17c shipped without this schema (ADR 0179):
a step now carries the amount of an ingredient the recipe uses once. What is left
for 36b is exactly the owner's example, one line split across two steps, where the
page deliberately says nothing today. ~~The question to him is therefore smaller than
it was: is a hand pass over the recipes worth it for the split lines alone?~~
Measured since: one line in one recipe, so no (see the top).
