- [ ] 🎯 **Nutrition for every dish, recipe and serving — a future major
      feature** `[XL][design][data]` — owner-raised 2026-09-29 (session
      faves-ec). Direction captured; not designed, not scheduled.

  **The brief, in his words:** *"A future major feature will be Faves providing
  the nutritional information of a dish, recipe, serving etc… This is not just
  things like allergen information but micro-nutrients, calories, cholesterol
  content and anything else available. The idea extend Faves from choosing what
  you eat (ordering out or cooking at home). Ideally this information would be
  pushed to software like Apple Health but it may be stored in Faves — in the
  user's data set."*

  **What that adds to this theme.** The README above treats health as a separate
  app that reads Faves. This brief widens it in three ways:

  1. **Breadth.** Not just allergens: energy (kJ and calories), macronutrients,
     cholesterol, micronutrients, and *anything else available*. The unit is
     whatever someone eats: a dish, a recipe, a serving.
  2. **Both halves of the product.** Eating out (venue menus) and cooking at
     home (the Cook at Home collection and, later, packaged products).
  3. **Where it lands.** Preferred: pushed to a health app such as Apple Health.
     Acceptable: kept in Faves, in the **user's own data set**. That is the
     device-local, per-profile, optionally synced store that already holds
     favourites, ratings and orders. It is not the repo, so the repo's
     no-personal-data rule is not what decides this.

  **Widened the same day (his words):** *"I want to capture nutritional
  information for dishes, recipes, ingredients as well. Not just the common
  things like calories and sugar or cholesterol but things like vitamin content
  and other micro-nutrients."* So:
  - **Ingredients get figures too**, not only whole dishes. That is how a
    recipe's figure would be built, and how a venue dish's would be too where
    its ingredients are known
    ([`110/070`](../110-theme-5-richer-dish-data/070-a-venue-dish-records-its-ingredients.md)).
  - **Vitamins and minerals are in scope from the start**, not a later
    extension. The schema must hold an open-ended set of nutrients, each with a
    unit and a source, rather than a fixed list of label fields. The label
    panels in `data/products/` are almost all the standard NZ label set
    (counted 2026-09-29, per-100 g keys: energy 76, carbohydrate 75, sodium 73,
    and so on). Micronutrients are rare: potassium 7, calcium 5, iron 1. So
    most micronutrients would need another source, such as a food-composition
    table.

  **What already exists to build on**
  - `data/products/`: 87 packaged-product records read off labels, most with a
    nutrition panel (76 carry a per-100 g energy figure, counted 2026-09-29) (per 100 g and per serving). See
    [ADR 0090](../../decisions/0090-the-packaged-product-record-store.md), whose
    brief already said *"we may also use it for a future healthy food, eating
    and food diary, food planning feature(s) or a separate app"*.
  - Recipes have ingredients with quantities and a `serves` figure, and the
    scaler (½/1×/2×/3×, ADR 0076). ~~That is enough to compute a recipe's
    per-serving figure.~~ Not quite (2026-12-27): some lines carry no amount
    ("Garlic", "Lamb shanks"), and 15 of the 18 serving counts are our own
    estimates, so a per-serving figure would itself be an estimate.
  - The order tally is already a record of what was chosen, which is the
    natural seed of an eating log (see the README above).
  - Theme 5's line stands: *"Don't fake restaurant nutrition"*
    ([Theme 5](../110-theme-5-richer-dish-data/README.md)).

  🎯 **For the owner: where should nutrition start?** Written 2026-12-27 (work run
  `6440e5aa`) in place of four questions that cannot be answered well until there
  is something to look at.
  - **(a) Our 20 recipes, per serving, marked as estimates.** The smallest real
    slice; it needs no venue. `[L]`.
  - **(b) Chains that publish figures.** Accurate, but only a handful of venues,
    and it waits on the question on `110/070`.
  - **(c) Research first:** which food tables may be used and under what licence,
    and how to reach Apple Health. No screen. `[M]`.
  - **(d) Park it.**
  - **Recommended: (c), then (a).** Every later choice depends on whether a usable
    food table exists. Theme 5's *"Don't fake restaurant nutrition"* stands
    throughout.

  **For later, not asked now:**
  - Where an eating log lives: the separate app in the README, or the user's own
    data in Faves. He has named both.
  - What a venue dish with no published figures shows. ADR 0141's "no estimate
    wording" was about prices; a nutrition figure is a health claim, so it does
    not carry across without his word.
  - Whether this brief is the ruling ADR 0137 needs before a nutrition field ships
    in `site/data/`. It names no screen.
  - Which nutrients are the minimum, and kJ or calories.

  **🤔 Pushing to Apple Health: partly checked.** On 2026-12-27 a quick search
  (forum posts and articles, not a current Apple statement) supported the first
  assumption below: a website cannot write to it. The Shortcuts and Android
  routes are still unchecked. As
  understood, Apple Health (HealthKit) has no web API, so a web app like Faves
  cannot write to it directly. Candidate routes: a small native companion or
  wrapper app; an Apple Shortcut that logs a health sample from data Faves hands
  it; or a file export. Android's Health Connect is believed to be native-only
  too. Check all of this before any design leans on it.
