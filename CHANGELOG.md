# Changelog

Notable changes to Faves, newest first. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). This is a
curated site, not a released package — versions here are milestones,
not tags. Per-restaurant "verified on" dates in the menu data track
content freshness separately from this file.

## [Unreleased]

### Changed
- **Allergen warnings are far more complete.** Every dish at every place was read for
  what its menu implies, and 659 warnings were added at 48 places: peanuts in a nasi
  lemak, gluten in everything that comes with tabouli, fish in miso soup, butter in
  hollandaise. A dish with no warning still means nobody has said, never that it is
  free of it.
- **Old opening hours say so.** Once a place's hours have gone six months without
  being checked, or its phone and address two years, the mark beside its name turns
  amber and says which.
- **Wellington Kebab Grill's sauces can be chosen on 28 more plates**: the shawarma
  box, both pitas and meat on chips, as its boards say.
- Abrakebabra is found under Delivery. Liège Waffles says how much flour is left for
  the second step.
- **Baylands Brewery has its own menu again, and its opening hours.** What we held
  was its Wellington on a Plate festival menu from August. It is now the brewery's
  own, dated 16 November: pizzas, new small plates and current prices.

### Added
- **A recipe step now says how much.** "Cream the butter, orange rind and sugar"
  reads "Cream the **125g** butter, **1 tablespoon** orange rind and **1 cup** sugar",
  on the recipe page and in cook mode, so you need not scroll back up with floury
  hands. The figures follow the scale you picked and your units. Where a step uses
  only part of something, or the words could mean two ingredients, it says nothing
  extra and the ingredient list is still the place to look. A step that states its
  own amount now scales too: "1 cup of flour" becomes "2 cups" when you double it.
- **A recipe now tells you which people counts scale cleanly.** Pick 14 people for
  a recipe written for 12 and seven of its lines stay as written, because nobody
  measures 7/6 of a tablespoon. The page already said so; it now adds where the
  clean counts are: "At 12 or 16 people, no line is left as written." Your choice
  stays as you set it.
- **Your shopping list now follows you to your other devices.** Add a recipe's
  ingredients on your laptop and they are on your phone in the shop after the next
  sync, in the recipe's order; tick something off or take it off on one and the
  other follows. The list is now each person's own, like your favourites: if
  several people use Faves on one device, the list you had becomes the list of
  whoever was chosen in Settings when you update, and a list made by one person no
  longer shows for another. It travels only between devices that share your sync
  code, end-to-end encrypted like the rest. A device that has not been updated
  yet will say "Update Faves to keep syncing" until it is; nothing on it is lost.
- **Your saved orders now follow you to your other devices.** Save "my Subway" on
  your phone and it is on your laptop after the next sync, and an edit or a delete
  on one reaches the other. They are per person, like your favourites, and travel
  only between devices that share your sync code (end-to-end encrypted, as the rest
  is). Delete everything on one device deletes them on the others too. A device
  that has not been updated yet will say "Update Faves to keep syncing" until it is;
  nothing on it is lost.

### Changed
- **Doubling a recipe now tells you what tin to use.** Choose 2× on a recipe that
  names a tin and the step keeps the recipe's own words and adds a suggestion beside
  them: "Prepare a 20cm cake tin or loaf tin (at 2×: a 28cm tin, or two 20cm
  tins)". The size comes from the area (a doubled batter in a tin of the same depth
  needs twice the base, so the width grows by about 1.4, not 2), rounded to a tin
  people own; where none is close it says to use two of the recipe's own. A count
  scales by count ("8 ovenproof ramekins (at 2×: 16 ramekins)"). In US units it
  speaks inches. Cooking times are never changed, and where no honest suggestion
  exists the step reads as written. On the recipe page and in cook mode.
- **Odd shapes in a US reader's recipe steps are fixed.** "A 20cm cake" now reads
  "an 8-inch cake" (it used to say "an 8 inches cake"), "cut 2.5cm pieces" reads
  "cut 1-inch pieces", while "about 7cm across" still reads "2¾ inches across". A
  step that already gives the US figure with the metric one in brackets ("10 inch
  (25cm)") is left alone instead of reading "10 inch (10 inches)". And the
  notification cook mode raises when a long timer finishes now shows the step in
  your units too, as the screen does.
- **A dish's own measures now show in your units, beside the menu's words.** A
  New Zealand reader sees a Turkish pizza as "12 inch (30 cm)" and a café's
  "8oz" cup as "8oz (240 ml)"; a US reader sees "Coke 330ml (11 fl oz)" and "150g
  (5¼ oz) brisket patty". The venue's own words are never replaced, because that
  is what you order in, and a measure already in your units gets nothing beside
  it. Where the measure IS the name, as with McDonald's Quarter Pounder, the
  name is left exactly as it is. Only the menu screen shows the figure: your
  order, favourites and search still use the venue's words.
- **Section headings, notes, unit prices and add-on sizes now show your units too.**
  The same beside-the-menu's-words rule as a dish: a US reader sees a drinks section
  headed "Beer (330ml [11 fl oz])", a steak "per 100 g (3½ oz)", a bottle-size choice
  "1L (34 fl oz)", and "a metre (39 inches) box". What you order is still recorded in
  the venue's words ("1L"). A bare "m" is never read as a metre, since it is as often
  minutes. New Zealand readers see no change: these are all metric already.
- **A recipe's method now speaks your units, not just its ingredient list.** If
  your cooking units are US customary, a step that says "Prepare a 20cm cake tin"
  now reads "Prepare an 8-inch cake tin", "roll out to about 4–5mm" reads "3/16
  inch", and a baking dish "(about 20 x 20cm)" reads "8 x 8 inches", on the recipe
  page and in cook mode alike. A tin goes to the whole-inch tin a US cook owns;
  nothing turns a cup into grams or the other way round, and a measure with no
  honest US figure is left as written. Everyone else sees the steps unchanged.
- **A recipe's photo now opens the recipe.** On the Cook at Home list, tapping
  a recipe's thumbnail goes to its page, the same as tapping its name — it used
  to open a bigger copy of the photo. The bigger photo moved to the recipe page:
  tap the photo at the top to see the whole picture (the page crops it to fit
  its frame). A restaurant dish's photo still opens the bigger photo, because a
  dish has no page of its own to go to.

### Fixed
- **The order sheet no longer calls a dish finished when its only sauce has left
  the menu.** If a venue stopped offering the sauce you had chosen, the sheet
  still read the dish out as complete. It now flags it as needing a choice, and
  choosing again replaces the old one. The finish box also counts what you have
  ticked so far ("choose 1 more" after one of two), and a shared link naming
  something that is not a venue no longer makes the sheet go looking for it.
- **Hei's vegan bao no longer warns about egg.** The menu says it is made with
  vegan mayo, and the allergen warning had read "mayo" as an egg emulsion. The
  egg warning is gone from both the dinner and the lunch Vegan bao.

### Added
- **An activity history in Settings.** Settings now has an "Activity history"
  row, just after "Your data": what you have changed on this device, newest
  first, day by day. Each line says what happened and when, and links to the
  dish or place if it is still on the menu. Removing a favourite shows as a
  removal; nothing you do erases a line. Menu and app updates are kept
  out of sight until you ask for them. It started on 18 October 2026, and an
  empty list says so; it keeps the last 500 changes.
- **Recipe quantities in US measures, for readers in the US.** A recipe's
  ingredients now read in cups, tablespoons, teaspoons, ounces and pounds when
  your device is in the US (or you chose *US customary* in Settings), and
  stay as the recipe wrote them everywhere else. A New Zealand cup is 250 ml
  and a US one is 236.6 ml, so "2¼ cups flour" reads "2⅜ cups"; the page, cook
  mode, the shopping list and the recipe list all agree, and a line that has no
  tidy US measure is shown as written and marked. Ticks, scales and the people
  count carry straight over.
- **Food truck and Cook at home in the Dining filter.** Dining now answers
  how you get the food — Takeaway, Dine-in, Delivery, Food truck or Cook at
  home — and Style answers what the experience is like: Quick eats, Counter
  order, Sit-down, Banquet, Fine dining. Every truck's card says Food truck, and
  searching "truck" or "food trucks" finds them.
- **Eight food trucks from Wellington's waterfront.** Yalla Fried Chicken,
  Nony's Coffee & Gelato, Rock Yard Food Truck, Taj on Wheels, Ah Ma's Kitchen,
  Garuda Truck, Baxters Catering and Ngon Spot, read off their own boards at
  Frank Kitts Park on 14 November 2026, with the halal, vegetarian, vegan,
  gluten-free and dairy-free marks each truck printed. None of them posts its
  hours, so none is shown; the pickup line names Frank Kitts Park, where all
  eight were trading that day.
  Two prices the trucks showed twice, differently, are left blank rather than
  guessed.
- **A swap now says what it takes the place of.** Hotel Bristol's "No gluten
  added bun" reads "instead of the milk bun" in the picker and on your order
  ("No gluten added bun (instead of the milk bun)"), so the kitchen no longer has
  to guess; Sprig & Fern Thorndon's bun ("instead of the sesame bun") and curly
  fries ("instead of the hot chips"), and Sprig & Fern Tawa's gluten free toast
  ("instead of the toasted sourdough") do the same, and a shared order carries
  the wording. Only the words change: choosing a swap still warns about
  everything the dish itself contains. Menus whose text does not say what is
  replaced are left alone.
- **Settings has a second, separate Delete everything beside Reset preferences.**
  Reset preferences (the old "Reset to defaults") still clears only the person
  you are browsing as, behind "I agree". Delete everything erases every person's
  favourites, ratings, notes, recipes, saved orders, activity history, order,
  shopping list, cooking ticks and food preferences (flagged allergens included),
  and the profiles themselves, behind its own typed phrase, "delete everything".
  When sync is on it reaches every device signed in with the same sync code, not
  just this one, and a heart another device made in the meantime does not bring
  anything back. The confirmation says so and shows no device count.
- **Opening hours for three more places, from their own sites.** Abrakebabra (its published week, with Wednesday left as "not published" because its site gives no Wednesday line), Golding's Free Dive (midday to 11pm daily) and Wellington Sourdough (7:30am to 2:30pm daily) now show when they are open, and the last two link to their own site. Hotel Bristol was re-read and left alone: its page contradicts itself.
- **A dish with a minimum order now starts there, and a dish priced by weight is
  no longer multiplied.** Charley Noble's oysters ("minimum order 3") and its
  arancini and croquettes ("Minimum order of 2") add at the minimum, the row says
  "Minimum 3", and the order sheet will not step below it: the − at the minimum
  becomes a ✕ that removes the dish. A dish already on the sheet under its
  minimum is flagged in words and one press of ＋ raises it, and a saved order
  recalled under it is raised and says so. Prices now say what they are for
  ("$7 each", "$12 per person", "$26 per 100 g"), and the two Wagyu steaks priced
  per 100 g are shown at their unit price and left out of the total, which says
  so, rather than totalled as a count.
- **Faves now keeps a private history of the changes you make.** Hearts added and removed, ratings set and cleared, order lines added and removed, switching person, and which preference you changed (never what you changed it to) are recorded on this device, per person, the last 500. There is no screen for it yet, nothing before this release was recorded, it never syncs, and it is in your backup file and goes when you delete a person or restore over everything.
- **Six places now have a "Book a table" link on their contact card.** Dirty Little Secret, Hei, Dragonfly, Hotel Bristol, Southern Cross and The Borough Tawa each publish a booking page on their own website, and the link goes straight to it (SevenRooms or ResDiary), in a new window. Faves never takes or tracks a booking; it only opens the venue's own page. We checked each link answered before adding it, and left out any venue whose booking page we could not confirm was working.
- **A recipe says what it makes as well as who it serves, and you can pick how many people to cook for.** Hotcakes, Liège waffles, queen cakes and the Turkish flatbread now show "Makes 12 waffles" beside "Serves", labelled apart, because the two are different numbers. Above the ingredients, "Serve – 4 +" rescales the whole recipe to that many people, and cook mode and the shopping list follow it. Where the recipe's own serving count is our estimate it says "Written for about 4 people". The ½×/1×/2×/3× buttons stay.
- **A dish can now ask you to pick a set number, and charge for extras beyond a
  few included.** Charley Noble's Cheese Selection (Two) now says "Required -
  choose 2", and Add waits until you have picked two cheeses (one is not enough,
  three is not allowed). The order sheet flags and finishes a saved or older line
  that is short of its number. Menus that charge for picks beyond an allowance
  ("1 included, then $4 each") can now say so, and the picker and the line show
  the extra. Every other dish and choice works exactly as before.
- **Sizes and fillings that were separate rows are now one dish with a choice.**
  Pizza Pomodoro's 26 pizzas (Small and Large), Wellington Kebab's mixed kebabs
  and gyrus, Groundup's takeaway cups, Pandan's varuval, KK Malaysian's nasi
  lemak, Regal's ginger and spring onion, The Catch's donburi teriyaki and
  Takeaway @ Churton's Bacon & Avo each
  show once, priced at the cheapest option, with the rest one tap away. A heart
  or rating on an old row moves to the merged dish.
- **McDonald's Johnsonville and Subway's Johnsonville, Tawa and Karori now show their opening hours.** They come from each shop's Google Maps listing, read on 16 October 2026, and the ⓘ beside the venue name says so: "Opening hours at Tawa read from its Google Maps listing on 16 Oct 2026." It speaks for the hours only, never the phone or address. A shop that is open all day every day reads "Open 24 hours". The other McDonald's and Subway branches still show no hours, because their listings could not be matched to the address we hold. <!-- datescan:allow: quoted on-screen copy -->
- **McDonald's Bunny Street and Kenepuru Drive, and Subway's Courtenay Place and Mulgrave Street, now show their opening hours too,** from the same Google Maps readings and credited the same way in the ⓘ. Bunny Street is open from 7am until midnight on a Friday and then all day Saturday (Google printed Friday as closing at noon; the shop's own window sign says otherwise, and the owner ruled midnight). McDonald's Porirua is now two branches: North City Plaza, on Titahi Bay Road, and Kenepuru Drive, which is open 24 hours and now holds the phone number that used to sit on the wrong one. Subway's Courtenay Place and Mulgrave Street addresses now follow Google's street numbers, each one off the number we held. McDonald's Courtenay Place, North City Plaza and Lambton Quay still show no hours.
- **A size choice now opens when you press Add.** On a dish with a size to pick
  (a half or full portion, a pour size, single or double) the Add button still
  orders the dish as listed, and the choices open underneath with a line saying
  which one to check. Pick a different size there and the dish you just added
  changes to it, rather than leaving the first size ordered as well. The same
  now happens for Gong Cha's size, a coffee's milk and Abrakebabra's combo.
  Keyboard focus stays on the button you pressed (the + and - buttons used to
  lose it). Dishes with only optional extras open exactly as before.
- **Hei, on Cuba Street, joins the list.** Its lunch, dinner and drinks
  menus as the restaurant publishes them on its own site (130 dishes and
  drinks, allergen-tagged, with the venue's own vegan, vegetarian and
  gluten-free marks kept as printed), plus its address, phone and opening
  hours.
- **A saved order tells you when prices have moved.** Adding a saved order now puts each dish in at today's price and says, in words, which ones have changed since you saved it: "now $16.50, was $14.50 when you saved it (up $2)". A price that went down is said too. Nothing is changed for you: the dish is on your order and you decide whether to keep it. An order saved before prices were recorded says nothing rather than guess.
- **A dish that still needs a choice is flagged on your order, and you can finish it there.** If a dish is missing a compulsory choice (a sauce, say) because it was added before the choice became compulsory, or came from a saved or shared order, it now shows on the order sheet with "Needs a choice", the total says it is short by what the choice costs, and you pick the choice in place. A saved order that needs a choice is added and flagged instead of left out.
- **A choice the menu makes compulsory is now compulsory.** Where a dish comes
  "with choice of" sauce, filling, side or heat, the picker no longer offers
  "None": Add waits, says why, and takes you to the question (33 choices at 19
  venues, e.g. Satay Kingdom's stir fry sauce). Optional extras keep their None.
- **Named choices on 39 more dishes.** Fries or mash on a schnitty, a protein
  or a sauce on a bowl, a spice level on a noodle dish: where a menu names the
  options in the dish's own words, the picker now offers them (and warns on
  any allergen an option carries) at 16 venues. Seven dishes whose choices the
  menu leaves vague stay as printed.
- **Pizza Hut now lists 15 Wellington-region branches, up from one.** Each has
  its own address, phone and opening hours, read from Pizza Hut's own site.
- **BurgerFuel grew from four branches to nine** (Hataitai, Kāpiti Coast,
  Lower Hutt, Porirua, Upper Hutt), **Gong Cha from one to three** (Lambton
  Quay, Queensgate) and **Hell Pizza gained Masterton**, its Wairarapa store.
- **A banner when sync is waiting for your answer.** If sync has paused to ask
  whether to keep what it has or add this device's extras, every screen now
  says so at the top, with a button that opens the question. It goes, in every
  open tab, as soon as you answer.
- **The Victoria Tavern lists its spirits again.** 51 unpriced lines from the
  venue's own drinks list (gin, vodka, tequila and mezcal, rum, bourbon,
  whisky, plus aperitifs and digestifs) are back, each showing `?` for the
  price the list does not print.
- **Extras become choices on 13 dishes.** Grilled chicken on the Caesar and
  tahini bowl, bacon on the omelette, fries on the sliders, a naan upgrade on
  the combo and eight more are now added on the dish, with the price, instead
  of read from the description. Each carries what it adds (bacon is pork,
  cheese is dairy). Baylands, Charley Noble, Gold Lining, Khandallah Trading
  Company, Simmer, Southern Cross, Spices Indian and The Borough.
- **Sizes become choices on 48 dishes.** Wine by the glass, large glass or
  bottle, water by the bottle, half and full entrees, fries by the scoop and
  burgers by the size are now picked on the dish (Southern Cross, Hotel
  Bristol, Spices Indian, Baylands, BurgerFuel) instead of read from the
  description. The dish, its heart and its price are unchanged.
- **Sizes the menu never names become choices on 82 more dishes.** Beers,
  wines, juice and coffee at The Victoria Tavern, The Borough, Khandallah
  Trading Company and Southern Cross list a second or third price without
  saying what it is. They are now picked on the dish and read "$24 size"
  rather than being given a name the menu never printed.
- **Saved orders — "my Subway".** In the order sheet, "Save this order" names
  what you have for a place ("My Subway") and keeps it on this phone, for you
  rather than for whoever else uses it. On that place's menu, "Your saved
  orders" lists them: one tap on "Add to my order" puts it back in your order
  at today's prices, and "Delete" removes it. If the menu has changed so that
  a dish or add-on is gone, that line is left out and named, rather than
  adding something you did not ask for. Included in the backup file; never
  synced between devices.
- **Sync history on this device.** Settings → Your data → Sync → "Show sync
  history" lists the last 20 syncs that changed something, asked something or
  didn't finish: when, which screen and which version of Faves ran it, whether
  it had a record of your last match with your other devices, and which hearts
  it added or removed here and in sync. "Copy history" copies it for a bug
  report. It stays on this device: never synced, never in a backup.
- **Search "my recipes" to see your whole cookbook.** On the home screen and on
  the Cook at Home page, "my recipe" or "my recipes" (any case) lists every
  recipe you own, marked "My recipe". "Our recipes" is kept for shared recipes
  and finds nothing until sharing exists.
- **The Cook at Home card counts your own recipes too**, so its number always
  matches the rows on the page, and follows a switch of person, an import or a
  sync.
- **Your own recipes are on the Cook at Home page.** Every recipe in your
  cookbook is listed beside the published ones, hearted or not, marked "My
  recipe". One that names an existing section ("Desserts") sits inside it, after
  the published recipes; any other gets a section of its own. Hearts, ratings
  and the page's search work on them as on any recipe, and a recipe's own page
  carries the same label. Another person's recipes never show, and nothing of
  yours is downloaded or published.
- **Search finds your own recipes.** The home search, the Cook at Home page's
  search and its suggestions find your recipes by name, description and
  ingredient, ranked with the published ones and marked "My recipe". A diet word
  finds one only if you tagged it, never because it says nothing.
- **Your own recipes sit with Cook at Home in Favourites.** A recipe you
  imported or wrote shows up in the Cook at Home group alongside the published
  ones, in the order you hearted them, marked "My recipe". There is no separate
  "My recipes" group any more. Only recipes you have hearted appear.
- **Faves asks the network far less.** A first visit downloads about 30%
  less. Opening a menu you have already loaded makes no request at all, and
  a phone checks for menu changes at most every few minutes. Sync reads
  about a tenth of what it did and skips a pull you made seconds ago.
  Hearting or rating a dish redraws just that dish, not the whole menu.
- **Groundup Cafe has a menu.** The all-day breakfast and lunch boards, the
  coffee board, the cabinet food and the drinks fridges, read from photos taken
  in the cafe on 1 October 2026. Where a name could be read but not a price,
  the dish is listed with a "?" in place of the price rather than left out.
- **A tab left behind by an update stops saving, and says so.** If Faves is
  updated in one tab while another is still open on the older version, the
  older tab now shows "Faves was updated in another tab" with a Reload
  button, and saves nothing until you reload — so it can never write
  old-style data over data the newer version has upgraded. It does not reload
  by itself, so nothing you are typing is lost from the screen.
- **Your own recipes.** Faves can now keep recipes of your own, separate
  from the published ones, and the recipe page shows them exactly as it
  shows a Cook at Home recipe — offline, with cook mode, the shopping list,
  notes and hearts. Your hearted ones sit under "My recipes" in Favourites.
  Each person on a phone keeps their own, as with hearts. They are in your
  backup, and sync carries them between your devices once
  the sync server is updated; until then they stay safely on each device.
  There is no way to write one yet — the first ones will be moved in from
  Cook at Home.
- **Faves asks your browser to keep your data.** After the first thing you
  save, Faves asks the browser not to clear its storage when space runs
  short. About now says whether the browser agreed, and that a Safari tab can
  still be cleared after a while unused unless Faves is on your Home Screen.
  It now asks once per browser rather than on every visit, so a browser that
  said no (Firefox shows a prompt) is not asked again — except once more when
  Faves is later opened from the Home Screen.
- **Faves can change how it stores your data without losing any.** Every page
  now upgrades your saved data before reading it, keeps a copy of the old data
  until the new version has run, and puts everything back if an upgrade fails
  part way. Backups and sync go through the same upgrade.
- **Halal, Kosher and Meatarian food preferences.** Choosing Halal flags
  every dish the menu shows contains pork; Kosher flags pork and shellfish.
  Neither hides or dims anything, and a dish only ever reads "Halal" or
  "Kosher" when the place says so — Faves can't check slaughter, preparation
  or alcohol. Meatarian can be selected and doesn't change any menu yet.
  Behind it, 463 dishes and 11 extras now carry a pork tag, worked out from
  the menu (sausage, pepperoni and salami count unless another meat is named;
  plant-based versions never do) (ADR 0140).
- **"May contain" allergens are shown, without turning into "Contains".** A
  source's trace statement (a chocolate label's "may be present") is recorded
  separately from the dish's allergens. Every tag tip on the dish now says
  "May contain traces of … — <source>", and a reader who flagged that
  allergen gets a dashed **May contain …** chip that is never folded away.
  The Chocolate Lava Cakes and B's Dope-As Brownie no longer claim to contain
  peanuts and nuts; the Whittaker's label only says they may (ADR 0136).
- **An ingredient can carry its own allergens and a note.** A recipe's
  chocolate now brings its own soy and "may contain" warnings, so the tag row
  is built from the dish plus its ingredients (the same rule as add-ons), and
  a tap on a tag names the ingredient behind it. An ⓘ beside an ingredient
  opens a note ("You can substitute with other chocolates, dark is
  recommended"); a note we wrote ourselves says so. B's Dope-As Brownie now
  shows soy, which Whittaker's chocolate contains (ADR 0138).
- **Personal notes on a recipe** ("used half the sugar, better") — profile-
  scoped, up to 240 characters, on the recipe page under the cook/shopping
  controls, and echoed read-only in cook mode when there is one. Included in
  the data export and continual sync alongside favourites and ratings (ADR
  0131).
- **A dish can come in sizes.** Where a menu prices a dish by size, the dish's
  options open on its usual size with the price beside it; choose another and
  the price on the dish changes to that size's price. Each size is its own line
  on your order, and a size the menu never named is shown by its price
  ("$24 size"). No menu uses this yet — the sizes are still being moved out of
  the descriptions.
- **Recipe pages look like a recipe site now.** A photo at the top (beside the
  title on a wide screen), then a panel with **Prep · Cook · Serves ·
  Difficulty**. On a wide screen the ingredients sit in a column beside the
  method. Every recipe has the panel. Where a number is our estimate rather
  than the recipe's it says **est.**, and the list says "Serves about 4".
- **Chocolate Lava Cakes in Cook at Home**, adapted from Whittaker's and
  credited on the recipe page, with Whittaker's own photo. The cakes warn about
  soy, peanuts and nuts, from the chocolate's own label. B's Dope-As Brownie
  uses the same chocolate and now carries the same nut warnings.

- **A recipe's source sits behind an ⓘ beside its name**, the way a venue's
  "last checked" note does, and links to the original online where there is
  one (Whittaker's lava cakes first).
- **A search down to one result goes there.** Picking a dish from the search
  suggestions, or pressing Enter when only one dish, recipe or place is left,
  opens it — a recipe on its own page, a restaurant dish at its row in the
  full menu — instead of just filtering the list to it.
- **A recipe's three actions sit in one row** — Start cooking, Add to shopping
  list and Add a note, side by side (wrapping on a phone), with your note and
  the note editor underneath.
- **Tags on a dish are sorted and folded.** Allergens first, your own
  allergies and diets leading each group, then alphabetical. Past three tags
  the rest fold behind a button that says what it hides ("⚠ +3 allergens,
  1 more"); anything you have declared is never folded away. The recipe page
  now uses the same tags as the menu, so an allergen you have not flagged is
  quieter there too.
- **Tap a tag to see why.** Every allergen and diet tag on a dish or recipe
  opens a note: for a recipe, the ingredient lines that caused it; for a
  restaurant dish, the words on the menu that did ("The menu says “aioli” — an
  egg emulsion"). Where nothing on the menu gives it away, it says only that it
  was recorded.
- **No more "est." on a recipe's stats panel** — neither the line under it
  nor the marker beside an estimated value (ADR 0135).
### Changed
- **A search hit on takeaway or dine-in now says "Matched: dining"**, the
  same word as the filter it belongs to (it said "Matched: service"). The
  venue field behind it was renamed `orderMode` too; phones on the old version
  keep their filter for one release.
- **Cook at Home is now a place with one branch, and that branch is
  anywhere.** It matches every address and location, so it is true for
  everyone who opens it. This is the groundwork for adding your own kitchens
  later. Nothing on screen changes: Cook at Home still sits at the top of the
  list and shows no address, map link or distance.
- **Back from one of your own recipes goes to Cook at Home**, where it is
  listed, as a published recipe goes back to its place. It used to go to the home
  screen.
- **Five family recipes moved out of the public Cook at Home list and into the
  owner's own cookbook.** Ginger Crunch, Garlic Chicken Thighs,
  Sticky Ribs, Green Chicken Curry and Chocolate Self-Saucing
  Pudding are no longer published; they live under "My recipes" on his own
  devices, with their hearts, ratings and notes. Cook at Home keeps the other
  recipes, and its "first time, try…" picks now name only Easy Pad Thai and
  Sticky Date Pudding.
- **A menu change downloads only what changed.** Your phone now keeps one
  offline copy of the menus and, when something is updated, fetches just the
  files that changed — one edited menu and one venue's new hours is four small
  downloads (about 16 KB) instead of every menu again (about 327 KB). A new
  set of exchange rates is under 1 KB. Every download is checked against the
  published fingerprint before it is used, and the switch to the new menus
  happens in one step, so flight mode never sees a half-updated set. An edit
  shows on the next screen you open after Faves notices it.
- **Faves checks for menu updates at most every three minutes while you
  move between screens**, instead of on almost every screen. Coming back to
  the app still checks straight away. The catch: a menu edit can take up to
  about three minutes longer to reach a phone that is already open on Faves
  (ADR 0148).
- **A first visit downloads about a third less.** Installing Faves for
  offline use no longer downloads the app a second time: it asks the server
  whether each file it just loaded is still current and keeps it if so
  (about 1.5 MB → 1.1 MB compressed, measured locally) (ADR 0149).
- **An app update downloads only the files that changed.** An installed phone
  used to download the whole app again each time it updated. Now it asks the
  server which files are still current and keeps them. For an update that
  changes one file, that is about 620 KB → 66 KB compressed, measured locally.
  It is safe because Cloudflare's file tags were checked across five real
  deploys: a tag changes exactly when the file does (ADR 0150).
- **The home screen loads faster: it no longer fetches every venue's full
  menu just to draw the list.** It now reads two small, precomputed files —
  a card summary and a search index — and fetches a venue's own menu only
  once you open its page (roadmap 510/020).
- **The home screen's search bar stays pinned to the top as you scroll the
  list**, the same way the menu page's search does.
- **The restaurant page's typical spend reads "~$16 per person"** — the "~"
  marks it as approximate (ADR 0143).
- **The home card price chip matches: "$$ ~$16pp"** (ADR 0144).
- **A dish's tags fold only on a row of four or more.** Three or fewer all
  show; four or more show the first two and fold the rest. Your own flagged
  allergens and chosen food preferences always show.
- **Prices no longer say "our estimate".** The menu header reads "$$ $16 per
  person" and the home card "$$ $16pp"; the order sheet's "Estimated total"
  is now "Total" (its "confirm at the till" line stays). The Cook at Home list
  marks our own numbers "Serves ~4 · ~45 min" instead of "about". About Faves
  now says Faves is independent and not associated with any restaurant listed
  (ADR 0141).
- **The footer is on every page.** "About & privacy" and a new
  **Suggestions** link (formerly "Suggest or report") now sit at the foot of
  the home screen, every menu and every recipe, and have left the ⋯ menu,
  where "Share this app" now comes before Settings. On the home screen the
  Order button no longer covers the footer's links when your order has
  something in it (ADR 0142).
- **The Halal/Kosher/Meatarian note in Settings only shows once you pick
  one.** The Halal and Kosher explanation appears when either is selected, the
  Meatarian line when Meatarian is.
- **A dish shows two tags before folding the rest, not three.** A dish with
  two allergens or food preferences shows both; with three or more, the rest
  sit behind the "+N" control. A tag matching your own settings is never
  folded away.
- **The back-to-top button and "Pick for us" sit out beside the list on a
  wider screen.** They used to sit just inside the list's right edge, so on
  a laptop the ↑ kept jumping up to avoid the cards. Where the screen has
  room, both now sit to the right of the content and stay put. Phones are
  unchanged.

### Fixed
- **A filtered list that leaves one place reads "1 of 66 places"**, not "1 of 66
  place", and Cook at Home shown alone no longer sits in the right-hand column
  with the left one empty.
- **The allergen sweep no longer reads "vegan mayo" or "eggless mayo" as egg.**
  Hei's Vegan bao is made with vegan mayo and was tagged `contains-egg` for the
  word "mayo" alone. Only the word the qualifier sits directly in front of is
  cleared: a real mayo, an aioli or an egg beside a vegan mayo still warns. The
  sweep never removes a tag, so Hei's two existing Vegan rows keep their egg
  tag for now (only the stale reason line is dropped) until someone rules on
  taking it off.
- **Ice-cream wafers and cones now warn about gluten.** McDonald's Soft Serve
  Cone, Sprig & Fern Tawa's Kids Ice Cream Sundae and 1841 Bar & Restaurant's
  Ice Cream Sundae warned about dairy and said nothing about the wheat in the
  wafer. Taro wafers (a root-vegetable chip) are not flagged.
- **Closing Settings puts you back on the ⋯ button.** It used to drop focus to
  the top of the page, so a keyboard or screen-reader user lost their place.
  Closing by the ✕, Escape or a tap outside now all return to ⋯.
- **Hell Pizza's Half Buffalo Half Beast now warns about dairy and nuts.** It
  was tagged only for gluten and pork, though both halves are mozzarella pizzas
  and The Buffalo carries pesto. Simmer's caramel and citrus slices now show
  their $5.50 price, and its loose leaf teas and daily focaccia are listed.
- **A heart on a dish that changed its id now shows on that dish.** Where a
  venue's dish took a new id and keeps the old one in `formerIds`, a heart
  or rating saved under the old id now lights the dish's row, shows its
  rating, and survives the menu's "favourites" search, and the Favourites
  view lists it under the dish's current name. Before, the dish was found
  but showed unhearted, and the search hid it.
- **Sync asks before adding this device's extras when it has lost track.** If
  a device has no record of when it last matched your other devices — or joins
  a sync code while already holding favourites — and holds favourites, ratings
  or notes that sync doesn't, it no longer adds them everywhere on its own:
  Settings asks whether to keep what sync has or add this device's extras.
  Nothing syncs from that device until you answer. Previously this could bring
  back hearts you had removed on another device.
- **A heart on a recipe you moved into your own recipes stays on the moved
  copy.** A heart, rating or note left on the recipe's old Cook at Home entry —
  by an old backup, a shared list, another device or a page left open — now
  lands on your own copy instead of showing as a second heart beside it, and
  sync no longer carries the old one between devices. It works from your own
  recipes' record of where each one came from, so nobody else's hearts move.
- **Sync no longer mistakes an out-of-date read for another device's change.**
  The sync server could hand a device a copy up to a minute old (for example
  after a phone moved from Wi-Fi to mobile data), and the device then removed
  a heart you had just added, brought back one you had removed, or undid a
  recipe move on every device. Each person's synced data now lives in one place
  that always answers with the latest copy, and two devices writing at the same
  moment can no longer both win. Nothing changes in the app, so phones on older
  versions are fixed too. Takes effect when the sync Worker is next deployed.
- **Sync can no longer put an older copy of your data back.** When sync kept
  a long-untouched copy alive, the server re-saved whatever it had just read,
  and that read could be a minute out of date, so an import or a recent edit
  could be undone on every device. Your device now tells the server which
  version it holds, and only that version is re-saved. The server half takes
  effect when the sync Worker is next deployed.
- **A page left open no longer brings back hearts you changed elsewhere.** A
  menu or recipe page kept the hearts, ratings and notes it read when it
  opened. If they changed in another tab or by a sync, its next tap wrote the
  old ones back, and sync then copied that to every device. A tap now starts
  from what is saved.
- **Editing during a sync no longer deletes your other device's changes.**
  A heart, recipe or allergen flag added on one device could vanish from
  both if you tapped something on the other while it was mid-sync. Both
  changes are now kept, and if both devices changed your allergens, Faves
  asks rather than picking one.
- **Sync says "Paused — update Faves" when another device is newer.** It used
  to say "Couldn't sync — tap to retry" and offer a Retry that could not help.
  The panel now explains that a Refresh button appears when the update is
  ready, and sync carries on by itself after it.
- **Sync no longer sits on a change after a clash or a lost connection.**
  When your other device saved at the same moment, Faves now tries again
  straight away (up to three times) instead of waiting for your next edit,
  and a change made offline is sent as soon as the device is back online.
- **An older phone no longer deletes data a newer one added.** Sync now
  carries every store it doesn't recognise through untouched, so a device on
  an older version keeps syncing without erasing what a newer version saved.
  It pauses with "Update Faves to keep syncing" only when a store it reads
  has changed shape. A backup from an older version of Faves is now upgraded
  and imported instead of being refused.
- **The ⓘ beside a restaurant or recipe name sits level with the name** —
  it was about 4px low.
- **Searching "favourites" on a menu found almost none of them.** Hearts saved
  before dishes had ids were all counted as one and matched nothing — KK
  offered "Favourites 1 dish" with four hearted, then showed none. It now
  finds every dish whose heart is lit.
- **Ticking a method step ticks the steps before it** — the method is a
  sequence, so ticking step 3 marks 1 and 2 done too, and unticking a step
  unticks the ones after it. Same on the recipe page and in cook mode.
- **The privacy note now tells the truth about visit statistics.** It said
  "no tracking, no third-party scripts", but the host (Cloudflare) has been
  adding its cookie-free visitor-statistics script to every page. The footer,
  About screen and `SECURITY.md` now say so plainly; no accounts, cookies or
  personal information, and your location still never leaves your device
  (ADR 0134).
- **A recipe's time on the list is now the whole job — prep plus cook.** Five
  bakes used to show their oven time alone (B's Brownie read "~22 min"; it
  takes about 27), and 13 recipes showed no time at all. A total that rests
  on our estimate says "about"; a recipe missing either half shows none.
- **67 pizzas, burgers and sandwiches now warn about gluten.** A shop that
  prints **Pizza** over a list of pizzas has told you what the dough is, and
  Faves was not reading it — so at five venues the warning tracked whether the
  *dish's own name* happened to say "pizza" rather than whether it was one.
  Hell Pizza's *Morning After* warned and *Mordor*, off the same dough in the
  same oven, said nothing. All 67 now carry the warning. Nothing gained a
  gluten-free claim, and nothing lost a tag. One row was deliberately left
  alone: the lamb shank under Hell's **Anti Pizza** heading, which is the shop
  saying it is *not* a pizza.
- **A hot sauce now says it is hot while you are choosing it, not after.** The
  add-on picker drew "Mild chilli" and "Hot chilli" identically, so the only way
  to find out which was which was to tick one — and ticking is how you order it.
  An extra tagged for heat now carries the same "🌶🌶 Spicy" chip a dish row has
  always shown, on the option itself, before anything is chosen. An extra that
  carries no heat tag still says nothing, because we do not know.
- **Syncing with a device running an older Faves can no longer clear an
  allergen flag.** The older device dropped any allergen it had never heard of,
  and the newer one then read that as *"you removed it"* and cleared its own —
  a warning lost to the act of syncing, reported to nobody. An allergen this
  version cannot name is now kept exactly as it was set, still flagged and
  still syncing, and the Food preferences screen says it is holding it.
- **Sync's error screen now has a way out.** It offered Retry and nothing else,
  so if sync broke for a reason retrying could not fix — a code that no longer
  matches, a device stuck offline — there was no route back to turning it off.
  "Turn off sync on this device" is now on that screen too, with the same
  confirmation and the same promise: nothing on this device is deleted.
- **45 rows that were as allergenic as the one beside them now say so.** A
  sausage at one pub warned about gluten and the identical sausage at the next
  one did not; a kids' pizza warned about dairy and the same pizza *with a
  drink* did not. A reader who finds one of a pair flagged and the other not
  learns that the absence of a warning means nothing — and once they learn
  that, every correct warning stops working too. Swept against the ten dish
  classes `tools/allergen_disagreements.py` reports: **eight disagreements over
  86 rows became three over 44**, with sausages, brioche, ranch dressing and
  pesto now consistent across every venue that serves them. Two Regal dishes
  and six Turkish pizzas were deliberately left alone and written up instead —
  where the evidence runs out, guessing is not the fail-safe option.
- **A cocktail no longer warns about wheat.** Charley Noble's *Dave Dobbyn •
  Slice of Heaven* is gin, sherry, amaro and lemon; the only wheat in it was
  the word "Slice" in the song title, which the tagger had been reading as the
  caramel-slice kind. It now tells the two senses apart, so a plate of sliced
  duck is no longer a bakery item either — while every real cabinet slice keeps
  its warning.
- **Two BurgerFuel rows no longer warn about gluten they do not contain.** The
  *Gluten friendly bun* was flagged as containing gluten while the same row
  offered itself as the gluten-friendly option, and the *Low Carborator lettuce
  bun* — a lettuce leaf — was flagged too. Both had matched on the word "bun".
  A false warning on exactly the row someone avoiding gluten is hunting for is
  worse than no warning at all, because the way a reader fixes it is by
  learning to distrust the warnings. The tagger has also been taught that
  "gluten friendly" is a venue saying the allergen is *absent*, and that a
  lettuce bun is a lettuce leaf, so the next such row is not flagged either.

### Added
- **A recipe's ingredients can go on a shopping list.** Open a recipe, tap
  **Add to shopping list** next to Start cooking, and the ingredients are there
  — grouped by recipe, with a link back to each one. Tick things off as you put
  them in the trolley, ✕ anything you already have at home, remove a whole
  recipe, or clear the lot. It is the same list the order tally has always been,
  pointed at your kitchen instead of a counter, and it lives on the ⋯ menu from
  every screen so it is in your hand in the shop. The list is **yours to change
  and nobody else's to move**: scaling a recipe to 2× does not rewrite a list
  you have already taken shopping — the page tells you the two disagree and
  offers to bring the amounts over, and if you do, anything already in the
  trolley whose amount has not changed stays ticked. Two recipes that both want
  butter stay two lines, because adding *125g* to *half a cup* is a sum we would
  rather you did than we guessed at.
- **The Dining filter now offers Delivery.** It sat alongside Takeaway and
  Dine-in as the third way you actually get your dinner, and it was the one the
  control could not say. **Ten places** are marked as delivering today, each
  from an ordering link already in its own record naming a courier — Uber Eats,
  DoorDash, Delivereasy, Easy Eats, or Pizza Hut's own delivery page. Nine
  places whose only ordering link says *"Order on our site"* are deliberately
  **not** marked: nothing there says whether that order arrives at your door or
  waits on the counter, and being told a place delivers when it does not is the
  expensive way to be wrong.

- **McDonald's burgers now warn about the sesame in their buns.** Every one of
  that record's photographs carries a written description — *"a sesame seed
  bun"*, *"melted cheese"*, *"with lettuce and mayonnaise"* — which a screen
  reader has always read aloud while the allergen row beside it said nothing.
  It is now read for allergens too: **34 warnings across 19 dishes**, including
  sesame on five burgers, a declarable New Zealand allergen those rows showed
  nothing about. A photograph is weaker evidence than a menu, so a warning that
  comes from one can only appear on a dish that already tells you its allergen
  details are unconfirmed — and those rows now say that the tags may have been
  read from the picture.

- **A burger whose name is one word now carries its allergen warnings.** A
  "Cheeseburger" is bread and cheese, but the allergen sweep read only whole
  words, so it could see "burger" and never "Cheeseburger". Seventeen warnings
  were missing across three venues, and a McDonald's Cheeseburger, Hamburger,
  McMuffin and Chicken McNuggets showed none at all. They do now.
- **McDonald's no longer reads as a menu with no allergens.** That record
  carries dish names and photographs and nothing else — no ingredients were
  ever read for it — so an empty tag row was silence being mistaken for an
  all-clear. Every one of its 41 items now says so on the page: "Allergen
  details unconfirmed. Ask the venue before ordering." Its unread prices say
  so too, instead of looking like a shop that declines to print them.

- **A place that has closed down now sorts last in search, and the row says
  so.** Search could not see a closure at all: a shut venue came back exactly
  like a trading one, and could lead the list. It is still findable — someone
  typing the name of their old local is usually asking whether it has really
  gone — but it now sits below every place you can still walk into, wearing the
  same "Permanently closed" / "Temporarily closed" badge the venue's own page
  and its card already show.
- **Searching for a cuisine now leads with the places that serve it.** Typing
  "Cafe" used to put KC Cafe and Satay Kingdom Cafe — a Chinese kitchen and a
  Malaysian one — above four venues actually tagged Cafe, because the word was
  in their name. Places whose area or cuisine carries what you typed now sort
  first; the ones merely named for it still appear, just underneath. Nothing
  became unfindable: "Noble" still finds Charley Noble.
- **A menu section's heading is now translated like the dishes under it.** A
  menu written in another language could already hand you its dish names and
  descriptions in yours, with the original underneath to point at — but the
  heading above them stayed in the venue's own script. It reads the same way
  now, in the jump-links along the top as well, with the original beneath it
  and marked as the language it is in so a screen reader pronounces it. No
  menu on the site carries a translation yet; this is the machinery being
  finished rather than something changing on a page today.
- **The bar pinned to the top of a chain's menu now talks about the branch you
  are reading.** Scrolling down a chain's menu pins a slim strip with the
  open/closed status and a call button. It read the venue's first branch, while
  the card, the freshness note and every section's serving window read the one
  nearest you — so on a chain the strip could say "Closed" over a page saying
  the branch beside you is open. It follows the nearest branch now, and dials
  that branch's own number where it publishes one.
- **Deleting a profile now takes its cooking progress with it.** Everything
  else that profile had — hearts, ratings, settings — was already removed, but
  the ticks it left on a recipe's ingredients and steps stayed on the device
  indefinitely, and could be picked up by a later profile minted with the same
  internal id. They go with the rest now. Cook-mode ticks remain deliberately
  absent from the backup file, which has not changed.
- **An order line now shows the money the place actually charges in.** Every
  line was recorded as New Zealand dollars whatever the venue's menu was priced
  in, and the line's own price was printed with no currency at all — so a
  London order would have read "$8.95" directly above a "£8.95" subtotal. No
  venue on the site is priced in anything but NZD today, so nobody has seen
  this; it is fixed before the first one is.
- **A place is no longer called "Closed" on a day it never told us about.**
  Some venues publish six days and simply say nothing about the seventh, and
  the record had no way to write that down — so it either called that day shut
  (sending you home while the shop is trading) or threw away all seven days to
  avoid saying so. Such a day now reads **"Hours not published today"** on the
  card and **"Not published"** in the week, and the night before, a place whose
  next day is unpublished says *"next published opening Thu 12pm"* rather than
  claiming it. A place we can't vouch for stays out of "Open now" — that button
  is a promise — but it keeps its place in the list, above everywhere we know
  is shut.
- **The add-on picker no longer tells you about the same fish twice.** Adding
  salmon to a vegetarian dish, with fish on your avoid list, said *"Salmon
  contains fish — you asked to avoid it. Salmon is fish, so this is no longer
  vegetarian."* — one fish, two sentences. It is one sentence now, carrying both
  facts, with the allergen half still leading: *"Salmon contains fish — you
  asked to avoid it, and this is no longer vegetarian."*
- **Goldings Free Dive is pinned at the right end of Leeds Street.** Its
  stored coordinate sat 158 m from its own address, which quietly skewed
  the distance sort and every "what's close" decision that reads it.
- **Spices Indian now says when its menu was read.** Its page carried "Menu
  items and prices need a refresh", which reads as *nobody has ever looked* —
  and we had. 80 of its 92 dishes were transcribed from the shop's own printed
  takeaway card, and the other 12 — the Bombay Indo-Chinese list, the combo,
  the goat curry — off photographs of the board hanging inside the shop, taken
  two and a half years earlier. The page now says how and when the menu was
  read instead of warning you about it, and those twelve older dishes carry
  their own reading date in the record so the newer date is not claimed for
  them.
- **A saved link to a place now opens in flight mode.** Opening a menu and then
  bookmarking it, or sharing the link, gave you a slightly different address
  from the one you tapped — and that one was the single route the offline copy
  did not cover, so it failed with no connection while everything else worked.
  It opens from the offline copy now, menu and all.
- **"Closes in 30 min" now means thirty minutes of your time**, on the two
  nights a year the clocks change. When New Zealand goes back an hour in April,
  a place trading till 3am used to count down from 60 twice and tell you it had
  half an hour left when it really had ninety; when the clocks go forward in
  September it showed no countdown at all, stepping from "Open · until 3am"
  straight to "Closed". The countdown is measured between real moments now, so
  the number is the number: when it says one minute, the place shuts in one
  minute. Which places are open, and until when, is unchanged — "we shut at 3am"
  still means the clock on the wall.
- **Nine more dishes now carry a gluten warning.** The sweep that reads a menu
  for allergens had never heard of a baguette, a hoagie roll, a sando,
  sourdough, a crouton, a Yorkshire pudding, a nugget or tzatziki — so a
  breakfast served on toasted sourdough and a caesar full of croutons read as
  though nobody had checked them. It also could not match a plural: it knew a
  *toastie* and not *toasties*, a *sandwich* and not *sandwiches*. Both are
  fixed, the plural for every rule at once rather than word by word, and the
  guards that stop a coconut yoghurt or a ginger beer being warned about were
  widened with them. As always, no tag still means "not stated", never "safe".
- **"Don't ask me about my location again" no longer travels in your backup.**
  Ticking that box is a promise about the phone in your hand, and the app said
  so in two places — but the backup file was carrying the flag anyway, and
  restoring that file on another device silenced an ask it had never turned
  down. It is now left out of the export, and a backup that already carries it
  is ignored on the way back in. Restoring a backup also no longer wipes the
  answer you gave on the device you are restoring onto.
- **The add-on picker no longer says the same thing twice.** Ticking an extra
  that brings in an allergen you have asked to avoid *and* breaks the dish's
  dietary label used to print the fact twice — "Halloumi contains dairy — you
  asked to avoid it. Halloumi contains dairy, so this is no longer vegan." It is
  one sentence now: "Halloumi contains dairy — you asked to avoid it, and this
  is no longer vegan." The allergen still leads, and the label that died is
  still named, so neither reader loses anything. One extra that breaks two
  labels reads "…no longer dairy free or vegan" instead of three sentences.
- **The tag chips on a dish now follow what you have configured.** A dish with a
  green **Veg** chip beside a warning saying it is no longer vegetarian was
  telling you two different things at once. Ticking Salmon on a vegetarian pizza
  now removes the **Veg** and **GF option** chips and adds the fish warning
  chip; unticking it puts them back. The chips, the dimmed row and the warning
  line finally agree about what is on the plate.
- **A hummus extra now warns you about sesame, and a Nutella one about nuts.**
  Adding an extra to a dish could change what is in it, and until now only a
  fish extra said so — every other allergen an add-on can carry reached you
  only if someone had typed it in by hand. Two on Crepes A Go Go's board were
  carrying none: **Hummus** is sesame and **Chocolate or Nutella** is nuts, and
  neither was warned about on any screen. Add-on extras are now read by the
  same allergen rules as the dishes themselves.
- **A gluten-free item is no longer warned about as containing gluten.** The
  allergen sweep read the word "toast" in *Gluten free toast* and the word
  "bun" in *No gluten added bun* without reading the two words in front of
  them, so it wanted to put a gluten warning on the one thing a coeliac is
  looking for. It now reads a venue writing an allergen word to say the
  allergen is **absent** — while still warning about a real wheat item standing
  in the same sentence.
- **Simmer's menu is dated when it was photographed, not when it was typed
  up.** The record said 7 September; the photographs it was read from were
  taken on **25 August**. Thirteen days matters because the "this may need a
  refresh" note ages off that date, so an optimistic date quietly delays the
  warning. Corrected to the date the evidence itself carries.

### Added
- **Simmer, Churton Park has its menu.** 108 dishes across 19 sections —
  the printed food menu, the drinks board, the cabinet and the counter
  baking — transcribed from photographs taken in the shop, with prices,
  the venue's own dietary markers and allergen warnings. Its card is a
  real link now instead of a "Menu coming soon" placeholder. The
  breakfast and lunch sections carry their "available until 2pm" window
  and the Friday snacks and pizzas carry "Friday from 5pm", so the app
  says when a section is served without hiding it the rest of the time.
  Two cabinet slices show a **?** where their price should be: the
  handwritten tags read "$55" with no decimal point, and guessing $5.50
  would have been inventing a price.
- **Five more places have menus: Abrakebabra, Crepes A Go Go, Dirty Little
  Secret, Garage Project Leeds Street and Hotel Bristol.** All five had been
  sitting behind a "Menu coming soon" card since 2026-08-16 on the strength of
  a sweep that said they published nothing at all online. They all do — one on
  a domain with none of its name in it, one as two images, two as PDFs — so
  their cards are real links now, 223 dishes between them, with prices,
  dietary markers and allergen warnings.

### Fixed
- **Adding salmon to a dish now warns you if you avoid fish.** A Salmon extra
  was recorded as "not vegetarian" and nothing more, so if you had ticked
  **Fish** in your allergen list and added it to a fish-free dish, the app said
  nothing at all — no warning line, no highlight on the row. It now says
  *"Salmon contains fish — you asked to avoid it"* the moment you tick it, and
  the dish lights up like any other dish carrying an allergen you avoid.
  Sprig & Fern Tawa and Crepes A Go Go, three extras between them. Checked in a
  real browser on a dish that makes no dietary claim at all, which is the one
  place the old wording could not paper over the gap.

### Changed
- **A recipe's ingredient list no longer folds away.** The ▴ beside
  "Ingredients" is gone, and the list is always shown, including for anyone
  who had folded it before.
- **The recipe list's "Ingredients & method" preview is read-only** — no
  "Start cooking" and no ⓘ on ingredients there. Both stay on the recipe's own
  page, which also fixes an ingredient note that opened clipped in the list.
- **A recipe's allergen tip names the ingredient, not the amount** —
  *"From the ingredients: butter, melted, for greasing; salted butter, diced"*
  rather than *"50g butter…; 225g salted butter…"*.
- **The "May contain" warning is shorter and says each thing once.** It
  used to name the label twice and make the same point three times; it now
  reads *"You avoid peanuts. Whittaker's label warns of possible traces of
  peanuts and nuts. Not an ingredient."*
- **A recipe's description now sits straight under its name**, above the
  Prep · Cook · Serves · Difficulty panel, so you read what the dish is before
  the numbers.
- **The place count and the "open places near you come first" line share one
  row.** The count now sits at the right-hand end of that row instead of on a
  line of its own, which gives the list one more line of screen height.
- **A place that trades past midnight now says so.** Opening hours could not
  express a close after midnight at all: a Friday running to 3am was stored as
  a segment that ended before it began, and the app answered "closed" for the
  whole evening. A close earlier than its open now means the next day, so
  **Dragonfly reads "Open · until 3am" at 1am on a Saturday** — on the home card
  and on its own page — and counts down to the real closing time instead of to
  midnight. Its Wednesday and Thursday now say "until 12am" where they used to
  say nothing at all, and its Friday and Saturday are no longer three hours
  short. Checked on a frozen clock in a real browser at six different hours,
  including 1am on the Sunday — a Saturday night runs past the end of the week
  and was its own separate way to get this wrong.
- **The back-to-top arrow is there on the way down, and it steps off your
  price.** It used to slide away for the whole of a downward scroll and only
  come back when you flicked up — which kept it off the menu but made it
  unreachable exactly when you were reading. It now stays offered the moment you
  are past the first screen, whichever way you are moving, and gets out of the
  way by *moving* instead of vanishing: when a price, a dish name, a venue name,
  a ♥ **or a dish's ＋/− order buttons** are underneath it, it steps a little
  way up the column and returns to the corner as soon as the corner is free.
  Swept over the whole of a real menu
  and the whole home list, at two widths and two text sizes — 3,452 scroll
  positions — it now covers none of them. Left simply sitting in its corner it
  covered something at 151 of the 554 places you can stop on a real menu and at
  134 of 200 on the home list, worst case a price hidden completely.
- **A closed chain says so once loudly, then quietly.** The banner at the top of
  a shut venue's page still states *"Permanently closed"* in full; the branch
  list underneath still says it on every single branch — a reader who scrolls
  straight into one branch must never find it missing — but now in a smaller,
  lighter, softer red so a seven-branch chain no longer prints the same sentence
  eight times at full volume. The muted colour was measured against the
  background it sits on rather than eyeballed: 5.9:1 in light mode and 6.8:1 in
  dark, both comfortably past the 4.5:1 the standard asks for.
- **Adding an extra now tells you what it IS, and says the rest once.** Putting
  bacon on the vegetarian breakfast used to read *"We can't say whether Bacon is
  vegetarian, so we can't say this still is. We can't say whether Bacon is
  gluten free, so we can't say this still is."* — two sentences about the one
  thing nobody needs telling. Bacon, sausages, salami, prosciutto and salmon are
  now tagged for what they are, so the app says **"Bacon is meat, so this is no
  longer vegetarian."** Extras we genuinely have no information about are
  gathered into a single quiet line at the end — *"Spinach and Tomatoes aren't
  tagged vegetarian or gluten free, so those labels describe the dish as
  listed."* — instead of one sentence per label per extra. The app still never
  says an extra is free of anything; an untagged extra still costs the dish its
  claim, it just says so once.

### Added
- **Fish is now an allergen Faves warns about.** It is one of the major
  declarable allergens and the app had never mentioned it once — so
  **199 dishes across 32 of the 57 places** now carry a *Contains fish*
  warning, and **Fish** joins the allergens you can ask to have foregrounded in
  Settings. It reads the obvious ones (anchovy on a pizza, salmon on a bagel,
  Subway's tuna) and the ones a menu never spells out: **fish sauce** in a
  Vietnamese dipping sauce, **bonito** and **dashi** behind a Japanese broth,
  **surimi** in an imitation crab stick, and **Worcestershire sauce** — anchovy
  in a bottle nobody reads the label of — in two Bloody Marys. Fish and
  shellfish stay two separate warnings, because they are two separate
  allergies: a tuna sandwich is fish and not shellfish, a prawn cutlet is the
  reverse, and a seafood chowder is both.
- **Focus a menu on the dishes you want.** The chip row above a menu gains
  **♥ Favourites**, and the dietary chips now *remove* the dishes that do not
  match instead of just fading them. A line under the controls says
  *"Showing 12 of 47 dishes"* with a **Show all** beside it whenever anything is
  being held back, so you always know the menu is narrowed and it is one tap to
  see everything again. Allergen warnings on the dishes that remain are
  unchanged — a filter never hides a dish because of an allergen, and never will.
- **The search box now offers those filters as you type.** Type "veg" and the
  first suggestion is the Vegetarian chip; choose it and the chip goes on, where
  you can see it. Typing still searches the menu exactly as before, so
  "vegetarian" also finds the dishes actually called Vegetarian Laksa and
  Vegetarian Satay. Full keyboard support (↓ ↑ Enter Escape) and every
  suggestion is a 44 px target.
- **Bambina Pizzeria**, on Bowen Street — pizza, sandwiches and sweet treats,
  20 dishes, with the $3 extra toppings as a proper add-on picker on every
  pizza. Two prices on the card were unreadable under camera flare and are shown
  as "?" rather than guessed.
- **A dish can now show what it costs through a different door.** Where a venue
  charges differently on a delivery app, the price on the row is the one you pay
  at the counter, with a quiet line beside it: *"$24 on Delivereasy — about 26%
  more"*.

### Changed
- **R & S Satay Noodle House's prices are now the shop's.** Every price was about 65% high because the menu had been read from the venue's online ordering page — chicken rice was showing $30.50 and the counter charges $18.50. Read in store on 2026-08-26, with the venue's own order numbers (1-16, S1-S32, R1-R22) so you can ask for "an S28", the drinks list, and Roti with Satay Sauce. Tom Yum, Mee Goreng and Fried Rice now show their chicken and seafood prices separately, as the shop's menu does. Deep Fried Money Bag has come off the menu.
- **KK Malaysian's prices are now the shop's, not the delivery app's.** Every
  price was about a quarter high because the menu had been read from
  Delivereasy: satay was showing $24 and the counter charges $19. Read in store
  on 2026-08-26. The menu also grew from 30 dishes to 48 — the delivery app
  carries less than the shop does — and now shows the venue's own order numbers,
  so you can ask for "two number 14s".

### Fixed
- **"Hide places further than 5 km" now hides them.** The distance limit in
  Settings only ever *reordered* the home list — you set 5 km and still saw every
  place, further-away ones lower down, which read as a broken setting. It now
  removes them. Closer places still come first within the limit, the list says
  *"38 of 57 places"* with a line naming the limit that is holding the rest back,
  and a **Widen to 10 km** button beside it. If the limit leaves nothing to show,
  the screen says so and carries the same way out instead of going blank. A link
  straight to a place further away than your limit **still opens normally** — the
  person who sent it had no way of knowing what limit you had set — and carries
  one line saying how far it is and offering to widen. Nothing is hidden until
  Faves knows where you are.
- **A dish you configured could stop looking filtered.** Adding an extra that
  knocks a dish out of an active dietary filter now fades it immediately;
  previously the row went on looking like a match until you typed something else.
- **Closing the "try this" suggestions could throw keyboard focus to the top of
  the page** instead of handing it to the menu.
- **Daily Bakery, Lower Hutt** joins the list — the owner's find on
  High Street. Full Uber Eats menu (50 dishes across nine sections,
  allergen-tagged), with the gourmet chicken pie and blueberry loaf as
  the picks, plus Uber Eats and DoorDash ordering links.
- **Suggestions you closed can be brought back, from Settings.** The ✕ on a
  place's "If it's your first time, try…" block closes it for that place and
  remembers it — which was the point — but until now there was no way back at
  all, while the ingredient fold beside it reopens in one tap. Settings →
  Refresh & reset now carries **Show suggestions again**, which says how many
  places you have closed it on and restores every one of them. It restores
  rather than deletes, so unlike Reset it asks for no confirmation.

### Fixed
- **A chain that has closed down no longer offers you an open branch.** The
  branch picker was the fifth surface reading a venue's posted hours without
  ever asking whether the shop had shut: on a chain that had closed, every
  branch row printed "Open · until 7:30pm" — inside a page whose own header
  already said "Permanently closed". Each branch heading now carries the
  closure, no live open/closed chip is printed anywhere on the card, and the
  branch offered first is no longer one its timetable called open. The week's
  hours stay on screen; they are the record of when the place traded. No venue
  in the collection carries a closure today, so nothing on screen changes yet.
- **A venue that has closed down no longer floats to the top of the home list,
  nor answers "Open now".** Both read the posted weekly hours and neither read
  whether the shop had shut its doors, so a place closed for a refit — or for
  good — could lead the list on the strength of a timetable it no longer keeps,
  wearing a "Permanently closed" badge while it did. The card badge and the
  "Pick for us" dice already knew; now all four surfaces agree. No venue in the
  collection carries a closure today, so nothing on screen changes yet.
- **A cook-mode timer no longer dies when you close the sheet.** Tapping ✕,
  tapping *Done* on the last step, reloading the page or having the browser
  discard the tab all used to throw away a running countdown and its bell
  without a word — and on 10 of the 24 recipes the timer is on the last step,
  whose button is *Done*, so the most likely tap at the moment a timer mattered
  was the one that destroyed it. The countdown is now remembered and comes back
  still counting. A bell that fell due while you were away rings on the way back
  in; one that fell due more than an hour ago is quietly dropped, because a
  kitchen timer going off about yesterday's dinner is not news. <!-- datescan:allow: idiom in an analogy about a kitchen timer, not a dated claim -->
- **A step no longer hides the ingredient it is asking for.** Where a recipe
  lists the same thing twice — Upside-Down Plum Cake's butter, Chocolate
  Self-Saucing Pudding's cocoa, Easy Pad Thai's peanuts — a step that named it
  showed **neither** line, because neither one could be told from the other. It
  now shows both, which is the honest answer to "I can't tell which of these you
  mean". Where the step is specific ("the white sugar"), the sauce's brown sugar
  still stays out of it. 18 more ingredient lines are on screen across the
  corpus, and no line that used to show has stopped showing.

### Changed
- **A dish only shouts about the allergens you told us about.** Every
  `contains-…` chip used to be a red warning on every dish, so a menu full of
  gluten and soy looked exactly as alarming as the one thing you actually can't
  eat. Now the allergens you have flagged in Settings look and read exactly as
  before — **CONTAINS PEANUTS**, filled and loud — and everything else is dulled
  and drops the word "contains", so it reads as a fact about the food rather
  than a warning meant for you. The same goes for Vegan, GF, DF and the "on
  request" tags: bright if you have said you need them, quiet if you have not.
  🛑 **Nothing is hidden.** Every tag is still on the page, still readable, still
  there for a screen reader — because not having told us about an allergy is not
  the same as not having one, and a phone gets handed across a table.
- **The takeaway/dine-in filter is now called "Dining"**, not "Service". One
  word was doing three different jobs in the code and "Service" was the vaguest
  thing on the filter row; "Dining" says what the control actually picks. The
  choices themselves are unchanged. ⚠️ The te reo gloss still reads *Ratonga*
  (service) and is knowingly out of step: te reo has no attested abstract noun
  for "dining" — every dictionary result names a *place* (dining hall, dining
  room) — and inventing one is not something this project does. It waits for a
  fluent speaker.
- **Units now follow how a place actually measures, one kind of measure at a
  time.** A phone in Britain reads distances in miles and yards and recipe
  temperatures in °C, which is what a British kitchen and a British road sign
  each do; the old single metric-or-imperial word could only offer both or
  neither, and offering both had a London reader baking at 355°F. Nothing to
  set: it follows the same "Local" preference that already picks the language
  and the currency. The Settings option formerly called "Imperial (miles, °F)"
  is now called **"US customary (miles, °F)"**, which is what it always was;
  anyone who had chosen it sees no change but the name.
- **A hand-written home-screen link can now carry the takeaway/dine-in filter**,
  under `?order-mode=takeaway`. The filter's internal name changed from
  `service` to `order-mode` — one word had come to mean three different things.
  The older `?service=` spelling is **not** honoured, and nothing is lost by
  that: neither spelling was ever read from a link before, so no such link was
  ever made. The app still does not put this key into the links it creates, so
  nothing you have shared changes. Nothing on screen is worded differently.
- **The search box now sits above "If it's your first time, try…"** on every
  menu, instead of below it. Search is what a returning reader came for, and it
  was parked underneath a block of suggestions written for a first-time one.

### Added
- **You can close the "If it's your first time, try…" block.** A ✕ on the block
  puts it away, and it stays away next time you open that place. It is closed
  **per place**, not everywhere — the suggestions on every other menu are
  untouched. Note there is no way to bring it back yet.
- **The search box now finds a place by what it is like.** Type "dog friendly",
  "quick eats", "beer garden", "craft beer" or "BYO" on the home screen and the
  places tagged that way come back, with the matching label shown on the row.
  These tags were on the cards but had never been searchable, and only one of
  the three kinds had a filter — so a beer garden could not be asked for at all.
  "Silver service", "grab and go", "pub quiz" and "kids" find the right ones too.
- **"Dairy-free on request" and "vegan on request" are now things a dish can
  say.** Faves could already mark a dish gluten-free-on-request or
  vegetarian-on-request; the other two of the four claims had no such form, so a
  dairy-free reader was shown nothing to filter on where a cafe offers oat milk
  for 50 cents more. Twenty-one dishes now carry one, each from words the venue
  actually wrote, and the Dairy free and Vegan filters count them.
- **What a place is like, on the card — and a "style of dining" filter.** Home
  cards now show what sort of place each one is: *Quick eats*, *Sit-down*,
  *Fine dining*, *Dog friendly*, *Beer garden*, *BYO*, *Live sport*. And the
  "Narrow to" row gains a **Style** filter, so you can ask for somewhere to sit
  down rather than somewhere to grab and go. These tags were in the data all
  along and **had never been shown on any screen** — your phone has been
  downloading them since the app launched. Now they earn their keep.
  Two chips per card, deliberately: a third makes every card in the list taller.
- **A menu section now says when it is actually served.** Sprig + Fern's Gold
  Card menu, The Borough's brunch, Gold Lining's all-day brunch and 1841's
  brunch each carry their serving hours, shown under the heading the way the
  venue's own opening hours are — "Served Mon–Fri 11:30am–5:30pm, Sat–Sun
  10am–5:30pm". Look outside those hours and the section says so quietly, and
  tells you when it is next on. 🔑 **Nothing is ever hidden.** At 9pm you can
  still read the whole Gold Card menu and its prices; you are simply told it
  is not being served right now — because "this place has a Gold Card menu,
  from 11:30" is the thing worth knowing at 9pm, and because a link someone
  sent you to a section has to still work whatever time you open it. Where a
  menu says only *"served till 2pm"* and never states a start, Faves says
  exactly that rather than inventing an opening time it was never told.
- **Faves now explains why it wants your location, and can be told to stop
  asking.** The home list loads and sorts as well as it can without it first —
  then a short message says what location buys (nearest places first, the
  closest branch of a chain) and states plainly that **your location never
  leaves your device**: Faves has no accounts and no servers to send it to.
  You can carry on without sharing it. Tick **"Don't ask me about this again"**
  and Faves will not raise it again on this device — not the message, not the
  banner, not ever — and you can still turn location on yourself whenever you
  like from **Settings → Location**, which also tells you when your *browser* is
  the thing blocking it and where to undo that.
- **Cooking for more (or fewer) — scale a recipe.** A recipe page now offers
  ½× · 1× · 2× · 3× above the ingredients, and the amounts follow: "2 cups
  milk" becomes "4 cups milk", "1 cup sugar" halves to "½ cup sugar" — in
  proper fractions a measuring cup actually has, never "0.75". Where a recipe
  says how many it serves, that follows too. ⚠️ **Some lines will not scale,
  and they are marked "as written" with a note above the list saying how many.**
  "Pinch of salt" needs no doubling and is left in peace; but a line like
  "6–8 garlic cloves" or "2 shallots (or 1 medium red onion)" genuinely cannot
  be doubled without saying something wrong, so Faves declines rather than
  guesses. Ticking off ingredients survives a scale change — tick the flour at
  1×, switch to 2×, it stays ticked. **Cooking times are deliberately never
  scaled:** a double mixture in a deeper dish takes longer, but not twice as
  long, and with meat an under-scaled time is a safety problem rather than a
  disappointing dinner.
- **Cook-mode timers now ring.** A timer that finishes sounds three short beeps
  and buzzes the phone — no download, no network and nothing to allow, so it
  works in flight mode on the first visit. Timers longer than fifteen minutes,
  the ones you walk away from, can also raise a notification; Faves asks for
  that permission at the moment you start such a timer and never on arrival,
  and if you say no the bell and the buzz still work. "Time's up" is announced
  to screen readers. ⚠️ Vibration does nothing on iPhones — Safari ignores the
  API entirely.
- **Order it the way you eat it — a note on any line of your order.** "No
  tomato", "sauce on the side": tap *Add a note* on a line in the order sheet
  and it goes with that dish, reads out in collect mode, and travels with a
  shared order to whoever is doing the ordering. Ordering the same dish twice
  with different notes gives you two lines, because they are two different
  things to ask for; clear a note and the line folds back in with the plain
  one. Up to 80 characters.
- **Nothing on the home screen is unreachable without JavaScript any more.**
  Ten venues with finished menus were showing as "menu coming soon" on the
  fail-soft home list, and a reader whose JavaScript had not run could not open
  them. Fixed, and now checked automatically so it cannot drift again.
- **Seven more menus, 850 dishes.** The Catch Sushi Bar, Satay Kingdom Cafe,
  Charley Noble, Regal Chinese, Rock Yard Vietnamese, Pizza Pomodoro and Gong
  Cha have gone from "menu coming soon" to full menus, every price read from
  the venue's own site or its own menu PDF — never a delivery app.
- **A recipe made of parts now says so.** Recipes with a base and an icing, or a
  pudding and its sauce, show each component under its own heading instead of
  repeating "Sauce:" at the front of every line. Your ticks carry over — nothing
  you had already ticked has come undone.
- **Fold the ingredients away once everything is in the bowl.** Tap *Ingredients*
  on a recipe to collapse the list and get the method up the screen. Faves
  remembers, so every recipe opens the way you left the last one.
- **Two columns of ingredients on a wide screen.** On a laptop a long list now
  uses the space beside it rather than running off the bottom. Phones are
  unchanged, and a short list stays in one column where a split would just look
  broken.
- **A recipe can credit where it came from.** The chocolate self-saucing pudding
  now carries "Adapted from the Edmonds cookbook" as a proper credit, and
  searching for *Edmonds* finds it.

### Fixed
- **Doubling a recipe now reaches cook mode.** Pick 2× on a recipe and tap
  Start cooking, and the step's "What you need" showed the original quantities —
  ¾ cup where the page above it said 1½ cups. The scale now travels into cook
  mode, is read aloud with the step, and a "2× mixture" badge sits under the
  recipe's name, because a full-screen mode hides the picker that set it. A line
  the scaler cannot honestly double is marked "as written" there too.
- **A method step's number now sits level with its first line.** It was floating
  half a line above the words on every step, on every recipe.
- **Cook-mode ticks no longer appear in your data export, or travel between your
  devices.** Which ingredients you had ticked off while cooking was being written
  into the backup file and into the sync blob, but it could never be usefully
  restored — a tick belongs to the meal in front of you and expires after twelve
  hours. The exported file now names ticks among the things it deliberately
  leaves out, rather than carrying them silently.
- **The tick boxes line up.** The ingredients' ticks and the method's ticks now
  share one column down the page, and on a method step that runs to more than one
  line the step number sits beside the first line rather than floating halfway
  down the paragraph.
- **Your favourites, ratings and settings now follow you across your devices.**
  Settings → *Sync across your devices* → turn it on, and you get a code. Type
  that code into Faves on your other phone, tablet or laptop and the two stay in
  step from then on — hearts, star ratings, food preferences, distance dials,
  language and units. **It is end-to-end encrypted**, so the server stores
  nothing anyone can read, including us. There is no email, no password and no
  profile: the code is the only thing that identifies your data, which also
  means anyone holding it can read and change that data, so it is worth keeping
  like a password. It is entirely optional, off until you turn it on, and if it
  can't reach the internet the app carries on exactly as before — your data
  always lives on your device first.
  - **Removing something removes it everywhere.** Un-hearting a place on your
    phone takes it off your laptop too, rather than the laptop putting it back.
  - **Allergen settings are never merged behind your back.** If you changed
    them on both devices, Faves asks which to keep, and warns about both in the
    meantime.

### Changed
- **The home list has one order now, and how far away a place is finally
  counts.** There used to be a *Sort by* control with two orders in it. There is
  now one: places you can actually order from right now come first, then the
  nearest of those, and a heart breaks the tie between two that are much the
  same distance away. Let Faves use your location when it asks (see *Added*
  above); without it the list stays in the order it has always been in, and
  nothing nags you about it.
  - **A heart is a tiebreak, not a shove.** A favourite lifts a place above
    another one roughly as close by — not above the shop next door when it is
    across town. (It used to be worth 10 km on paper, which is why it never got
    to run.)
  - The Allow button says what tapping it does rather than what you get —
    it is the thing that makes your browser ask a permission question. (For a
    day this was a **📍 Use my location** pill above the list; the owner asked
    for the pill to go, and the explaining message above replaced it.)
  - **Your browser is never asked without you choosing.** If you have already
    given Faves your location before, it just works with no prompt at all —
    and if you have blocked it, the app now says so plainly instead of quietly
    doing nothing forever.

- **About says what Faves is, and stops there.** It had grown a block for every
  question anyone had ever needed somewhere to put — prices, currency, opening
  hours, versions — none of them questions you'd think to ask on that screen.
  What's left is what Faves is, that it's private, and that it works offline.
  The facts that went are all still on the screens where you'd actually want
  them, and one of them is now stated *more* often than before: the ⓘ beside a
  venue's prices names the currency whichever tone it's in, where it used to
  name it only on menus we'd read recently.
- **The version you're running now sits with the button that updates it.** Which
  version of the app and menus this device has, and whether an update is ready,
  used to be in *About* while *Refresh now* was in Settings — so answering one
  question ("am I up to date, and if not, how do I fix it?") meant two screens.
  Both are in Settings → *Refresh & reset* now, and About no longer carries a
  version at all.
- **Sync now lives inside Settings → *Your data*.** It used to be a row of its
  own, one below it. Saving a copy of your data, bringing one back, and keeping
  your devices in step are three answers to the same question — "how do I not
  lose this?" — so they are now on one screen instead of two.

### Removed
- **The Cheap eats button.** Each card still shows its price band.
- **"Transfer to another device" is gone.** It made a one-off link that copied
  the person you were browsing as — favourites, ratings and preferences — onto
  a second device, and then the two drifted apart again. Both of the things it
  sat between do the job better and are still here: *Download my data* saves a
  file that restores a whole device, and *Sync across your devices* keeps two
  devices the same from then on. Any transfer link you were sent before today
  no longer opens.
- **The "Along a route" sort is gone.** It asked you to pick a *suburb* you were
  heading to, then ordered places by how far off the straight line between you
  and the middle of that suburb they sat. The middle of a suburb is not a route,
  so it recommended places that were plainly not on the way — Khandallah Trading
  Company for a drive from Churton Park to Courtenay Place. Rather than leave a
  feature that misleads, it has been taken out entirely. The real version — type
  in the address you're heading to, and see the places near the actual road
  route there — is still to come. "Nearest first" is unchanged.
- **The "Clear ticks" button is gone**, from both the recipe page and cook
  mode. Ticks already clear themselves twelve hours after the last one is
  made, so a recipe cooked again next week never started half-ticked without <!-- datescan:allow: a hypothetical future cook, not a dated claim -->
  it — the button had no job left to do (owner ruling).

### Fixed
- **Ordering, website and pickup links now warn a screen reader before they
  leave the site.** Every link that opens in a new window — "Order online",
  the venue's website, and the pickup address's map link — carries a
  visually-hidden "(opens in a new window)" note, per WCAG technique G201.
  It names only what the link is certain to do; it never claims a native app
  will open, because no browser API can confirm that in advance.
- **A transfer link no longer freezes your language and units to wherever you
  made it.** If you'd left language or units set to follow wherever you are, the
  link was carrying the *resolved* answer — English and kilometres, if you made
  it at home — and the receiving device kept that as a fixed choice. It now
  carries "follow me" as "follow me". Restoring a backup into a profile you
  already have also brings your **units and currency** across; they had been
  silently dropped on that path since those settings were added.

### Added
- **You can tick off ingredients and steps as you cook, and the ticks survive a
  phone call.** Every ingredient and every step on a recipe is a real checkbox,
  on both the recipe page and inside cook mode, and what you tick in one shows
  up in the other. They survive a reload, a call and closing cook mode — and
  they clear themselves after twelve hours, so a recipe you cook again next
  week never starts half-ticked. Ticks are per person, like your hearts and
  your allergen settings.
- **Cook mode can read the step out loud**, for when your hands are in a bowl.
  One tap starts it, another stops it, and it stops on its own when you move to
  the next step or close cook mode. It uses the voice built into your phone, so
  there is nothing to install — **but some phones fetch their better voices from
  the internet, so this one control may not work in flight mode**. The words
  stay on screen either way. A browser with no speech simply doesn't show the
  button.
- **"How we know" is now told branch by branch.** Where a venue has several
  branches, the ⓘ beside its name can say how *that* branch's phone, address
  and hours were checked, and name it. Pandan is the first: its Melling details
  come from Pandan's own site, while the Press Hall opening hours are the food
  hall's. Previously one venue-wide answer had to cover both, so it read as the
  weaker of the two and Pandan's own address was described as coming from a
  directory listing.
- **Three chains now show all their Wellington branches.** Hell Pizza went from
  one location to **14**, BurgerFuel to 4 and Kaffee Eis to 3 — each with its own
  address, phone and opening hours, so the card can offer you the nearest one
  that is actually open. Gong Cha, Noodle Canteen and Pizza Hut are deliberately
  still showing one branch: their own websites don't publish opening hours per
  store, and a branch without hours would be offered to you with no way of
  knowing whether it is open.
- **A saved favourite that isn't there any more now says so — and offers to
  check.** Previously, a hearted dish that had left the menu just sat in your
  list, and tapping it landed on a menu with the dish quietly absent, or a dead
  error screen. Now it's marked *"Not on your current list"*, with a **Refresh**
  that goes and looks. **The wording never guesses**: until it has actually
  checked, it says *"This may have been removed, or your list may be out of
  date"*, because your phone genuinely cannot tell those apart. Offline it says
  so and stops. Only after a real check comes back empty does it say the dish is
  gone — and if it turns out your list was simply behind, the mark disappears and
  it tells you that instead.
- **The filter controls are now on the page on a laptop**, instead of hidden
  behind a button that opens a sheet designed for a phone. "Clear all" comes with
  them. On a phone nothing changes.
- **Cook mode shows you what each step needs, and times the waiting.** A step
  now lists just the ingredients it actually names — with their quantities —
  instead of hiding the whole recipe behind an "Ingredients" button that sat
  there even on "preheat the oven". The instruction can stay short because the
  amounts are already beside it. And a step that says how long it takes ("bake
  for 35 minutes") gets a one-tap countdown: tap to start, tap to pause, Reset
  to put it back. The countdown runs off the clock, so a phone that sleeps
  mid-bake comes back with the right number. Timers only ever appear where the
  recipe states a time — none is invented.
- **The app menu (⋯) is now on recipe pages too.** A recipe could show CONTAINS
  GLUTEN chips with no way to reach the Settings that decide which allergens get
  flagged. Settings, Favourites, Share and About are one tap away there now,
  from the same ⋯ menu the other screens use.

### Fixed
- **The ⓘ notes now open the same way everywhere — a tap or a click, never a
  hover.** Pointing at one used to open it, but the note vanished the moment you
  moved the mouse toward it to read, and Escape wouldn't close one opened that
  way. Both are accessibility failures (WCAG 2.2 AA), and they hit hardest the
  people most likely to need the note: anyone reading slowly, using a screen
  magnifier, or with an unsteady hand. Every ⓘ now behaves the same on a phone,
  a mouse and a keyboard.
- **The back-to-top button no longer sits on top of a price.** It slides out of
  the way while you're scrolling down and comes back when you scroll up. Measured
  rather than eyeballed: it had been covering **the whole width of a dish price**,
  and on the home screen up to 94.6% of a place's heart — at roughly one in five
  of the places you might stop scrolling. It also starts out of the way, so a link
  straight to a dish no longer opens with a button over it.
- **The `Faves` wordmark in the header is now a full-size tap target** (it was
  32 px tall against a 44 px floor).
- **A menu that won't open now tells you the truth about why.** Opening a link
  to a place we can't load used to say "check your connection and reload" —
  asserting a network problem it had never checked, when the usual cause is a
  place that has moved, closed or been renamed. It now names both
  possibilities, and only says the place was removed after actually going to
  look. **Refresh** does that check from the screen; if the place is still
  there, the menu simply opens. A link with no place in it at all keeps the
  plain old message, because there is nothing to go and check.
- **A shortlist you share now opens on the dish you meant.** Where a venue has
  two dishes with the same name at different prices — Sprig & Fern Tawa lists
  *Cheeseburger* three times, at $28, $21 and $15 — a shared shortlist arrived
  at whichever one came first, so a friend could open your $21 Gold Card pick
  and see $28. The share code now carries each dish's own identity alongside its
  name. **Codes you shared before this still work exactly as they did**, and a
  phone that has not updated yet can still open a new code.
- **A place's "our picks" can no longer disappear silently.** A pick recorded by
  a dish's identity rather than its name was being dropped before the page drew
  it, with nothing to show it had gone. Nothing in the app was written that way
  yet — this closes it before the first one is.

- **The ⓘ beside "Allergens to flag" no longer flickers when you point at it.**
  On a mouse, hovering that ⓘ opened its note, which grew the centred Settings
  sheet, which slid the ⓘ 54px up out from under a pointer that had not
  moved — closing the note, shrinking the sheet, and putting the ⓘ back under
  the pointer to start again. Inside Settings the note sits in the page flow
  (it was moved there so the sheet's scroll box could not clip it), and a hover
  reveal that shifts the layout under the pointer can only oscillate. That ⓘ is
  now click-only, which is what touch and keyboard already used. The ⓘ notes on
  a menu page are unaffected — those float over the page and move nothing.

### Changed
- **"Start cooking", and a button that no longer shouts.** The way into cook
  mode was a full-width orange bar with an emoji on it — the heaviest thing on
  a page whose subject is a recipe, and on some machines the emoji fell back to
  a glyph that read as a magnifier. It is now an ordinary-sized button in the
  app's own style: accent on a recipe's own page, where starting to cook is the
  point, and quiet in the Cook at Home list, where it is one of twenty-odd. In
  the list it leads the recipe rather than trailing the method, so you no longer
  scroll past the whole thing to reach it.
- **The back link on a recipe now sits where every other back link sits.** It
  was a lone pill hard against the edge of the window while the recipe itself
  sat in the centre column; it is now in the same top bar the menu pages use.
- **Search results now show you *why* they matched.** Searching "Bar" returned
  1841 Bar & Restaurant and The Catch Sushi Bar alongside places that genuinely
  are bars, with nothing to tell the two apart — a wide search is right (you
  should find "Charley Noble" by typing "Noble"), but you could not see whether
  a result was a real match or a spelling coincidence. The matching word is now
  highlighted where you can see it, and where the match was on something the row
  doesn't show — an address, a phone number, a dish description — the row says
  so: *"Matched: address"*.
- **A link to a menu section keeps working when the heading is renamed.** The
  anchor used to be built from the heading text, so renaming "Brunch (served
  till 2pm)" to "Brunch" silently invalidated every link anyone had shared to
  it — which is exactly what happened earlier the same day. Each section now
  carries its own stored id and the heading is free to change without the link
  following it. 210 of 235 sections seeded; nothing moved on the day it ran.
- **A section's serving time is subtext, not part of its heading.** "Brunch
  (served till 2pm)" put a 24-character chip in the jump-nav strip you scroll
  with a thumb, and Sprig & Fern's Gold Card heading was **53 characters** —
  wider than a phone screen. The heading is now just the name ("Brunch", "Gold
  Card"), with the venue's own qualifier printed under it in the menu. Six
  sections across four venues moved. One consequence worth knowing: a link
  shared to one of those sections (`#section-brunch-served-till-2pm`) now lands
  at the top of the menu instead of the section.
- **A dish photo is a thumbnail beside the dish, and opens full-size on a tap.**
  Photos shipped full-bleed and put roughly one dish on a phone screen, which
  turned a menu into a gallery you scrolled past to read. The picture now sits
  to the **left of the dish name**, top-aligned with it, at a size that grows
  with the window (88–136px); the name, rating, description and tags stack
  beside it and the heart, report and Add row clears underneath. Tap it for the
  full-size view — backdrop, Escape, ✕ or a tap on the picture all close it.
  The cutouts sit on a **white mat in both light and dark mode**: they were shot
  on white and read as photographs on it, where on a dark surface they floated
  in a void. Owner-confirmed on his own phone and laptop, 2026-08-16, after
  three passes.
- **Picking a branch now costs one tap, and the one you're offered is open.**
  A chain's menu page used to show its two nearest branches fully expanded and
  hide the rest behind "Show all N". Now a single branch leads — the nearest one
  that is **open**, not merely the nearest — and up to four more sit beside it
  as collapsed rows you can open with one tap each. The second step only appears
  past those, which removes it entirely for McDonald's, Subway, Sushi Bi and
  Pandan; only TJ Katsu's seven branches still need it. Openness is three-state:
  **10 of our 22 branches carry no hours at all**, and a branch we know nothing
  about is never labelled open *or* closed, and never ranks below one we know is
  shut. Branches your distance limit hides are now counted on the card with a
  button that opens the setting, instead of vanishing silently (ADR 0054).

### Added
- **Dish photos, on every McDonald's item.** All 41 dishes now carry a
  photograph — the first use of dish photos anywhere in the app. They are
  McDonald's own New Zealand product images, so a named, trademarked product is
  shown as the product and not as a generic burger from a stock library; open
  alternatives were checked dish by dish and lost on accuracy, not on licence
  (the record is in `data/images/mcdonalds.json`). Each is a transparent cutout
  trimmed to the food and re-centred in one frame, so the set is framed
  identically and takes the card's own colour in light and dark mode. They
  lazy-load and are cached on demand, never precached: 1.17 MB across 41 images
  (29 KB each) that costs a first visit nothing.
- **Four more Sprig + Fern taverns, and they are their own places.** Petone,
  Berhampore, Thorndon and Little Sprig Seatoun each have their own address,
  hours, phone and map pin. They are not listed as branches of one venue,
  because they are not: each is a separate franchise with its own kitchen and
  its own menu, and showing one tavern's menu — and its allergen tags — against
  four kitchens that don't cook that food would be a claim about the wrong
  kitchen. Their menus are read in later; the Tawa menu stays on Tawa.
- **Three more Petone places** — The Victoria Tavern, Caffiend and Baylands
  Brewery — findable by name, area and pin. **Baylands has its full food menu**,
  26 dishes read from the brewery's own PDF, with allergens tagged. The other
  two have no menu yet, and deliberately so: one venue's site is currently
  serving a broken security certificate and the other's domain no longer
  resolves, so there is no source we would trust.

### Fixed
- **The order tally could overcharge you, and no longer can.** A place that
  prints the same dish twice at different prices — Sprig + Fern lists
  *Cheeseburger* three times, at $28, $21 and $15 — was one dish as far as the
  tally was concerned. Adding the $21 one to a tally already holding the $28
  one gave "2 × Cheeseburger" at **$56 instead of $49**. Every dish now carries
  its own identity, so they are three separate lines at three separate prices.
- **Hearts, ratings and shared links stop pointing at the wrong dish.** Same
  cause: hearting the kids' fish and chips hearted all three fish and chips, a
  link to the Gold Card price could never reach it, and choosing a sauce on one
  dish silently cleared it on the same-named dish further down the page. A
  dish's identity is now written down rather than worked out from its name, so
  a shop renaming a dish no longer quietly detaches every heart and rating on
  every family phone.

### Changed
- **The home screen is mostly places again.** Every filter and sort now lives in
  one sheet behind a single `Filters` button in a slim bottom bar, grouped and
  labelled for the first time — **Narrow to** (service, area, cuisine, open now,
  cheap eats) and **Sort by** (near me, along a route), which is a real
  distinction the old undifferentiated chip row never made. On an iPhone the
  chrome drops from 50.7 % of the screen to 31.9 %, and from 58.4 % to 34.5 %
  when you arrive by tapping a cuisine on a menu — 3 cards visible becomes 4,
  and 2 becomes 4. Nothing was removed: the button carries a count of what's on,
  and the chips beside the result count still name each one and clear it in a tap.
- **"Pick for us" moved into the bar.** It used to float over the list, where it
  covered 63 % of a venue's ♥ on the landing screen — measured, and exactly what
  the owner had seen. Nothing floats over the cards now.

### Fixed
- **Three filter buttons were under the minimum tap-target size.** The
  Everywhere / Takeaway / Dine-in control shipped at 40 px tall at every screen
  width, against the app's own 44 px floor.
- **The "Call to order" button no longer looks cut off.** Pinned to the top of a
  long menu it was exactly as tall as the bar holding it, so its rounded bottom
  sat flush on the edge and blurred into whatever was scrolling past
  underneath. Measured before and after in a real browser: 3px of clearance
  became 11.5px.

### Added
- **Order a dish the way you actually eat it.** Where a venue offers extras,
  the dish now carries them as real choices instead of a sentence in the
  description — Wellington Kebab Grill's twelve sauces (choose up to three,
  free), toasted or fresh, and its five paid extras; Sprig & Fern's brunch
  sides, the gravy on the fries, the "chicken, halloumi, prawns or beef" on a
  salad. The shop's own rules are kept: a cap of three refuses a fourth.
- **Adding something can change what a dish contains, and the app now says so
  as you choose.** Put satay on a kebab and it tells you the plate contains
  peanuts — before you add it to the order, not after. If it is an allergen you
  have flagged in Settings, the whole dish lights up. Dietary claims work the
  other way: a dairy-free dish stops claiming dairy-free once you add halloumi,
  and a vegan dish stops claiming vegan once you add chicken — with the reason
  spelled out, because "Halloumi contains dairy" and "we can't say whether
  Mushrooms is dairy free" are different things to be told.
- **A menu no longer prints the same thing twice.** Where a section's rows are
  all offered as add-ons — Wellington Kebab Grill's "Extras", Sprig & Fern's
  "Brunch Sides" — the section itself is no longer listed. The dishes are still
  in the record, so an order link that names one still works.
- **The same dish, configured two ways, is two lines on the order sheet** — at
  its own price, and read out at the counter with what you asked for
  ("2× Iskender with Mild chilli, Garlic yogurt"). Shared group orders carry
  the configuration too; links sent before this still work.
- **A filtered list now says so, and hands you the way out.** When an area or
  cuisine filter is on, it appears as a chip beside the place count — "Malaysian
  ✕" — and one tap clears it and restores the full list. It matters most when
  you arrive from a venue's subheading link: the list is narrowed without you
  having touched anything on that screen, and the only undo used to be a
  dropdown at the far end of the page.
- **A venue's cuisines and suburb are now links.** "Asian · Malaysian ·
  Noodles — Johnsonville" under a venue's name used to be a label; tap any
  part of it and you land on the full list filtered to it — every Malaysian
  place, or everything in Johnsonville — with the dropdown up top set to
  match, so it's obvious why the list is short and one tap to widen again.
  The address bar carries the filter (`?cuisine=Malaysian`), so a filtered
  list is a link you can share or bookmark.

### Changed
- **The restaurant cards are quieter.** "Dine-in, Takeaway" is gone — nearly
  every place offered both, so it separated almost nothing, and service is
  still a filter and now a search term. The open/closed badge moved up beside
  the suburb, with its traffic-light dot: green open, amber closing or opening
  soon, and **red for closed** (it used to be grey, the one state that didn't
  signal itself). Cuisine and the per-person estimate stay. **For a place with
  several branches the card now names the branch it's actually describing** —
  so the hours can no longer be captioned with another branch's suburb.
- **A place without a menu is no longer a dead end.** All 23 "Menu coming
  soon" venues now open, because we hold real detail for every one of them —
  address, map handoff, phone or hours. **15 of them now show whether they're
  open right now** ("Closed · opens 5pm") on the home screen, which they never
  did before. A venue we hold nothing but a name for still doesn't link.
- **The venue page stops saying the same thing twice.** The standing "Read in
  store, 15 Aug 2026" line is gone — the ⓘ beside the venue name already gives <!-- datescan:allow: quoted UI copy — the line the venue page used to print, not a stamp -->
  that date, plus what was checked and how.

### Fixed
- **A new version of the site can no longer fail to reach installed phones.**
  Changing a file under `site/` without bumping the matching version constant
  made the service worker skip rebuilding that cache — so phones that already
  had the site kept serving the old one, indefinitely, with no error anywhere.
  It happened on 2026-08-16 and reached a real phone. Now caught in CI
  (`tools/check_versions.py`), with its own test proving the check still fires.
- **The rate-age line under the currency picker stops crowding it.** The note
  sat hard against the dropdown, close enough to touch its highlight the moment
  the control was used — which is exactly when you're looking at both.
- **The "something's wrong" flag on a dish is visible.** It was rendering at
  two-thirds the size of the ♥ next to it *and* dimmed to 75% — two reductions
  stacked on one control, in a box that gave no hint anything was there. It now
  sits in the same size family as the ♥ (86% of it, since a solid ⚑ reads
  heavier than an outline ♡) at full strength, in a matching 52 px box. It's
  still the secondary action, but signalled by colour alone rather than three
  ways at once.
- **The allergen ⓘ in Settings is legible again.** Its halo was a filled block
  the size of the 44 px tap target sitting off-centre beside a small glyph — it
  is now a circle around the glyph itself, and the tap target is unchanged. The
  note it opens no longer runs past the edge of the settings dialog and get
  clipped: inside Settings it sits in the flow and pushes the chips down. Its
  wording is plainer and shorter, with the two things that must not be misread
  in bold — **ask the place if you have an allergy**, and **no tag means we
  don't know, not that it's safe**.
- **The order number sits after the dish name**, not before it. Leading with
  the code made every row start on a number, so the eye had to step over it to
  reach the dish — and a screen reader read "#1 Wonton Soup" instead of
  "Wonton Soup #1".
- **The opening-hours badge stops repeating itself.** "Opens soon · opens in
  14 min" is now just **"Opens in 14 min"**, and "Closing soon · closes in
  12 min" is **"Closes in 12 min"** — the number is the useful half, and the
  amber dot already says "soon". Further out, where the two halves genuinely
  differ, both stay: "Closed · opens Tue 11am".
- **The update prompt sounds like a food app.** "A newer version of Faves is
  ready" → **"Get it while it's hot! Update for the latest menus and prices."**
- **The search hints hold longer, and cross-fade instead of snapping.** They
  changed every 4 seconds, which read as restless — a hint is a whole sentence
  and needs to survive a glance. Now roughly 7 seconds, with the placeholder
  fading out, swapping under cover and fading back in. Still frozen the moment
  you focus or type, and still no rotation at all under *reduce motion*.
- **About → Version reads in the right order.** "What this page is currently
  running." sat *underneath* the version numbers, where it read as a stray
  caption; it now sits under the **Version** heading and above them, at body
  size — heading, then prose, then detail, the order the rest of the dialog
  already used.

### Added
- **Search finds far more than a name.** The one box on the home screen now
  also matches a venue's **address, city, service** (`takeaway`, `dine in`) and
  **phone number** — typed however you punctuate it — and a dish by the **diet**
  it satisfies, so "vegan" finds what the data stores as `vg`. A small set of
  phrases people actually type is mapped onto what the data calls things:
  "plant based", "coeliac", "eat in", "takeout". Deliberately *not* mapped:
  anything that would assert an allergen is **absent** — Faves records what a
  shop claims, never that something is free of an allergen we simply did not
  see.
- **The search box tells you what it can find.** Its placeholder cycles through
  examples — a dish, a place, an ingredient, a diet, a cuisine, a street, a
  service, a phone number — because a box that says "Search…" teaches nothing.
  It stops the moment you focus or type, and never starts at all under
  *reduce motion*.
- **Seven more places from the Cuba St guidebook** — Golding's Free Dive,
  Dragonfly, Dirty Little Secret, Garage Project Leeds Street, Abrakebabra,
  Wellington Sourdough and Hotel Bristol. Findable by name and on the map;
  menus to come.
- **A menu can be written in another language.** A dish can carry its name and
  description in as many languages as the record holds — so the heading reads in
  yours while the script from the wall sits just beneath it, ready to point at.
  Search finds a dish by any of its spellings. Every rendering is tagged for
  screen readers (WCAG 2.2 AA 3.1.2), which is why the feature is built this way
  rather than as plain text. No place uses it yet; the groundwork is in. (ADR 0044)
- **A place now keeps its own clock and its own currency.** "Open now" is worked
  out on the *place's* clock — so a venue in London reads correctly whether
  you're looking it up from Wellington or from down its own street — and prices
  show in the currency its own menu uses (`£8.95`, `¥900`), with the ⓘ beside
  them naming it. An order that spans two countries shows a total per currency
  rather than an unpayable sum. A "summer menu" now follows the hemisphere the
  place is actually in. Nothing changes for the places already listed. (ADR 0043)

### Fixed
- **The home screen was quietly serving its no-JavaScript fallback.** A missing
  import took `app.js` down on load, so the list of places rendered without
  filters, "Pick for us", the shuffle or any live open/closed badge — and looked
  almost normal while doing it. Fixed, and `tools/boot_check.mjs` now fails the
  build if any screen stops running its own JavaScript.

### Changed
- **A chain no longer wears a suburb in its name.** BurgerFuel, Hell Pizza,
  Noodle Canteen, Pizza Hut and Sprig + Fern are national chains, so the suburb
  moved to where branches have always lived — the venue now reads **BurgerFuel**
  with a **Johnsonville** branch, ready for the next one. ("Takeaway @ Churton"
  and "Khandallah Trading Company" keep theirs: there the place name really does
  contain the place.) Links you shared before the change still open the right
  venue, and your hearts, ratings and order lines followed it.
- **Settings is six groups instead of eight.** Language and units are one
  question — how the app talks to you — and distance and the maps app are the
  other: how it gets you to a place. Each half keeps its own sub-heading, and
  the index now leads with who's using Faves.
- **About no longer claims a single currency for the whole site**, because
  there isn't one: it states the rule, and each menu names its own. It gained a
  matching note about whose clock the opening hours are on. (ADR 0043)
- **Faves is no longer a Wellington app.** The title, the install name, the
  About panel, the share text and the te reo subtitle dropped the city: the
  collection is scoped to what we like, not to where it is, so a place loved
  anywhere in the world can join it. Venues keep their real areas and
  addresses — only the framing changed. (ADR 0042)

### Added
- **A dish now tells you what we haven't been able to check.** Where a price
  couldn't be read off a label, or a jar's ingredients aren't certain, the dish
  carries a small **?** you can tap — it says what's missing and what would fix
  it. And the price itself now distinguishes the two kinds of blank: **?** means
  *we don't know it*, while **—** keeps meaning *the shop prices it on the day*
  (market fish and the like). Deliberately kept out of the allergen chips, which
  stay for warnings about the food itself. (ADR 0041)
- **Drinks are on the menu now** — the full lists for **The Borough** (81) and the
  **Southern Cross** (85): taps, bottles and cans, wine by the glass and the
  bottle, cocktails, coffee and the soft drinks. Beers carry a gluten warning,
  and where a tap lists a bigger pour without saying what size it is, the menu
  says so rather than guessing. **1841 doesn't publish a drinks list at all**, so
  it has none. Both pubs keep their **$$** price band — left to itself the
  arithmetic would have called them as cheap as a takeaway, because most drinks
  cost less than most mains.
- **Three pubs join the list** — **1841 Bar & Restaurant** in Johnsonville,
  **The Borough** in Tawa and the **Southern Cross** in Te Aro, with full menus:
  164 dishes between them, plus hours, phones and directions. The Borough's
  **Burger Wellington** entry, The Aegean Melt, is in for its run and will drop
  off the menu by itself once the festival ends on 23 Aug. 1841's prices come <!-- datescan:allow: pre-existing published entry; '1841' here is the venue's name, not a year -->
  from the venue's own menu PDF and are dated **March 2025** in the data — the
  most recent reading anyone has published, and old enough to be worth checking
  at the counter.
- **Pandan Asian Cuisine** — 90 dishes across Malaysian, Indian and Asian menus,
  read from the restaurant's own online ordering. **Both branches** are listed —
  Melling in Lower Hutt and Press Hall on Willis Street — sharing the one menu,
  so whichever is nearer is the one you get directions to.
- **The three new Johnsonville places now have addresses, hours and phone
  numbers**, so they show up in "Open now" and sort properly by distance.
- **Three new Johnsonville places** — **Noodle Canteen**, **The Ramen Shop** and
  **BurgerFuel** — and **Wellington Kebab Grill** goes from "menu coming soon" to
  its full board: 75 items across kebabs, iskender, shawarmama boxes and the rest.
  All read in the shops on 15 Aug 2026. <!-- datescan:allow: quoted content date — the day the menus were read, as the site prints it -->
- **You can now see, at a glance, whether to trust what you're reading.** The
  little icon beside a restaurant's name used to appear only when something was
  wrong. Now it's always there and tells you which way it went: a blue ⓘ for
  "menu and prices checked in store on 15 Aug 2026", an amber ⚠ when the menu <!-- datescan:allow: quoted UI copy — the date as the menu screen prints it -->
  needs a refresh and why. Where we've also checked the phone number, address and
  opening hours, it says so — and where we haven't, it stays quiet about them
  rather than implying otherwise. (ADR 0037)
- **Prices are stated as New Zealand dollars.** In the same icon, and under
  **Prices** in About. Not tacked onto every price — just somewhere obvious if
  you ever wonder.

### Changed
- **Thai Tara Express has repriced, and you can see both prices.** Its new menu
  card is dearer across the board (pad thai $14.50 → $21.50), and it now closes
  between lunch and dinner. Nine dishes have gone and several were renamed; none
  of the old records were thrown away, so the price history is intact.
- **The "needs a refresh" warning now means something.** It used to appear on
  almost every place, because it fired whenever nobody had recorded a check —
  so it was easy to stop seeing. Now it asks *who told us*: if the prices came
  from the place itself (someone in the shop, its printed menu, its own site, or
  a phone call) and we read them within the last year, there's no warning. If <!-- datescan:allow: a rolling window (VERIFY_MAX_AGE_MONTHS = 12), not a dated claim — the caveat is computed against the reader's own now -->
  they came from a delivery app or someone else's listing, the warning stays and
  now says so — "These prices came from a delivery app, not the place itself" —
  because delivery prices are often marked up. And a check that's aged out says
  that instead. TJ Katsu and Sushi Bi now carry the dates we actually read them
  on. (ADR 0036)

### Added
- **Cook mode.** Open a recipe, tap **Cook mode**, and the method takes over the
  whole screen one step at a time — big type you can read from across the bench,
  a "Step 3 of 9" counter, and Back/Next buttons sized for floury thumbs (arrow
  keys work too). **Your screen stays on while it's open**, so a glance at step 5
  no longer starts with drying your hands, and the phone goes back to normal the
  moment you close it. Ingredients are one tap away inside cook mode and put you
  back on the step you were on. On phones too old for the screen-awake feature
  (iOS before 16.4) everything else works exactly the same, quietly.
- **A menu now says *how* we checked it, not just when.** The date under a
  restaurant's name reads "Read in store, 7 Aug 2026" or "Read from a paper <!-- datescan:allow: quotes the string the app renders to a reader; the UI's human date format is a product choice, not a dating slip -->
  menu, 8 Aug 2026" — because someone standing at the counter and a listing <!-- datescan:allow: quotes the string the app renders to a reader; the UI's human date format is a product choice, not a dating slip -->
  copied off a website are not the same evidence, and they used to look
  identical. Six sources are recognised: in store, a paper menu, the venue's
  own site, a phone call, a delivery app, or a third-party listing.
- **Faves now notices new versions by itself.** The app checks for an update
  whenever you come back to it (at most once every few minutes, so it isn't
  chewing through your data), and when there's a newer version it says so with
  a small "A newer version of Faves is ready" banner. Tap Refresh and you're on
  it; tap Not now and it waits — you'll get it next time you open Faves fresh.
  It will never reload the page under you mid-order. Previously the only way to
  pick up new menus was to force-quit the app and open it again.
- **Settings → Refresh & reset → "Refresh menus and app"** — the escape
  hatch for when something still looks stale. It throws away the offline copy
  of the menus and app code and downloads the lot again. Your favourites,
  ratings, settings, profiles and order tally aren't touched, and it won't
  run when you're offline (clearing the copy with no connection would leave
  you with no menus at all).
- **Miles and °F, if that's what you read in** — a new Units setting switches
  every distance on screen between kilometres and miles, and swaps the oven
  temperatures in the Cook at Home recipes between °C and °F. Metric stays the
  default. It's a display choice only: nothing you've saved is converted, so
  switching back and forth can't drift your settings, and it's per person, so
  one phone can suit two readers. Recipe quantities (cups, grams, litres) are
  still to come.
- **Tell us what's wrong or missing.** Spotted a price that's moved, a dish
  that's gone, or an allergen we haven't tagged? There's now a small ⚑ on every
  dish and at the foot of each venue's contact card, plus "Suggest or report" in
  the ⋯ menu for a place we're missing or a bug in the app. Because you raise it
  from the dish itself, the message writes itself — it already names the venue,
  the dish, the price we're showing you and when we last checked the menu — so
  nothing has to be explained twice. Add a note if you like, then send it
  straight from the share sheet or copy it into a message. It all works in
  flight mode, and if your phone won't do either the message stays on screen for
  you to copy. **A report is a suggestion, never a change**: nothing you send
  edits a menu, a price or an allergen tag — a person checks it first. Send it
  to whoever shared Faves with you; Faves has no address book of its own.
  (ADR 0028)
- **You can bring your data back in.** Settings → Your data now opens a file you
  downloaded from Faves — on this phone or another one — and shows you what's in
  it before anything changes: who's in the file, how many favourites and
  ratings, and when it was saved. Adding is the normal path and never deletes
  anything; replacing everything is a separate button with its own confirm that
  names the people it's about to remove. Two things it will not decide for you:
  if a file has someone with the same name as a person on this device, it asks
  whether that's the same person rather than guessing, and if their food
  preferences differ it shows both sets side by side and waits — allergen flags
  decide which warnings shout on a menu, so nothing changes there unless you say
  so. (ADR 0030)
- **Transfer your picks to your other device.** Settings → Your data makes a
  link — copy it, send it through the share sheet, or scan the QR code — that
  carries the person browsing (their favourites, ratings and preferences) to
  your other phone or tablet. Opening it there asks the same questions before
  merging. It's a one-off copy, not a sync: change something afterwards and the
  two won't follow each other. Nothing is sent to a server — the picks ride in
  the part of the link your browser never transmits. Big collections make a long
  link that's fine to copy but too much for a QR code, and Faves says so rather
  than showing you a broken one. (ADR 0030)
- **McDonald's now shows up in "what's close"** — four of its five branches
  (Lambton Quay, Bunny Street, Johnsonville, Porirua) gained coordinates, so
  they sort by distance like every other venue and the contact card lists the
  two branches **nearest you** instead of the first two we happened to type in.
  Courtenay Place still has no pin: the map data doesn't hold that street
  number, and we'd rather show no pin than a guessed one, so it opens by
  address search as before.
- **A security contact at `/.well-known/security.txt`** — the standard place a
  researcher looks before reporting a problem. It points at GitHub security
  advisories, which is why it waited for the repo to go public: while the repo
  was private that URL returned a 404, and a dead contact is worse than none.
- **About now shows which version you're on** — the app and the menu data
  separately, since they update independently. The numbers are read from what
  your device has actually stored offline, not from what the code claims, so a
  phone running a stale copy shows the stale stamp — which is the useful answer
  when you're wondering whether you've got the new menus.
- **About's version stamp now matches what's actually on screen.** It used to
  be able to show a newer version than the page you were looking at, in the
  gap between a background update arriving and you tapping Refresh. Now it
  asks the running app directly, and adds a separate "an update is ready"
  line when one is waiting for your tap.

### Fixed
- **The order sheet and share sheet titles no longer render in small caps.**
  `.order-head` was defined twice in `app.css` — once as the order/share sheet's
  header bar, once as the menu screen's small uppercase "Order online" label —
  and the later rule won, so sheet titles picked up the label's uppercase,
  shrunk styling. The menu label is now `.order-block-head`; the sheet header
  keeps `.order-head` for the order, share, receive and transfer sheets.

### Changed
- **One word for one thing: everywhere you eat is a "place".** The app used to
  call the same thing a place, a venue, a restaurant or a spot depending on
  which screen you were on — it's a **place** now, throughout. One of a
  place's locations is still a **branch**, because that really is a different
  thing, and Settings → Distance now says so out loud: "Hide places further
  than" (which places you see at all) sits above "Show a place's branches
  within" (how many McDonald's show on one contact card). They used to read
  like two dials for the same job. The te reo Māori labels moved in step.
  (ADR 0035)
- **Settings → "Your data" is now two rows.** Its one-line summary had grown
  to naming five actions (export, import, transfer, refresh, reset) as each
  landed. Export/import/transfer — moving your saved picks in, out or across
  devices — stay under "Your data"; the app-cache refresh and the preferences
  reset move to a new "Refresh & reset" row. Both panels open, confirm and
  work exactly as before; nothing moved lost its confirmation step. (ADR 0033)
- **Chocolate Self-Saucing Pudding is a single mixture again** — it had been
  written up doubled (serves 12, 70 minutes). Now serves 6 and bakes for 35, in
  a 1.5–2 L dish. It still doubles well for a crowd.
- **Allergen warnings now cover the whole menu, not just what venues bothered
  to write down.** Menus almost never mention wheat, dairy, egg or soy, so the
  allergen filter was close to useless for anyone avoiding them — 45 gluten
  tags across a thousand dishes. Faves now works the allergen out from the dish
  itself wherever that's near-certain: a schnitzel means wheat, a latte means
  dairy, satay means peanuts, tempura means both wheat and egg. **542 warnings
  added.** We flag generously on purpose, and the note in Settings says plainly
  that most tags are now ours rather than the venue's. Two things haven't
  changed: no tag still means *not stated* — never "free of it" — and Faves
  will never mark a dish gluten free or dairy free by guesswork, only the
  reverse. (ADR 0025)
- **Clearer section headings on Takeaway @ Churton's menu.** "Curry on Steamed
  Rice with Vegetables" is now simply "Curry on Rice", "Black Bean Sauce with
  Vegetable on Rice" is "Black Bean Dishes", and so on — with what you actually
  get moved into each dish's description, so nothing is lost.

### Fixed
- **Changing a setting on a menu no longer wipes what you were doing.** Flipping
  an allergen preference, or switching to another person, rebuilds the whole
  menu on purpose — that is how the ⚠ warnings re-apply without ever going
  stale — but it used to take your search, your dietary chips and your place on
  the page with it. All three now come back: the search box keeps its text and
  its results, chips you tapped stay tapped, and you land where you were rather
  than at the top. A dietary preference you actually changed still wins over a
  chip you'd toggled by hand, which is the point of changing it. The safety
  re-apply itself is untouched.
- **The "← All restaurants" back-link on a menu page no longer sits indented
  past the rest of the page.** Its top bar is already inset by the page wrapper,
  and the link added the same inset again — so the back-link and the ⋯ button
  both sat 32 px from the edge while every other element sat at 16 px. Measured
  at 390 px before and after; both now line up with the page.
- **Satay dishes now carry a peanut warning, everywhere.** Satay sauce is
  peanut sauce, but only the venues whose menus happened to print the words
  "peanut sauce" were flagged — so a peanut-allergic reader browsing R & S
  Satay Noodle House saw no warning on a single satay dish. All 22 now warn.
- **A hundred missing shellfish warnings added**, across eight venues. The
  same menu could flag Battered Mussel and say nothing about Prawn Cutlet.
  Every prawn, shrimp, squid, scallop, mussel, oyster and crab dish is now
  flagged — including **oyster sauce**, which is a real and easily missed
  shellfish exposure in stir-fries and claypot dishes.
  The allergen note in Settings now says plainly where tags come from: mostly
  what the venue stated, plus a few we add where the dish name makes it
  near-certain. As ever, no tag still means *not stated* — never "free of it".
  (ADR 0024)

### Changed
- **Settings is now a short list you drill into, instead of one long scroll.**
  Six topics — Food preferences, Distance, Maps app, Language, Who's using
  Faves?, Your data — each one a row that opens its own screen, and each row
  showing what it's currently set to ("Gluten free · 3 allergens flagged",
  "Hide places past 25 km"). On a phone the whole list now fits without
  scrolling; before, the allergen chips, both distance dials and the reset sat
  below the fold with nothing to say they were there, and only one of the eight
  allergens showed until you tapped "Show all". All eight are visible at once
  now. Whoever is browsing stays switchable in one tap at the top of the list.
  "Reset to defaults" moved in beside "Download my data" and asks before it
  clears anything, naming the person and saying what it leaves alone.

### Added
- **Faves now remembers when.** Every price, dish, menu and venue can carry its
  own dates, so the data can answer questions it simply couldn't before: what a
  dish used to cost, when a place joined Faves, whether it's shut for a refit or
  gone for good, and which dishes are only on the summer menu. **Choosing dinner
  looks exactly as it did** — the app resolves everything to "today" before it
  draws a single pixel, so you see tonight's menu at tonight's prices and <!-- datescan:allow: product vocabulary — "tonight's menu" is the question this app answers, not a dated claim -->
  nothing else. The one visible addition: a venue that's temporarily or
  permanently closed now says so on its card and at the top of its menu, and
  drops out of "Pick for us" — a stale price costs a dollar, but a closed venue
  costs a trip across town.
- **Takeaway @ Churton's 2019 prices, recovered.** The record was refreshed from
  the current printed menu earlier today, which meant seven years of prices were
  about to be lost. They were recovered from the repo's own history: 174 dishes
  now carry both their 2019 and their 2026 price (Wonton Soup $10.50 → $17.50 —
  a median rise of 50% across the menu). Five dishes the refresh removed are
  back in the record too, marked as no longer on the menu rather than deleted.
  Nothing about this shows on screen yet; it's the groundwork for showing how
  prices have moved.
- **Three more places: Sushi Bi, TJ Katsu and Subway.** Sushi Bi (37 pieces
  and platters, three CBD stores) and TJ Katsu (23 dishes, seven branches
  including the airport) both arrive with full menus taken from each venue's
  own site; Subway lands as a "menu coming soon" card with five branches —
  Johnsonville, Tawa, Karori, Courtenay Place and Mulgrave Street. Subway's
  hours and phone numbers are left blank on purpose: every source for them is
  a third-party directory, and they contradict each other.
- **Download your data.** Settings → "Your data" saves everything you've put
  into Faves — every profile's favourites, ratings and preferences, plus the
  shared order tally — as one dated JSON file you can keep. It covers everyone
  on the device, not just whoever is active, and it works offline. Your last
  "Near me" location is deliberately left out, and the file says so.
- **Gold Lining's full menu** (the cafe in the BNZ building), transcribed from
  the printed brunch and drink cards plus the cabinet, bakery and slice
  displays: 106 items across brunch, add-ons, soup of the day, four cabinet
  sections, the full coffee and iced-drink list, and Huskee keep cups. Two
  items show as "varies" rather than a made-up price — the Falafel Wrap and
  the Bliss Balls, whose price cards weren't readable in the cabinet.
- **The full current menu for Takeaway @ Churton**, transcribed from the
  printed menu and replacing prices that dated from 2019. 184 items, now
  including the shop's own order numbers so you can read an order down the
  phone by number.
- **A security policy and a public-facing README.** `SECURITY.md` says how to
  report a vulnerability (privately, through GitHub security advisories) and
  is specific about what is and isn't in scope for a site with no backend, no
  accounts and no third-party code. The README now opens by explaining what
  Faves is to someone who has never seen it, and carries licence, contributing
  and security sections. Groundwork for making the source repository public.

### Fixed
- **Menus work offline again.** One of the menu screen's modules was never
  added to the offline precache list when it shipped, so opening a menu in
  flight mode could fail outright. Every shipped module is now precached, and
  a test checks the list against the source directory so one can't be missed
  again.
- **Switching who's using Faves now updates a still-loading menu correctly.**
  Previously, switching profile while a menu page was mid-load could leave the
  first paint showing the previous person's allergen highlights (the header
  already named the new person). The re-point of allergen/dietary prefs now
  happens the instant the switch is tapped, so the menu always renders the
  active person's safety settings.
- **Recipe pages now react to an allergen/dietary change made in another tab.**
  A recipe's ⚠ allergen tags used to ignore a preference change made elsewhere
  until reload; they now re-apply live, matching the menu and home screens.

### Changed
- **Ratings are now 1–5 stars on a tap-or-drag slider.** The old 1–3 three-star
  control read ambiguously and crowded the row. Rate by tapping a star or
  dragging across the scale (or arrow keys); the rating now sits under the
  dish/venue name, clear of the ♥. (ADR 0019)

### Added
- **Settings is now reachable from a menu page too** (the ⋯ menu), not just the
  home screen. Changing your allergen/dietary preferences — or switching who's
  using Faves — now updates the open menu **live**: the ⚠ allergen highlights and
  the dietary dimming re-apply immediately, so a menu never shows another
  person's (or a stale) safety settings.
- **A travel-time hint next to the pickup address** on a menu page: "~15 min
  walk" when you're close, "~8 min drive" when you're further out — it picks the
  mode by distance (crossover at 2 km). A rough in-app "~" estimate off your
  Near-me location, no maps/routing call; only shows once Near-me knows where you
  are. (ADR 0021)
- **The app ⋯ menu is now on restaurant pages too** (Favourites, Share, About),
  not just the home screen — one tap from any menu. It scrolls away with the
  page like on home.
- **Multi-location venues show just your nearest branches.** A big chain (e.g.
  McDonald's) no longer floods the page with every address — it shows the two
  nearest (within your distance preference), with a "Show all branches" tap for
  the rest.
- **McDonald's added** as a multi-branch listing (Courtenay Place, Lambton
  Quay, Bunny Street, Johnsonville, Porirua) using the multi-location feature —
  real addresses and phones, and a menu of the enduring items. Prices show as
  "varies" (they differ by store); photos and per-store detail still to come.
- **Choose which maps app opens on an address.** Settings → **Maps app** lets
  you pick Apple Maps, Google Maps, Waze, or "Match my device" (the default,
  which keeps today's behaviour). The web can't read your phone's default maps
  app, so this is how you override it. (ADR 0018)

### Changed
- **Settings → Distance dial relabelled: "Show branches within".** The dial
  used to be described as a favourites ranking boost, but that ranking use
  went inert once home ordering became pure distance — it's since been
  repurposed as the cutoff for how close a chain's branches (e.g.
  McDonald's) must be to show on the contact card. The label and help text
  now describe what it actually does; the stored setting is unchanged, so
  no one's saved value resets.

### Fixed
- **The desktop menu's info column now scrolls with the page** instead of
  sticking in place — a long branch list (e.g. McDonald's) was getting its
  bottom cut off as the menu scrolled past it. Trade-off: the contact card no
  longer stays pinned for short single-location asides either.
- **Searching for a dish now jumps straight to it.** Picking a dish from the
  app-wide search took you to the right menu but left you at the top — you had
  to reload to land on the dish. It now smooth-scrolls to the dish on arrival
  (instant if you prefer reduced motion).
- **"Favourites" in the ⋯ menu stays readable on hover.** When the Favourites
  view was open, hovering or tapping its menu row washed the text out to
  near-invisible; it now keeps its contrast (both light and dark mode).
- **Settings profile panels no longer crowd their edges.** The add/rename and
  delete-confirm boxes used a full-pill corner radius that squeezed the text
  and buttons against the sides; they now use the standard card radius.

### Changed
- **Bigger, better-placed "back to top" button.** The floating back-to-top
  control was under-sized against the roomy tablet/desktop layout; it's now
  larger, and on a wide screen it sits beside the list/menu instead of off in
  the far corner where it was easy to miss.
- **Tapping an address opens the map at the right place again.** Tapping a
  venue's address now drops a **pin** on the map at its street address (rather
  than starting driving directions), and it points at the exact spot — some
  venues were landing a street over. Start directions from the pin if you want
  them; the "~N min drive" glance on the Near-me list is unchanged.
- **"Nearest first" is now strictly nearest.** When you sort by distance, the
  closest place is always on top — a hearted favourite still shows its ♥ but no
  longer jumps ahead of somewhere nearer. (Favourites still float up in the
  default list, where there's no distance to sort by.)
- **Menu edits no longer re-download the whole app.** The offline cache
  is now split in two — the app itself and the menu data have separate
  versions — so when a menu changes your phone fetches just the updated
  menus, not the entire app again. Nothing changes for you day to day;
  updates are simply smaller and quicker on mobile data. (Everything
  still works fully offline after the first visit.)

### Added
- **Pick along a route** — heading somewhere and want dinner on the way?
  Tap **Along a route** (next to Near me), choose where you're heading —
  a suburb or one of the places on the list — and Faves re-sorts by how
  little each venue takes you out of your way ("↩ +1.2 km detour", or
  "On your way"). Each card gets a **🧭 Route via maps** button that
  opens your maps app routed *through* that venue to your destination
  (on Android/desktop it's a real three-stop route; Apple Maps routes to
  the venue). The detour figure is a straight-line estimate — the maps
  handoff gives the true road route. Works fully offline: no maps
  service, no address typed or stored.
- **Rate your favourites** — you can now give any venue or dish your own
  personal ★ rating (1–3) on its menu. Your ratings stay on your device,
  per person (they follow your profile, like your hearts), and are never
  shared or averaged with anyone — no public or crowd ratings. Menus can
  also carry *our* curated "Our rating" mark, shown distinctly from your
  own; that's added by us in the site data (none set yet).
- **Profiles for a shared phone** — several people can each keep their
  own favourites and food preferences on one device. A "who's using
  Faves?" switcher in Settings lets you add someone (first name only),
  rename, or delete a profile; switching re-applies that person's hearts
  and — importantly — their own dietary/allergen filter, so nobody
  browses under someone else's allergy settings. Everything stays on the
  device, nothing is sent anywhere, and no one else can see it. Your
  existing favourites and settings become the first profile automatically.
  (No accounts, no cross-device sync — that would be a separate app.)
- **Drive time to a venue** — tapping a restaurant's address now opens
  your maps app with **driving directions** from where you are (not just
  a pin), so it shows the real, live drive time. In "Near me" mode each
  card also carries a rough "~N min drive" hint at a glance (an
  approximate straight-line estimate — the maps app has the real figure).
- **Opening hours for 15 more venues** — every restaurant now shows
  live open/closed status. Hours researched online (venue sites where
  they exist, aggregators otherwise); confirmation folds into the
  owner's general menu/details verification pass.
- **Restaurants with multiple branches** — a venue can now list several
  branches that share one menu but each have their own address, hours,
  phone and map pin. "Near me", the drive-time hint and the open/closed
  badge all use the branch nearest you; the menu screen lists every
  branch, nearest first, each with its own directions link and hours.

### Fixed
- **Te reo mode no longer mispronounces English for screen-reader users** —
  switching the app to Te Reo Māori used to mark the whole page as Māori, so a
  screen reader read the (deliberately English) menu, venue, and allergen text
  with Māori pronunciation. Now only the chrome actually shown in te reo is
  marked as Māori; everything else stays English, as it reads.
- **"Nearest first" now really puts the nearest first** — it was floating
  open (and favourited) venues above closer ones, so a 10 km place could
  sit above a 2.5 km one. With "Nearest first" on, distance now leads;
  whether a place is open still shows as a badge and has its own "Open
  now" filter. (The distances were always compared as numbers, not text.)

### Changed
- **Cook at Home sits top-right** on wider layouts — on the two-column
  grid the recipes card now takes the top-right cell so the first
  restaurant gets the prime top-left slot; on phones it stays anchored
  at the top as before.

## [1.0.0] — 2026-07-12 · launch

Live at <https://lets-eat.myspot.nz>, installed on the owner's iPhone,
and the link shared with family — launch day. Everything below shipped
between first commit and today.

### Added
- **The site is live.** Faves now publishes on Cloudflare Pages: every
  push to `main` deploys to <https://faves.pages.dev>, with
  <https://lets-eat.myspot.nz> attached as the real address.
- **Send your picks to the orderer**: when a few people are ordering from
  one place, each can build their own picks on their own phone, then tap
  **Send to the orderer** on the order sheet. It hands the order to the OS
  share sheet (AirDrop, Messages) — or a copied link — and opening it on the
  host's phone asks "Add Alex's 6 items?" before merging them into the running
  order, grouped by venue. Nothing is sent to a server: the picks ride inside
  the link's `#fragment`, which browsers never transmit. A garbled link just
  says "that link didn't work — ask them to resend". No pairing, no install,
  no account.
- **Scan-to-send QR fallback**: the send dialog now offers **Show QR code** — a
  QR of the order link rendered on the spot, so the orderer can point a camera
  at it when AirDrop or a copied link isn't the right path (two phones, one not
  Apple, no shared network). It's drawn by a tiny built-in encoder — no library,
  no network, no service — and stays dark-on-light so it scans in dark mode too.
- **Share your favourites**: the Favourites view gains a **Share these** button
  that sends your whole shortlist — places and dishes — the same way an order
  goes out (AirDrop, Messages, a copied link, or a QR to scan). Whoever opens it
  gets "Add Alex's 5 favourites?" and can save the ones they like into their own
  favourites; recipe favourites keep linking to the recipe, not a dead end. Same
  no-server, fragment-only design as order sharing.
- **Te reo Māori UI toggle**: a language switch in Settings (English / Te Reo
  Māori) that puts the app's chrome — buttons, labels, headings — into te reo,
  with correct tohutō. The menu content itself (dish names, descriptions,
  places) stays as the venues wrote it. Your choice stays on your device. This
  first pass covers the home screen and shared dialogs; a second pass the
  same day extended it to the menu and recipe screens (contact and ordering
  labels, picks, search, recipe headings). Allergen warnings and other
  safety text stay in English for now — deliberately, until the wording gets
  a reo review before launch.
- **Heart a place from the home screen**: the ♥ favourite toggle now sits on
  every browse card, so you can save the usual without opening its menu. It
  stays in sync with the heart on the menu screen and in your Favourites view.
- **"Pick for us" favours the usual**: the shuffle now leans toward the places
  you've hearted (a favourite counts a little more in the draw) — without ever
  excluding the rest, so the roll is still a surprise.
- **Personal food preferences**: set your **dietary needs** (vegetarian,
  vegan, gluten-free, dairy-free) and the **allergens to flag** once in
  Settings, and every menu applies them — your dietary chips come
  pre-selected, and a flagged allergen's ⚠ warning is made to shout with a
  warning rail down the dish. It stays on your device. Framed honestly:
  always confirm for allergies — we only show what venues told us, and no
  tag means "not stated", not "free of it". A highlight, not a guarantee.
- **More allergen tags available**: the menu vocabulary now also covers
  **egg, dairy, gluten, soy and sesame** (alongside nuts, peanuts and
  shellfish), each rendering as the same prominent ⚠ warning. These only
  appear where a venue or menu states them — "no tag = not stated" — so
  they'll fill in as menus are confirmed.
- **Published SBOM** (provenance): a CycloneDX Software Bill of Materials at
  `/.well-known/sbom.json` makes the "no third-party components" promise
  *checkable* — its dependency list is empty by construction, and CI fails if
  the committed file ever drifts from the shipped tree. Invisible to users;
  it's for anyone auditing what the site ships.
- **Dish order-numbers**: where a place takes orders by number ("two number
  14s, thanks"), the menu now shows that number as a small muted **#code
  badge** beside the dish — distinct from its name — and you can **search by
  the number** to find the dish. KC Cafe's board numbers (previously baked
  into the dish names) now render this way.
- **Two-column menu on tablet and desktop**: when there's room, the menu sits
  on the left and a **sticky info column** (call/pickup, hours, and the
  Order-online buttons) rides alongside it on the right, so contact details
  stay in view while you scroll a long menu. The order links stack in that
  column. On a phone it's unchanged — everything stacks in one column.
- **"Cheap eats" filter** on the home screen: a 💸 toggle beside "Open now"
  narrows the list to the **$** places (the ones already chip-flagged cheap on
  their cards). Combines with every other filter, and **"Pick for us" inherits
  it** — flip it on and the shuffle only rolls cheap places.
- Typical price per person: each place with a menu now shows a small
  **$/$$/$$$ chip with a "~$Npp" estimate** (on the home card and the menu
  header), worked out from that venue's own listed prices — no external
  source. It's a ballpark ("estimated from the menu", and our prices are
  already flagged as needing an in-store refresh), handy for "cheap eats or
  a treat tonight?". <!-- datescan:allow: product vocabulary — the diner's own question, not a dated claim -->
- Two more places in the pizza department: **Hell Pizza Newlands** and
  **Pizza Hut Johnsonville**. Menus still to capture (they show as "Menu
  coming soon"), but they carry address, phone, hours and coordinates, so
  they rank by "open now" and distance like everywhere else.
- Page footer on the home screen: a short privacy note — no accounts, no
  tracking, no third-party scripts, your favourites, order and settings
  stay on your device — and a "Made by cakeIT" attribution.
- Smarter default order: the home list now floats the places you can
  actually order from *right now* to the top and sinks the rest — open
  (right up to closing time) and opening-within-the-hour venues lead;
  closed ones drop to the bottom. Your **favourites** lift within that
  order — a hearted venue, or one holding a dish you've hearted, is treated
  as ~10 km nearer rather than always winning, so a favourite 8 km away
  beats a place 2 km away but a favourite 30 km away doesn't (a *closed*
  favourite still stays below anywhere open — it lifts, it doesn't
  override). With "Near me" on, distance refines the rest and a venue too
  far to reach tonight (a favourite in another town) sinks below everything <!-- datescan:allow: product vocabulary — "too far to reach tonight" is a named setting, not a dated claim -->
  nearby. "Pick for us" draws from the available set too, so the dice won't
  land on somewhere closed or unreachable.
- Distance settings (⚙ on the home screen): tune how much nearer a
  favourite counts (default 10 km) and how far is "too far to reach
  tonight" (default 50 km), with live sliders. Saved on the device; they <!-- datescan:allow: product vocabulary — quotes the "too far to reach tonight" setting name, not a dated claim -->
  reshape the order the moment you change them.
- Hearted favourites: tap **♡** on any dish (restaurant menus *and* Cook at
  Home) or on a whole venue to save it. A **Favourites** toggle beside the
  home search opens a view that gathers everything you've saved — Places
  and Dishes — each linking straight there, with an inline heart to remove
  it. Kept on the device only (`localStorage`), like the order tally; works
  offline, no account.
- Order tally: as people call out what they want, tap **＋** on a dish to
  build one running order. A floating order button (on every screen) opens
  a list grouped by restaurant — each with a subtotal and a **Call** link
  — plus an estimated grand total (captioned "confirm at the till", since
  our prices need an in-store refresh). **Collect mode** ticks items off at
  pickup. Kept on the device only (`localStorage`) — no account, no
  backend, no payment; it still hands off to phone/website to actually
  order. Cook-at-Home recipes carry no stepper (that's for cooking, not an
  order).
- Global search on the home screen: one box finds a **place or a dish**
  by name (also matching area, cuisine and — for dishes — description and
  ingredients) across every venue and Cook at Home. Results group into
  "Places" and "Dishes"; a dish links straight to its row on the menu
  (or its full recipe page). Runs entirely over the already-loaded data,
  so it's offline and zero-dependency. While a query is live the browse
  cards, filters and shuffle step aside; clearing the box restores them.
- Full recipe pages: tapping a Cook at Home dish name opens its own
  focused, shareable page (`recipe.html?id=…&dish=…`) — ingredients,
  method, serves/time, photo, allergen/dietary tags and "goes well with"
  links to the other recipes. The inline quick-expand stays on the list.
- 11 more Wellington venues as stubs (facts web-researched + geocoded;
  menus to follow): Regal Chinese, Babaili Malatang, New Chapter, Gold
  Lining, Pizza Pomodoro, Gong Cha, Satay Kingdom Cafe, Rock Yard
  Vietnamese, Cozy Cake Shop, The Catch Sushi Bar, Kaffee Eis. Adds new
  areas (Pipitea, Wellington Central) and cuisines (bubble tea, gelato,
  hotpot, sushi, yum cha…) to the filters.
- "Open now" filter: a toggle in the home results head narrows the list
  to venues open right now (or closing soon), using the hours engine.
  Combines with the service/area/cuisine filters and the "Pick for us"
  shuffle; venues with unknown hours drop out (the honest reading of
  "open").
- Recommended pairings: a menu item can carry a `goesWith` list ("goes
  well with…") shown as deep-link chips to the paired dishes, in the same
  record or cross-record. Seeded on Cook-at-Home mains (e.g. Sticky Ribs
  → Creamy Mushrooms, Turkish Flatbread, Sticky Date Pudding). See ADR
  0007 (chosen over reorganising Cook-at-Home around meals).
- Dish & venue photos: schema + rendering are in place — an optional
  `image` (+ required `alt`) on a venue shows a card photo, and on a menu
  item a dish photo, both lazy-loaded with a reserved aspect box (no
  layout shift) and self-hosted (offline-safe). Rolls out per venue as
  the owner adds photos to `intake/`.
- Live opening-hours status: home cards and the menu screen now show
  "Open · until 9pm" / "Closing soon · closes in 30 min" / "Closed ·
  opens 5pm", computed in New Zealand time (not the viewer's clock) so
  it's right for a guest browsing from anywhere (hours are stored as
  venue-local time, never UTC — a fixed UTC instant would drift across
  NZ's daylight-saving switch; a viewer whose device isn't on NZ time
  sees an unobtrusive "NZ time" label rather than a misleading
  conversion). The menu screen also
  shows the week grouped into ranges with today highlighted, and
  lunch/dinner splits rendered inline ("12pm–3pm, 5pm–9pm"). Backed by a
  new machine-readable hours model and a pure engine (`site/js/hours.js`)
  with unit tests.
- "Near me" distance sort (roadmap Theme 2): a home-screen toggle that
  uses the device location (`navigator.geolocation`) + haversine to sort
  venues nearest-first, showing each one's distance ("1.2 km") on its
  card. No tile map, no map library, no external request — offline-safe
  and zero-dependency; declining the location permission just keeps the
  usual order. Pure logic in `site/js/distance.js` with unit tests.
- Native maps handoff (roadmap Theme 2): tapping a venue's address on the
  menu screen now opens the device's own maps app — Apple Maps on
  iOS/macOS, the default maps app via a `geo:` link on Android, Google
  Maps on desktop — at exact coordinates. Added `lat`/`lng` (WGS84) to
  every venue in the schema, geocoded from their addresses, with
  validation and unit tests (`site/js/geo.js`).
- "Pick for us" (Phase 4): a shuffle over the filtered set that lands on
  one place with a deep link; instant under reduced-motion.
- Offline PWA (Phase 5): service worker precaches the app shell and all
  menus; network-first data, cache-first shell, capped image cache.
- Share/SEO polish (Phase 6): Open Graph + Twitter card + canonical meta
  on both screens, and a 1200×630 share image.
- Development conventions adopted from the `ros`/`tiki` repos: decision
  records under `docs/decisions/`, an append-only `docs/SESSIONS.md`,
  `CONTRIBUTING.md`, and this changelog.
- JS unit tests for the pure filter logic (`node --test`), run in CI
  alongside menu-data validation.
- Zero-dependency guard (`tools/check_no_deps.py`, a CI job) enforcing
  the no-third-party-components invariant from ADR 0001.

### Fixed
- **In-menu search** now has the same clear ✕ as the home search, and the
  pinned search bar no longer clips against the top edge when you scroll.
- **Section jump-nav** now scrolls sideways to keep the section you're reading
  visible and highlighted, instead of leaving it off-screen deep in a menu.
- **Collapsed allergen chips** no longer bleed a fade over a selected chip.
- **Settings gear icon** in the ⋯ menu sized to match the other icons.
- **Offline reliability**: if a file fails to download during a deploy, the
  install now aborts instead of caching the broken file and serving it offline.
- **Screen readers & te reo**: the back-to-top ↑ button, the About dialog and
  the Settings dialog now carry proper accessible names, and their labels
  translate with the rest of the chrome (they were silently inert before).
- **Settings "Show all" toggle** reappears after you rotate or resize the sheet
  narrower again — it used to vanish for good once the chips had fit one row.
- **"Pick for us" button** no longer stays hidden off-screen after you open then
  close search while scrolled down the list.
- **Menu toolbar** no longer drops down by a row's height on a short desktop
  window (the mobile contact bar's offset was leaking onto desktop).
- **"Show all" toggle** is now a full 44px tap target.

### Added
- **Back-to-top on the restaurant list** too (it was menu-only); it sits clear
  of the "Pick for us" pill and the filter bar.
- **Footer** now puts "About & privacy" and "Made by cakeIT" on one line.
- **Share this app**: a ⋯-menu item that hands the app's URL to the OS share
  sheet (AirDrop / Messages), or copies the link with a toast where native
  sharing isn't available.
- **Pick-for-us tucks away on scroll**: the floating "Pick for us" button slides
  out of the way as you scroll down the list and slides back when you scroll up.
- **About surface**: an "About" item in the ⋯ menu (and an "About & privacy"
  link in the footer) opens a dialog covering what Faves is, its privacy stance,
  and how it works offline. The footer's inline privacy note now lives there;
  a no-JS visitor still sees the note in the footer.
- **Contact bar collapses on scroll (mobile)**: once the full contact card
  scrolls out of view, a slim bar pins to the top with the open-now status and
  a "call to order" button, so ordering stays one tap away down a long menu.
  Desktop keeps its sticky info column.
- **Hell Pizza Newlands** now has a full menu (99 items) — transcribed from
  their official site and flagged "confirm prices with the venue" (web-sourced,
  not yet checked in store).
- **Back-to-top button on long menus**: a floating ↑ appears once you've
  scrolled down and returns you to the top (instant under reduced-motion).
- **Clear button in the search field**: a circular ✕ appears once you've typed,
  wiping the query and refocusing the box in one tap (the native `type=search`
  clear is WebKit-only and missing on mobile, so we ship our own everywhere).

### Changed
- **Home ordering pass**: the **Cook at Home** recipes collection is now pinned
  to the top of the list, and **"menu coming soon" venues sink below everything
  you can actually order from**. With "Near me" on, those menu-less places now
  sort by distance among themselves — so a closed café 400 m away no longer sits
  below an unknown-hours one 2 km away. "Pick for us" also skips menu-less stubs.
- **Settings language picker** is now a compact dropdown instead of a segmented
  pill, so it reads as "choose a language" rather than tabs, stays tidy in the
  dialog, and scales when a third language is added. Its field labels ("Your
  dietary needs", "Allergens to flag") are now full-contrast and body-sized.
- **Settings dietary/allergen chips collapse to one row** with a "Show all"
  toggle when they'd otherwise wrap and dominate the panel; if they fit one
  row, no toggle appears.
- **Settings allergen safety caveat** moved behind an ⓘ tip beside the
  "Allergens to flag" heading (the same disclosure as the menu caution),
  freeing the panel while keeping the always-confirm wording one tap away.
- The **"needs a refresh" ⓘ** beside an unverified venue's name now reads as a
  caution — orange and a little larger, with a soft halo when hovered/open —
  rather than a passive grey hint.
- The **"Faves" wordmark** no longer underlines on hover; it warms to the
  accent colour and lifts slightly, a cleaner cue that it takes you home.
- The home header is **decluttered into a "⋯" overflow menu**: Favourites and
  Settings now live under one button top-right, freeing the search field to
  span the full row. The Open-now / Cheap-eats / Near-me toggles stay with the
  list where they belong. Keyboard-navigable (arrows, Escape) and closes on an
  outside tap.
- The price band can now be **curated** where the menu-median misleads. The
  automatic $/$$/$$$ still derives from a venue's own prices, but a place can
  carry an explicit `priceBand` (and optional `pricePerPerson`) that wins —
  so a gastropub whose median is dragged down by bar snacks reads "$$", not
  "$", and a noodle house with a few pricey combos reads "$$", not "$$$".
  Curated bands are captioned as our call ("typical price band") rather than
  "estimated from the menu", and they correct the "Cheap eats" filter too.
  Set on Khandallah Trading Company and R & S Satay Noodle House.
- The **Favourites view now nests dishes under their place** instead of
  separate "Places" and "Dishes" lists — each spot is a heading with the
  dishes you've hearted there beneath it (the place shows even if you've
  only hearted a dish of it, with a heart to also save the whole place).
  Reads like "my usual at each spot".
- The **← All restaurants** back link on a menu or recipe page is now a
  clear bordered button instead of a faint text link — it was easy to miss,
  especially on desktop.
- On a long menu, the **search box now stays pinned** at the top alongside
  the section jump-nav, so you can filter the menu without scrolling back
  up. The dietary chips sit just below and scroll with the dishes.
- The menu "needs a refresh" caveat is no longer an always-on banner: it's
  tucked behind a small **ⓘ beside the venue name** that reveals the note
  on tap (and on hover for mouse users), so the header reads clean. An
  accessible disclosure — a real button with `aria-expanded`, closes on
  Escape or an outside tap — not a bare tooltip, so it works on touch.
- Clearer navigation on the home screen: the **"Faves" wordmark is now a
  home button** — already on the home screen it exits any open search or
  favourites view and scrolls to the top (a plain link to the home page if
  JavaScript's off). The favourites view gained an obvious **"‹ All places"**
  button, since pressing the Favourites toggle again to get back wasn't
  discoverable.
- Favourite hearts are larger and higher-contrast — a clear outline heart
  when unsaved, a filled accent heart when saved — with a springy pop when
  you save and a hover scale on pointer devices (motion-free under
  prefers-reduced-motion).
- Menu section headings now stick under the jump-nav while you scroll a
  long menu, so which section you're in ("Pub Snacks", "Pub Mains") stays
  visible instead of scrolling away; the next heading pushes it up. Dish
  deep-links (picks, "goes well with") account for the taller sticky
  stack.
- Restaurant cards now respond to hover: the whole card lifts with a
  deeper shadow, an accent border, and the name tints to accent. Only on
  cards that link somewhere (not "coming soon" stubs), only on true-hover
  devices (no sticky state after a touch tap), and motion-free under
  `prefers-reduced-motion`; keyboard focus gets the same accent border.
- Corrected the `CLAUDE.md` zero-build wording: Node may be used for dev
  tooling (Lighthouse, tests) but is never a build or runtime dependency;
  the site still ships build-less.

### Fixed
- **QR share card fixed three ways**: it no longer shows an empty white oval
  before you tap "Show QR code", **Hide QR code** now actually hides it, and the
  code renders as a proper square instead of being clipped to a pill (which was
  shaving off the corner finder patterns and could stop it scanning). Root cause
  was a CSS rule that let elements ignore their `hidden` attribute; a single
  app-wide guard now makes `hidden` always win, so this class of bug can't recur.
- **Selected dietary/allergen chip no longer looks clipped**: when a chip group
  was collapsed to one row, the clamp cut through the pressed chip's rounded
  bottom; it now clips in the gap below the row.
- **Opening a restaurant no longer fails with "This site can't be reached."**
  Cloudflare Pages 308-redirects `/restaurant.html` → `/restaurant`, and the
  service worker was caching (and returning) that redirected response — which
  browsers refuse to hand to a page navigation. The worker now strips the
  redirect before caching or serving, so deep links and offline both work.
- **Header ⋯ menu no longer stuck open**: a CSS rule kept the popup visible
  regardless of its `hidden` attribute, so it rendered open on load; it now
  hides correctly when closed.
- **Screen-reader labels actually attached**: several hidden accessibility
  labels on the menu screen and order sheet were being set in a way browsers
  ignore, so assistive tech never saw them. They're now real attributes.
- Menu screen no longer scrolls sideways on a narrow phone — the sticky
  toolbar's jump-nav strip now shrinks and scrolls within itself instead
  of pushing the whole page wider than the viewport.
- Home filter bar wraps to two rows on a phone so the **Area** and **Cuisine**
  selects stay full width and legible (they were collapsing to ~39px stubs at
  390px); the service toggle gets its own row above them.
- Reduced-motion now genuinely disables smooth scrolling — the smooth-scroll
  rule is gated behind `prefers-reduced-motion: no-preference` instead of
  being silently overridden.
- Touch targets brought up to the 44px minimum: the menu section jump-nav
  links, dietary chips, quantity steppers, and "goes well with" pairing chips.
- Dark-mode colour contrast on the "Call to order" label (WCAG 2.2 AA),
  bringing the menu screen to Lighthouse Accessibility 100.
