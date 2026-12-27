// Menu screen. Reads ?id=<restaurant>, fetches its file, renders the
// header, "our picks", section nav (scroll-spy), and dish rows with
// allergen warnings. Search and the dietary filters BOTH hide non-matches, and
// a count line says how much was narrowed away. (This read "dietary chips dim
// them" until 2026-09-08; the dimming went on 2026-09-06 with ADR 0088, and the
// chip row went with it — the filters live in the Filters sheet.)

// FIRST, on purpose: runs the user-data upgrade chain before any store module
// below reads storage (roadmap 510/040, upgrade-start.js).
import { markUpgradeRan } from "./upgrade-start.js";
import { loadRestaurant } from "./data.js";
import { mapsUrl, recallOrigin } from "./geo.js";
import {
  orderedBranches,
  isMultiLocation,
  branchAsPlace,
  branchCard,
  nearestBranch,
  venueHours,
} from "./locations.js";
import { travelHint } from "./distance.js";
import { formatDistance, formatDial, widenDialTo } from "./units.js";
import { convertStep } from "./step-units.js";
import { dishText, venueText } from "./menu-units.js";
import { convertQuantities } from "./cooking-units.js";
import {
  openStatus,
  groupWeek,
  makeClock,
  notServedText,
  nowIn,
  servedStatus,
  servedText,
  viewerOnVenueTime,
} from "./hours.js";
import { closureBadge } from "./closure-ui.js";
import { fxAsOf } from "./fx.js";
import { alternates, preferred, venueLanguage } from "./lang.js";
import { isRecipeKind, kindOf, labelsOf } from "./kinds.js";
// `verificationText` is deliberately NOT imported any more — the header line it
// fed was removed 2026-08-16 as a duplicate of the ⓘ note. It stays exported
// and tested in temporal.js because it is the canonical phrasing of "how we
// know", and the ⓘ would need it back if the date ever left that note.
import { todayIn, isBranchTrading, branchClosure, refreshCaveat, detailsVerification, detailsClaim, agedDetails } from "./temporal.js";
import {
  branchTimezone,
  displayCurrency,
  displayPrice,
  currencyName,
  formatMoney,
  venueCurrency,
  venueTimezone,
  zoneLabel,
} from "./place.js";
import { slug } from "./slug.js";
import { wireDialog } from "./dialog.js";
import { openPhoto } from "./photo-viewer.js";
import { dishId, findDish } from "./dish-id.js";
import { dishStepper, initOrderUI, noteVenueRecord } from "./cart-ui.js";
import { savedOrdersPanel } from "./saved-orders-ui.js";
import { savedOrders, SAVED_ORDERS_KEY } from "./saved-orders.js";
import { dishAddOns } from "./addons-ui.js";
import { heartButton, ownerLabel } from "./favourites-ui.js";
import { ratingControl, curatedRating } from "./ratings-ui.js";
import { priceBand } from "./price.js";
import { settings } from "./settings.js";
import { profiles, PROFILES_KEY, reloadProfileStores } from "./profiles.js";
import { COOK_AT_HOME, favourites, favouriteDishIds } from "./favourites.js";
import { MY_RECIPES, MY_RECIPES_NAME, RECIPES_KEY, isPersonalId, recipes } from "./recipes.js";
import { mergeCookbook } from "./cookbook-menu.js";
import { ratings } from "./ratings.js";
import { DIET_FILTERS, STATED_CLAIMS, dishFlagged, dishSatisfiesDiet, effectiveAvoid, declaredClaims } from "./dietary.js";
import { tagRow, traceEntries } from "./tags.js";
import { summarise } from "./dish-filters.js";
import { textCandidate } from "./suggest.js";
import { attachSuggestions } from "./suggest-ui.js";

// What a person types for a dietary need, beyond the label itself. Bounded the
// same way search.js's synonym map is: only words someone would really type,
// only onto a claim a venue actually made. 🛑 Nothing here may ever name the
// ABSENCE of an allergen — "nut free" is not a tag, is not a filter, and a
// search that appeared to answer it would be a safety claim with nothing
// behind it (ADR 0025).
const DIET_ALIASES = {
  v: ["veg", "veggie"],
  vg: ["plant based", "plantbased"],
  gf: ["gf", "gluten-free", "coeliac", "celiac"],
  df: ["df", "dairy-free", "lactose free"],
};

/** Every dietary word a dish should answer to, from the tags it carries. */
function dietTerms(tags) {
  const has = new Set(tags || []);
  const out = [];
  for (const f of DIET_FILTERS) {
    if (f.satisfies.some((t) => has.has(t))) {
      out.push(f.label, ...(DIET_ALIASES[f.key] || []));
    }
  }
  // "halal" finds a dish the VENUE called halal and nothing else (ADR 0140).
  // A dish merely lacking `contains-pork` must never answer to it — that would
  // be a halal claim built out of silence.
  for (const c of STATED_CLAIMS) if (has.has(c.key)) out.push(c.label);
  return out.join(" ");
}
import { initReo, translate } from "./reo.js";
import { disclosure } from "./disclosure.js";
import { dishNeeds, priceUnknown } from "./needs.js";
import { filterHref } from "./filters.js";
import { initBackToTop } from "./to-top.js";
import { el } from "./dom.js";
import { ingredientBlocks, ingredientKeys } from "./ingredients.js";
import { wireSearchClear } from "./search-clear.js";
import { toast } from "./toast.js";
import { foldSearchText, ownerQuery } from "./search.js";
import { initAboutUI } from "./about-ui.js";
import { initShareApp } from "./share-app.js";
import { dishReportButton, venueReportRow, initReportEntry } from "./report-ui.js";
import { initOverflowMenu } from "./overflow-ui.js";
import { initShoppingEntry } from "./shopping-ui.js";
import { initSettingsUI } from "./settings-ui.js";
import { captureUiState, restoreUiState, initScrollMemory } from "./ui-state.js";
import { startSync } from "./sync-start.js";
import { startPersistence } from "./storage-persist.js";
import { mountNotFound } from "./cache-refresh.js";
import { totalTime } from "./recipe-stats.js";
import { minQtyOf, minWords, unitWords } from "./dish-rules.js";

const root = document.getElementById("menu-root");
const EMPTY_SET = new Set();

// The record this page is drawing, set at the top of render() before anything
// is built. Module state rather than a threaded parameter because a menu page
// IS one venue — every price on screen is that venue's — and threading it
// through ~40 render helpers would say the same thing forty times. Reset per
// render, so a re-render (profile switch, settings change) can never inherit
// the previous venue.
let pageRecord = null;

/**
 * A price, in whatever currency this reader asked to see it in (ADR 0045).
 *
 * Note what is NOT here: any currency code, badge or marker. When the reader's
 * currency is the shop's — which it is for every reader at home, looking at a
 * local menu — this returns exactly what it always did, and the page is
 * indistinguishable from before. When it isn't, the conversion is disclosed
 * ONCE per menu (see convertedNote and the ⓘ), never once per dish.
 */
const money = (n) => {
  if (n == null) return "";
  const shown = displayPrice(n, pageRecord);
  return formatMoney(shown.amount, shown.currency);
};

// --- Tag vocabulary → display ---------------------------------------
// The vocabulary, the chip, its loudness (22d), its order and the labelled
// collapse all live in tags.js — ONE implementation shared with the recipe
// page (roadmap 350/020). This file only decides WHEN the row repaints.

// The dietary filter model + the flag/dim predicates live in dietary.js (DOM-free
// and unit-tested), so the initial render and the live re-apply share one path.

// Phone — the primary way to order. Big and first.
function callRow(phone) {
  return el("a", { className: "contact-row contact-call", href: `tel:${phone.replace(/\s+/g, "")}` }, [
    el("span", { className: "contact-ico", textContent: "📞", "aria-hidden": "true" }),
    el("span", { className: "contact-text" }, [
      el("span", { className: "contact-label", "data-i18n": "menu.call", textContent: "Call to order" }),
      el("span", { className: "contact-value", textContent: phone }),
    ]),
  ]);
}

// Visually-hidden warning appended inside a target="_blank" anchor's content,
// so it joins the accessible name (same .sr-only technique ratings-ui.js and
// settings-ui.js already use). Shared by every link this screen sends off-site
// — the pickup/maps link and the order/website buttons — so the wording, and
// the reasoning behind it, live in exactly one place. G201 (WCAG technique):
// warn before a link opens a new window/tab — the one behaviour target="_blank"
// always delivers. 31d ruled out promising more: on mobile the OS may silently
// upgrade the address to a universal link and hand off to an installed app,
// but no API can tell us whether it did, so the warning names only what is
// certain — never the app switch.
function newWindowWarning() {
  return el("span", { className: "sr-only", "data-i18n": "menu.opensNewWindow", textContent: " (opens in a new window)" });
}

// A venue's own booking link (roadmap 33a, ADR 0165). An ordinary https link
// that opens the platform the venue itself uses — in a new window, because that
// is the one thing target="_blank" guarantees — and never an in-app flow: Faves
// cannot see, hold or change a booking, so it must not look like it does. The
// label is the same for every venue; the platform is the value line, so the
// reader sees where the tap goes before they make it. There is deliberately no
// "Call to book" counterpart: the Call row already says what it does, and a
// label claiming a venue takes bookings by phone needs a source we do not hold.
function bookingRows(r) {
  const out = [];
  for (const o of r.ordering || []) {
    if (o.kind !== "booking") continue;
    out.push(
      el("a", { className: "contact-row contact-book", href: o.url, rel: "noopener", target: "_blank" }, [
        el("span", { className: "contact-ico", textContent: "📅", "aria-hidden": "true" }),
        el("span", { className: "contact-text" }, [
          el("span", { className: "contact-label", "data-i18n": "menu.bookTable", textContent: "Book a table" }),
          el("span", { className: "contact-value", textContent: o.platform }),
          newWindowWarning(),
        ]),
      ])
    );
  }
  return out;
}

// Pickup address — hand off to the maps app to show the venue *on a map* (a pin
// at its street address; see geo.js / ADR 0016). `place` is a {name,address,lat,
// lng} — for a multi-location venue it's the chosen branch, so the pin targets
// that branch's address, not the primary one.
//
// `km` is the straight-line distance to *this* branch when the viewer's location
// was captured this session (finite ⟺ Near-me gave us an origin AND the branch
// has coords). When present we tuck a mode-aware travel hint under the address —
// "~15 min walk" close by, "~8 min drive" further out (owner steer 2026-07-23;
// travelHint / ADR 0021). Deliberately subtle and "~"-prefixed: an in-app
// approximation, not the live maps figure. No hint without a captured origin —
// never a bogus number.
function addressRow(place, km) {
  const href = mapsUrl(place, settings.get().mapsApp);
  // All handoffs are http(s) universal links now (they open the native maps
  // app on mobile, a browser on desktop), so target/rel apply. Kept as a
  // guard in case a non-http scheme returns here again.
  const web = href.startsWith("http");
  const hint = Number.isFinite(km) ? travelHint(km) : null;
  const text = el("span", { className: "contact-text" }, [
    el("span", { className: "contact-label", "data-i18n": "menu.pickup", textContent: "Pickup" }),
    el("span", { className: "contact-value", textContent: place.address }),
  ]);
  if (hint) {
    text.append(el("span", { className: "contact-travel", textContent: hint.text }));
  }
  if (web) {
    text.append(newWindowWarning());
  }
  return el("a", { className: "contact-row", href, ...(web ? { rel: "noopener", target: "_blank" } : {}) }, [
    el("span", { className: "contact-ico", textContent: "📍", "aria-hidden": "true" }),
    text,
  ]);
}

// Opening hours: a live "Open · until 9pm" status, then the week grouped into
// ranges (splits shown as "12pm–3pm, 5pm–9pm"), today highlighted.
function hoursRow(hours, now, tz, closed = false) {
  const st = openStatus(hours, now);
  const list = el("ul", { className: "hours-list" });
  for (const wk of groupWeek(hours)) {
    const li = el("li", {}, [
      el("span", { className: "hours-days", textContent: wk.days }),
      el("span", { className: "hours-time", textContent: wk.text }),
    ]);
    if (wk.dows.includes(now.dow)) li.classList.add("is-today");
    list.append(li);
  }
  // Qualify the clock only for a viewer whose device isn't on the venue's —
  // locals (the common case) see no redundant label. When it IS needed, name
  // the venue's own city rather than claiming "NZ time" for a London branch.
  const onVenueTime = viewerOnVenueTime(tz);
  const text = el("span", { className: "contact-text" }, [
    el("span", {
      className: "contact-label",
      "data-i18n": onVenueTime ? "menu.hours" : null,
      textContent: onVenueTime ? "Hours" : `Hours · ${zoneLabel(tz)}`,
    }),
  ]);
  // A closure — the branch's own or its venue's (branchClosureBadge, ADR 0132)
  // — silences the live chip. The closure itself is stated ONCE per branch, on
  // the branch's heading, because
  // that is the one place every branch has — a branch with no captured hours
  // gets no hours row at all, and the lead branch of an hours-less chain was
  // therefore the one row on the card still saying nothing while the header
  // said "Permanently closed". The week itself stays: those hours are the
  // record of when this place traded, and deleting them would destroy the only
  // thing left saying so. What must not stay is "Open · until 9pm".
  if (!closed && st.state !== "unknown") {
    const badge = el("span", {
      className: "hours-badge",
      textContent: st.detail ? `${st.label} · ${st.detail}` : st.label,
    });
    badge.dataset.state = st.state;
    text.append(badge);
  }
  text.append(list);
  return el("div", { className: "contact-row contact-hours" }, [
    el("span", { className: "contact-ico", textContent: "🕐", "aria-hidden": "true" }),
    text,
  ]);
}

// The closure that applies to ONE branch, as a badge — or null when the branch
// is trading, which is the ordinary case.
//
// PER BRANCH SINCE ADR 0132 (owner-ruled 2026-08-22). A branch may carry its
// own `lifecycle`, so one branch of a chain can shut while the others trade.
// `branchClosure` (temporal.js) settles the branch's closure against the
// venue's, and the VENUE'S IS THE FLOOR: a chain that has shut down has shut
// every branch with it, whatever a branch's own record says. Until 2026-09-28
// this read the venue alone, because the schema had nowhere else to look.
//
// It is also what the rest of this screen already does: the header banner
// (`renderHeader`) and the sticky contact bar both let `closureBadge` REPLACE
// the live hours chip. The branch card was the one surface that did not, so a
// shut-down chain rendered "Open" on every branch row inside a page whose own
// header said "Permanently closed" — one screen, two answers, and the wrong one
// was the actionable-looking one.
//
// `isBranchTrading` and this badge agree by construction — both read the ONE
// `branchClosure` answer — so `branchOpenStateOf` below can gate on the
// predicate while the two rendering surfaces gate on the badge, without the
// three drifting apart.
//
// Mints a NEW element per call: one DOM node cannot sit in two branch rows.
function branchClosureBadge(r, b) {
  return closureBadge({ closure: branchClosure(r, b) }, todayIn(venueTimezone(r)));
}

// The call / address / hours rows for one branch, in order (any may be absent).
function branchRows(r, b, clock) {
  const rows = [];
  if (b.phone) rows.push(callRow(b.phone));
  if (b.address) rows.push(addressRow(branchAsPlace(r, b), b.distanceKm));
  // Each branch is read on its OWN clock: a chain spanning two zones is open in
  // one and shut in the other, and one shared `now` would have said otherwise.
  if (b.hours) {
    const tz = branchTimezone(r, b);
    rows.push(hoursRow(b.hours, clock.at(tz), tz, !isBranchTrading(r, b)));
  }
  return rows;
}

// One branch of a multi-location venue: a heading (its label, or its address as
// a fallback name) with a distance chip when we know the viewer's location, then
// that branch's own call / address / hours rows. A real heading — not a bare
// row — so a screen-reader user can navigate branch-by-branch.
function branchBlock(r, b, clock) {
  const heading = b.label || b.address || r.name;
  const head = el("h3", { className: "branch-head" }, [
    el("span", { className: "branch-name", textContent: heading }),
    b.distanceKm != null && b.distanceKm !== Infinity
      ? el("span", { className: "branch-distance", textContent: `📍 ${formatDistance(b.distanceKm, settings.get().units)}` })
      : null,
    // Same badge, same place, as a collapsed row's heading (branchSummary) —
    // so the lead and the rows beside it answer alike. Null when trading, which
    // is why the lead keeps its familiar heading in the ordinary case.
    branchClosureBadge(r, b),
  ]);
  return el("section", { className: "contact-branch", "aria-label": `${r.name} — ${heading}` }, [
    head,
    ...branchRows(r, b, clock),
  ]);
}

// A branch's open/closed state as the answer leadBranch needs. "unknown" is
// the honest one for a branch with no hours: we cannot say, and saying nothing
// is not the same as saying "closed".
function branchOpenStateOf(r, clock) {
  return (b) => {
    // A branch that has stopped TRADING — its own closure or its venue's
    // (ADR 0132) — is "shut", whatever its posted hours say, including a branch
    // with no hours at all. That is not the "unknown" case below: there we
    // cannot say, here we can. And it is not "closed" either: leadBranch prefers
    // a branch that is merely shut TONIGHT over one that is shut for good, so
    // it never leads with a shut branch while any trading one exists.
    if (!isBranchTrading(r, b)) return "shut";
    if (!b.hours) return "unknown";
    return openStatus(b.hours, clock.at(branchTimezone(r, b))).state;
  };
}

// The one-line summary a collapsed branch row shows: its name, how far, and
// whether it is open — enough to choose between branches without opening any of
// them. The status chip is omitted, never guessed, when the branch has no hours.
function branchSummary(r, b, clock) {
  const bits = [el("span", { className: "branch-name", textContent: b.label || b.address || r.name })];
  if (b.distanceKm != null && b.distanceKm !== Infinity) {
    bits.push(el("span", {
      className: "branch-distance",
      textContent: `📍 ${formatDistance(b.distanceKm, settings.get().units)}`,
    }));
  }
  // Closure first, for the reason branchClosureBadge gives — and note it is
  // NOT gated on `b.hours`: a closure is a fact about this branch whether or
  // not anyone ever captured its opening times, so a hoursless branch of a shut
  // chain (or a hoursless branch that has itself shut) says "Permanently
  // closed" rather than nothing.
  const closure = branchClosureBadge(r, b);
  if (closure) {
    bits.push(closure);
  } else if (b.hours) {
    const st = openStatus(b.hours, clock.at(branchTimezone(r, b)));
    if (st.state !== "unknown") {
      const badge = el("span", { className: "hours-badge", textContent: st.label });
      badge.dataset.state = st.state;
      bits.push(badge);
    }
  }
  return bits;
}

let branchPanelSeq = 0;

// A branch as a collapsed, tappable row: the summary above, and its call /
// address / hours behind one tap. A disclosure button inside a heading — the
// pattern a screen reader can both navigate by and operate — so "pick a
// different branch" costs one step rather than the old two.
function branchRow(r, b, clock) {
  const id = `branch-panel-${++branchPanelSeq}`;
  const panel = el("div", { className: "branch-detail", id, hidden: true }, branchRows(r, b, clock));
  const toggle = el("button", { type: "button", className: "branch-toggle" }, branchSummary(r, b, clock));
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", id);
  toggle.addEventListener("click", () => {
    const open = panel.hidden;
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  });
  return el("section", { className: "contact-branch contact-branch-row" }, [
    el("h3", { className: "branch-head" }, [toggle]),
    panel,
  ]);
}

// The contact block: for a single-location venue, the familiar call/address/
// hours rows. For a multi-location venue (locations.js, ADR 0011), the nearest
// OPEN branch leads expanded, up to four more sit collapsed one tap away, and
// any remainder waits behind "Show all N" — nearest first when the home screen
// has captured the viewer's location this session (recallOrigin), else data
// order. Each branch keeps its own directions link, phone and hours.
// The report row closes the card in both shapes (ADR 0028): the contact block is
// where someone looks when the phone number, address or hours are wrong, so
// "something wrong here?" belongs at the end of it rather than somewhere else on
// the page. It is a suggestion to the owner — never an edit (report-ui.js).
function contactCard(r) {
  const clock = makeClock();
  if (!isMultiLocation(r)) {
    // Pass the origin so the single branch carries its distanceKm — that's what
    // lets addressRow show the mode-aware travel hint (ADR 0021). Ordering is a
    // no-op with one branch; without an origin distanceKm stays Infinity → no
    // hint, which is exactly what we want when Near-me hasn't captured a location.
    return el("div", { className: "contact-card" }, [
      ...branchRows(r, orderedBranches(r, recallOrigin())[0], clock),
      ...bookingRows(r),
      venueReportRow(r),
    ]);
  }
  const branches = orderedBranches(r, recallOrigin());
  // A many-branch chain floods the card with far-away addresses. One branch
  // leads expanded — nearest and open, in that order of preference — and the
  // next few collapse to one-tap rows; only past those does the second step
  // appear (locations.branchCard). Heading stays neutral ("Branches") since it
  // may now be a subset.
  const { lead, near, rest, beyondDial } = branchCard(
    branches,
    settings.get().favBoostKm,
    branchOpenStateOf(r, clock)
  );
  const card = el("div", { className: "contact-card contact-card-multi" }, [
    el("h2", { className: "contact-branches-head", "data-i18n": "menu.branches", textContent: "Branches" }),
    branchBlock(r, lead, clock),
    ...near.map((b) => branchRow(r, b, clock)),
  ]);
  if (rest.length) {
    const restWrap = el("div", { className: "contact-branches-rest", hidden: true },
      rest.map((b) => branchRow(r, b, clock)));
    const toggle = el("button", { type: "button", className: "contact-branches-more" });
    const collapsedLabel = `Show all ${1 + near.length + rest.length} branches`;
    toggle.textContent = collapsedLabel;
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      const open = restWrap.hidden;
      restWrap.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Show fewer branches" : collapsedLabel;
    });
    card.append(restWrap, toggle);
  }
  // Never truncate in silence. Branches the distance dial removed are counted
  // and named, with the setting that did it, so "these are all of them" is only
  // ever said when it is true.
  if (beyondDial > 0) {
    // The route to the dial is the ⚙ button's own click: settings-ui.js builds
    // the sheet lazily on that button and exports no open() to call instead.
    // Borrowing it beats duplicating the construction, and beats naming a
    // setting the reader then has to go and find.
    const dialBtn = el("button", {
      type: "button",
      className: "contact-branches-dial-link",
      textContent: "branch distance limit",
    });
    dialBtn.addEventListener("click", () => document.getElementById("settings-btn")?.click());
    card.append(el("p", { className: "contact-branches-dial" }, [
      `${beyondDial} more ${beyondDial === 1 ? "branch is" : "branches are"} further than your `,
      dialBtn,
      ".",
    ]));
  }
  card.append(...bookingRows(r), venueReportRow(r));
  return card;
}

function orderCard(r) {
  const links = [];
  if (r.website) {
    links.push({ platform: "Website", url: r.website });
  }
  // A booking link belongs on the contact card (bookingRows), not under "Order
  // online": booking a table is not ordering food, and the heading would lie.
  for (const o of r.ordering || []) if (o.kind !== "booking") links.push(o);
  if (!links.length) return null;

  const btns = el("div", { className: "order-links" });
  for (const l of links) {
    btns.append(
      el(
        "a",
        {
          className: "btn btn-order",
          href: l.url,
          rel: "noopener",
          target: "_blank",
        },
        // 31d: warn about the one thing target="_blank" guarantees (a new
        // window), never promise the app switch the OS may or may not make.
        [l.platform, newWindowWarning()]
      )
    );
  }
  return el("section", { className: "order-block", "aria-label": "Order online", "data-i18n-aria": "menu.orderOnline" }, [
    el("h2", { className: "order-block-head", "data-i18n": "menu.orderOnline", textContent: "Order online" }),
    btns,
  ]);
}

/**
 * The subheading — "Asian · Malaysian · Noodles — Johnsonville" — as links.
 * Each facet is a question the reader is already half-asking ("what else is
 * Malaysian?", "what else is out this way?"), and the answer is a screen we
 * already ship: the home list filtered to it. So each one goes back there
 * carrying its own filter rather than sitting on the page as a dead label.
 *
 * Returned as nodes-and-strings for `el`, because the separators (" · ", " — ")
 * are punctuation between the links, not part of any of them — putting them
 * inside would make them clickable and read them out as part of the link name.
 */
function subFacets(r) {
  const link = (facet, value, purpose) =>
    el("a", {
      className: "menu-sub-link",
      href: filterHref(facet, value),
      // Link text alone ("Malaysian") doesn't say what following it does; the
      // label spells out the destination for anyone listing links out of context.
      "aria-label": purpose,
      textContent: value,
    });
  const parts = [];
  for (const c of r.cuisine || []) {
    if (parts.length) parts.push(" · ");
    parts.push(link("cuisine", c, `${c} — see every ${c} place`));
  }
  if (r.area) {
    if (parts.length) parts.push(" — ");
    parts.push(link("area", r.area, `${r.area} — see every place in ${r.area}`));
  }
  return parts;
}

/**
 * The line a venue beyond the reader's distance limit carries (ADR 0091).
 *
 * THE LINK OPENS NORMALLY. That was ruled explicitly on 2026-08-22 and blocking
 * was rejected: the person who sent the link never knew what limit the
 * recipient had set, so a blocked link fails for a reason neither party can
 * see. Nothing below gates the page — this returns a paragraph or nothing.
 *
 * And the line is not an apology for the filter. It is the ONE moment the
 * setting becomes legible: a reader wondering why this place was missing from
 * home gets the answer on the page they are already looking at, beside the
 * control that fixes it. That is the whole reason it is worth a line at all.
 *
 * Returns null unless the location was captured THIS session and this venue's
 * nearest branch is genuinely past the dial — no origin means every distance is
 * Infinity, and a note that fired on a guess would be worse than silence.
 */
function distanceLimitNote(r) {
  const origin = recallOrigin();
  if (!origin) return null;
  const { farKm, units } = settings.get();
  const km = nearestBranch(r, origin).distanceKm;
  if (km == null || !Number.isFinite(km) || km <= farKm) return null;

  const limit = formatDial(farKm, "farKm", units);
  const target = widenDialTo(km, "farKm", units);
  const note = el("p", { className: "menu-far-note" }, [
    el("span", { "aria-hidden": "true", textContent: "📍" }),
    ` ${formatDistance(km, units)} away — further than your ${limit} distance limit, ` +
      `so it isn’t on your home list. `,
  ]);
  // Offered only when it will work. Past the dial's maximum there is no figure
  // to name, so the offer becomes "go and look at the dial" rather than a
  // number that would not bring this place back (units.widenDialTo).
  const btn = el("button", {
    type: "button",
    className: "menu-far-widen",
    textContent: target === null ? "Change your distance limit" : `Widen to ${formatDial(target, "farKm", units)}`,
  });
  btn.addEventListener("click", () => {
    if (target === null) {
      // settings-ui.js builds its sheet lazily on the ⚙ button and exports no
      // open(); borrowing that click beats duplicating the construction.
      document.getElementById("settings-btn")?.click();
      return;
    }
    const shown = formatDial(target, "farKm", units);
    // 🚩 This line lands SYNCHRONOUSLY inside `settings.set`: the store notifies
    // its subscribers before returning, and menu.js's is `reapply`, which
    // re-renders the whole screen. So by the next statement this paragraph — and
    // this very button — are detached, which is why nothing below touches them.
    settings.set({ farKm: target });
    // The note is gone because it stopped being true, and a control vanishing
    // with no word said reads as a misfire. The toast is the whole feedback.
    toast(`Distance limit is now ${shown}. This place is on your home list.`);
    // Focus was on the button the re-render just threw away; left alone it falls
    // to <body>, putting a keyboard reader back at the top of the document. The
    // title is the freshly built element nearest to where they were.
    const title = document.querySelector(".menu-title");
    if (title) {
      title.tabIndex = -1;
      title.focus();
    }
  });
  note.append(btn);
  return note;
}

function renderHeader(r) {
  const kind = kindOf(r);
  // A kind with a tagline of its own says what it is; one without is described
  // by its facets, because those are the words its data actually holds.
  const meta =
    labelsOf(r).tagline ?? [r.cuisine?.join(" · "), r.area].filter(Boolean).join(" — ");
  // Title row carries a ♥ to favourite the whole venue (or collection).
  const venueHeart = heartButton(
    {
      type: "venue",
      venueId: r.id,
      venueName: r.name,
      currency: venueCurrency(r),
      // Stored, so identity rather than capability — see kinds.isRecipeKind.
      isRecipe: isRecipeKind(r),
      sub: meta,
    },
    r.name
  );
  venueHeart.classList.add("heart-lg");

  // Title + heart. The ⓘ beside the name answers one question — "can I trust
  // what I'm reading?" — in whichever direction the evidence points, so it is
  // present either way and only its TONE changes (ADR 0037): amber when the
  // menu needs a refresh, blue when it doesn't. Making it appear only on bad
  // news taught the reader nothing from its absence; an absent icon and an
  // icon saying "checked in store last week" are not the same fact.
  // Whether a refresh is needed stays refreshCaveat's call, not the bare
  // presence of a date (ADR 0036).
  const titleGroup = el("div", { className: "menu-title-group" }, [
    el("h1", { className: "menu-title", textContent: r.name }),
  ]);
  const titleRow = el("div", { className: "menu-title-row" }, [titleGroup, venueHeart]);
  // Recipes are ours: there is no shop to have checked with, so no caveat —
  // and equally nothing to reassure anyone about. They keep a bare title.
  const caveat = kind.hasFreshness ? refreshCaveat(r, todayIn(venueTimezone(r))) : null;
  if (caveat) {
    // The same branch `venueTimezone` and `venueHours` pick — nearest when the
    // home screen captured a location this session, else the primary. The note
    // must describe the branch the rest of the screen is about.
    const branch = nearestBranch(r, recallOrigin()).branch;
    const [caveatBtn, caveatNote] = caveatDisclosure(r.id, caveat, r, branch);
    // Button after the title, note absolutely positioned within the group
    // (its positioning context) so it can appear on hover of its sibling.
    titleGroup.append(caveatBtn, caveatNote);
  }

  // A kind that isn't in the facets gets a plain-text subheading — nothing in
  // it is a filter, so a link would lead nowhere. `meta` (the same line as a
  // string) still feeds the heart's caption, which is stored, not rendered.
  const sub = kind.inFacets
    ? el("p", { className: "menu-sub" }, subFacets(r))
    : el("p", { className: "menu-sub", textContent: meta });
  const bits = [titleRow, sub];

  // A closure gets a banner, not a disclosure. The "needs a refresh" caveat
  // above can hide behind an ⓘ because a stale price costs a dollar; a closed
  // venue costs a wasted trip, so it states itself and carries the venue's own
  // note ("kitchen refit") when we have one.
  const closure = closureBadge(r, todayIn(venueTimezone(r)));
  if (closure) {
    const banner = el("p", { className: "menu-closure" }, [closure]);
    if (r.closure?.note) {
      banner.append(el("span", { className: "menu-closure-note", textContent: r.closure.note }));
    }
    bits.push(banner);
  }

  // Why this place was not on the home list, for a reader who got here by a
  // link rather than by browsing (ADR 0091). After the closure banner, because
  // "shut for a refit" outranks "further than you usually look".
  const farNote = distanceLimitNote(r);
  if (farNote) bits.push(farNote);

  // Only present when prices are being converted — so a reader at home never
  // sees it, and a reader abroad is told once instead of 187 times.
  const currencyNote = convertedNote(r);
  if (currencyNote) bits.push(currencyNote);

  // Venue marks: our optional curated household rating (static, from the data;
  // absent today — the feature ships dormant) sits beside the viewer's own
  // interactive personal rating, which is styled distinctly as their unverified
  // mark (ratings-ui.js). Grouped on their own row so the header title reads clean.
  const venueRating = ratingControl(
    { type: "venue", venueId: r.id, venueName: r.name, isRecipe: isRecipeKind(r) },
    r.name
  );
  bits.push(
    el("div", { className: "menu-rating-row" }, [curatedRating(r.rating), venueRating])
  );

  // Typical spend per person, derived from this venue's own menu prices.
  const pb = priceBand(r);
  if (pb) {
    const parts = [el("span", { className: "price-band", textContent: pb.band })];
    if (pb.perPerson !== null) {
      // `money()` rather than a hard-coded "$": priceBand returns the figure in
      // the VENUE's currency, and this page may be showing the reader another
      // one (ADR 0045). A literal dollar sign here was the one price on the
      // page that didn't convert.
      // A "~" and nothing more (ADR 0143, amending 0141's bare figure): no
      // "about", no "· our estimate" — the owner wants the approximation
      // visible without wording that reads as doubt. Spoken "about", as on the
      // Cook at Home row: "~" alone is read as "tilde" or skipped.
      parts.push(" ",
        el("span", { textContent: "~", "aria-hidden": "true" }),
        el("span", { className: "sr-only", textContent: "about " }),
        `${money(pb.perPerson)} per person`);
    } else {
      // Curated band with no per-person figure — don't leave a lone "$$".
      parts.push(" typical price band");
    }
    bits.push(el("p", { className: "menu-price" }, parts));
  }

  // The contact + order cards used to live here; on wide screens they move to
  // a right-hand info column (see renderAside / the .menu-twocol grid), so the
  // header now carries only the title block.

  // The standing "Read in store, 15 Aug 2026" line is GONE (owner,
  // 2026-08-16). It said the same thing as the ⓘ note directly above it —
  // which already gives the date *and* what was checked and how — so the page
  // asked the reader to read one fact twice, in two voices, and the shorter
  // one carried less. ADR 0031's requirement is that the method is available,
  // not that it is always on screen; the ⓘ satisfies it and is one tap away.
  // If the ⓘ ever stops carrying the date, this line has to come back.

  return el("header", { className: "menu-header" }, bits);
}

// The venue info column: contact card (phone, pickup/map, hours) + order-online
// links. Stacks under the header on a phone; on a tablet/desktop it moves to a
// sticky right-hand column beside the menu (see the .menu-twocol grid). Recipe
// collections have neither, so callers skip this for them. Returns null when
// there's nothing to show.
function renderAside(r) {
  const cards = [contactCard(r)];
  const order = orderCard(r);
  if (order) cards.push(order);
  return el("aside", { className: "menu-aside", "aria-label": "Contact and ordering", "data-i18n-aria": "menu.aside.aria" }, cards);
}

/**
 * An ISO record date as "15 Aug 2026". Built from the parts rather than
 * `new Date(iso)`, which parses a bare date as UTC midnight and so renders
 * the day BEFORE for any viewer west of Greenwich — these are record dates,
 * the same day everywhere, and must not shift with who is reading.
 * Falls back to the raw string for anything that isn't a full ISO date.
 */
// "What we still owe on this dish", as a row of small disclosure chips.
//
// Deliberately NOT in the dish-tags row: those chips describe the food, and
// two of them are allergen warnings. A record-keeping note sitting among them
// would dilute exactly the chips that must not be diluted, so this gets its
// own line above them, in its own shape (a "?" — unknown), never the "⚠" the
// allergen chips and the refresh caveat own.
//
// English only, on purpose: reo.js's safety boundary keeps the refresh caveat
// and the allergen chips in English until a reo review, and this says the same
// class of thing about the same class of fact — including an `allergens` kind.
function needsRow(item, venueId) {
  const rows = dishNeeds(item);
  if (!rows.length) return null;
  const row = el("div", { className: "dish-needs" });
  for (const n of rows) {
    const parts = [el("strong", { textContent: `${n.label}.` }), " "];
    if (n.note) parts.push(`${n.note} `);
    parts.push(n.fix);
    if (n.since) parts.push(` Noticed ${niceDate(n.since)}.`);
    const [btn, note] = disclosure({
      // The dish's id, not its name: two dishes called "Cheeseburger" on one
      // page used to mint the same noteId, so both disclosures' aria-controls
      // pointed at the first one's note — the second button announced someone
      // else's text and toggled nothing.
      noteId: `dish-needs-${venueId}-${dishId(item)}-${n.what}`,
      // Opens with the visible chip text so the accessible name contains the
      // visible label (WCAG 2.5.3), then says what tapping it gets you.
      label: `${n.label} — what would fix this`,
      text: el("span", {}, parts),
      glyph: "?",
    });
    btn.classList.add("needs-btn");
    btn.append(el("span", { className: "needs-label", textContent: n.label }));
    note.classList.add("is-needs");
    row.append(el("span", { className: "needs-slot" }, [btn, note]));
  }
  return row;
}

function niceDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return iso;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return isNaN(d)
    ? iso
    : d.toLocaleDateString("en-NZ", { day: "numeric", month: "short", year: "numeric" });
}


/**
 * The currency sentence in the ⓘ beside a menu's prices.
 *
 * Two shapes, and the difference is the whole design. Same currency: one plain
 * statement, as it has always read. Converting: the shop's currency FIRST —
 * because that is what it will charge — then what we are showing, then the date
 * of the rate. "About" and a date are the honest framing for a reference rate;
 * a bare converted figure would read as a quote.
 */
function currencyLine(record) {
  const native = venueCurrency(record);
  const shown = displayCurrency(record);
  if (shown === native) return ` Prices are in ${currencyName(native)}.`;
  const asOf = fxAsOf();
  const dated = asOf ? ` using rates from ${niceDate(asOf)}` : "";
  return (
    ` This place charges in ${currencyName(native)}.` +
    ` You're seeing about what that comes to in ${currencyName(shown)}${dated}` +
    ` — the shop will take the ${native} price.`
  );
}

/**
 * The one visible line that says prices on this page have been converted, shown
 * under the menu header and only when they have been. It answers the two things
 * a reader needs — what the shop charges in, and what they're looking at — once
 * for the whole menu rather than on all 187 dishes.
 */
function convertedNote(record) {
  const native = venueCurrency(record);
  const shown = displayCurrency(record);
  if (shown === native) return null;
  return el("p", { className: "menu-currency-note" }, [
    el("span", { className: "menu-currency-ico", textContent: "≈", "aria-hidden": "true" }),
    el("span", {
      textContent:
        `Prices shown in ${currencyName(shown)}. ` +
        `${record.name} charges in ${currencyName(native)}.`,
    }),
  ]);
}

// The confidence note as an accessible disclosure: a small ⓘ button beside
// the venue name that reveals the note on tap/click (and on hover for mouse
// users, via CSS). A button + aria-expanded, not a bare `title`, so it works
// on touch. Returns [button, note] for the caller to place — the note must be
// a later sibling of the button for the hover reveal to work.
//
// Two tones off one control (ADR 0037). The amber one is a caution and says
// so; the blue one reports what was checked and when. BOTH state the currency
// — a reader wondering "is this NZD?" is looking at the prices, which is
// exactly where this sits.
//
// Both, since 2026-08-17. ADR 0037 stated the currency in two places, this
// control's blue tone and the About dialog, and in the amber tone in neither —
// so a venue whose menu needed a refresh named its currency nowhere on its own
// page. That was 39 of the 55 venues on the day it was measured. ROADMAP 23a
// took the fact out of About, where nobody was asking it; the way to do that
// without losing it was to close the amber gap rather than keep a second home
// open. Whether we re-read the menu recently has nothing to do with what the
// shop prices it in.
function caveatDisclosure(id, caveat, record, branch) {
  // Opening hours older than 6 months, or a phone number and address older than
  // 24, turn the control amber by themselves (owner, 2026-08-16): a fresh menu
  // must not lend its credit to hours nobody has looked at since.
  const aged = agedDetails(
    detailsVerification(record, branch),
    todayIn(venueTimezone(record)),
    Boolean(branch?.hours)
  );
  const warn = caveat.show || aged !== null;
  const label = caveat.show
    ? "Why this menu needs a refresh"
    : aged
      ? `${aged} may be out of date`
      : "When we last checked this menu";
  const [btn, note] = disclosure({
    noteId: `menu-caveat-${id}`,
    label,
    text: caveat.show
      ? cautionNote(caveat, record, branch, aged)
      : confidenceNote(caveat, record, branch, aged),
    // Shape first, colour second — see disclosure.js.
    glyph: warn ? "⚠" : "ⓘ",
  });
  if (!warn) {
    btn.classList.add("is-info");
    note.classList.add("is-info");
  }
  return [btn, note];
}

// How each method reads as something we DID, in the past tense, for the
// positive note. `verificationText`'s phrasing ("Read in store") heads the
// date line lower down; here the sentence needs a verb it can carry.
const CHECKED_PHRASE = {
  "in-store": "checked in store",
  "paper-menu": "read from the shop’s own menu",
  "official-site": "checked against the place’s own site",
  phone: "confirmed with the place by phone",
  // The two untrusted methods can never head the MENU half of this note —
  // refreshCaveat sends those to the amber tone. They reach it only via
  // `detailsVerified`, where a directory listing is often all there is for a
  // phone number, so they say plainly what they are rather than inheriting
  // the bare "checked" fallback and sounding first-party.
  "delivery-app": "taken from a delivery app",
  "third-party": "taken from a directory listing",
  // Says WHAT it is — a listing — so it cannot sound like the shop's own word
  // (ADR 0161). Only ever reaches the screen through `detailsVerified`.
  "google-maps": "read from its Google Maps listing",
};

/**
 * The reassuring half of the ⓘ: what we checked, when, and in what currency.
 * Built as a node rather than a string so the lead reads as a statement and
 * the currency line sits apart from it.
 *
 * The claims are kept separate on purpose. `verified` dates the MENU. It says
 * nothing about the phone number or the opening hours, so those are only
 * mentioned when `detailsVerified` gives them their own date — otherwise the
 * note stays quiet about them rather than borrowing the menu's credit.
 *
 * `branch` is the one whose details are being described: the nearest, which is
 * also the branch whose hours drive the open/closed status this reader is
 * looking at (locations.js `venueHours`). Describing one branch while the card
 * shows another's hours would be the same borrowed credit one level down.
 *
 * `aged` names the details that have aged out (temporal.js `agedDetails`), or
 * null. Then the note opens with THAT, and keeps the two dates apart even when
 * they are the same day: one of them is fine and the other is the warning.
 */
function confidenceNote(caveat, record, branch, aged) {
  const how = CHECKED_PHRASE[caveat.method] || "checked";
  const when = niceDate(caveat.date);
  const details = detailsVerification(record, branch);
  // Name the branch only when the reading is genuinely that branch's AND there
  // is more than one to tell apart — a lone branch's label ("Manners Street")
  // adds a distinction the reader doesn't have to make.
  const named =
    details?.scope === "branch" && isMultiLocation(record) && branch?.label ? branch.label : null;
  // What the reading speaks for depends on its source: a Maps listing speaks
  // for opening hours only (ADR 0161), so it never says phone or address.
  const claim = detailsClaim(details?.method);
  const whose = named ? `${claim} at ${named}` : claim;

  let lead = `Menu and prices ${how} on ${when}.`;
  if (details) {
    // Same day and same method is the common case — one reading of the shop,
    // recorded as the two facts it establishes. Say it as one sentence. Never
    // when the reading is one branch's, though: the merged sentence claims the
    // venue's details entire, which is exactly what per-branch provenance is
    // for not saying.
    if (!aged && !named && details.date === caveat.date && details.method === caveat.method && details.method !== "google-maps") {
      lead = `Menu, prices and the venue’s details — phone, address and opening hours — ${how} on ${when}.`;
    } else {
      const dHow = CHECKED_PHRASE[details.method] || "checked";
      lead =
        `Menu and prices ${how} on ${when}. ` +
        `${whose} ${dHow} on ${niceDate(details.date)}.`;
    }
  }

  return el("span", {}, [
    el("strong", {
      textContent: aged ? `⚠ ${aged} may be out of date. ` : "✅ Up to date. ",
    }),
    lead,
    aged ? " Check with the place before you go." : null,
    // Leading space is for the accessibility tree, not the layout: the span is
    // display:block so the space collapses visually, but without it a screen
    // reader runs the two sentences together ("…2026.All prices…").
    el("span", {
      className: "caveat-currency",
      // The venue's OWN currency, not the site's — there is no site currency
      // any more (ADR 0043). This is the sentence a reader looking straight at
      // the prices needs, which is why it sits here and not only in About.
      // When we're converting, it also has to say so, and how old the rate is:
      // an "about" figure presented without its date is a quote we can't honour.
      textContent: currencyLine(record),
    }),
  ]);
}

// What an untrusted source is, in the reader's words. Only the two methods the
// owner excluded appear here — the trusted four never reach this text.
const UNTRUSTED_SOURCE = {
  "delivery-app": "a delivery app",
  "third-party": "a third-party listing",
};

// One sentence per reason (ADR 0036). The reader is being asked to do the same
// thing every time — confirm at the counter — so only the *because* changes;
// three near-identical paragraphs would cost more attention than they repay.
// English on purpose, like every other caution here (see reo.js's safety note).
function caveatText(caveat) {
  const tail = "confirm with the place when you order.";
  if (caveat.reason === "untrusted") {
    // Naming the source is the whole point of the change: "we haven't checked"
    // and "someone else checked, and they mark prices up" are different risks.
    const src = UNTRUSTED_SOURCE[caveat.method] || "a third-party listing";
    return `⚠ These prices came from ${src}, not the place itself — ${tail}`;
  }
  if (caveat.reason === "stale") {
    // Deliberately not "over a year": VERIFY_MAX_AGE_MONTHS is meant to be
    // retuned, and the header prints the actual reading date right below this.
    return `⚠ It’s been a while since we read this menu — ${tail}`;
  }
  // "never" and "unknown-method" — nothing we can stand behind either way, and
  // the wording the screen has always shown.
  return `⚠ Menu items and prices need a refresh — ${tail}`;
}

/**
 * The amber note: the caution, then the currency. Built as a node for the same
 * reason `confidenceNote` is — the currency belongs on its own line rather than
 * run onto the end of a warning, and `currencyLine`'s leading space keeps the
 * two sentences apart in the accessibility tree where the block collapses it.
 * The caution's own wording is untouched (ADR 0036: one sentence per reason).
 */
function cautionNote(caveat, record, branch, aged) {
  return el("span", {}, [
    caveatText(caveat),
    el("span", { className: "caveat-currency", textContent: currencyLine(record) }),
    detailsLine(record, branch, aged),
  ]);
}

/**
 * What the amber caution adds about the phone, address and hours, as its own
 * line BESIDE it. Two cases earn one: details that have aged out, whoever they
 * came from, and a Google Maps hours reading of any age (ADR 0161) — never in
 * place of the caution. The caution is about the MENU ("never read");
 * the hours on the card beside it came from somewhere else, and McDonald's has
 * no menu reading at all, so without this line its hours would carry no source
 * on any screen. Only that one method is added here on purpose: every other
 * details reading already renders on the blue path, and widening this to them
 * would change the amber note on venues nobody asked about.
 */
function detailsLine(record, branch, aged) {
  const d = detailsVerification(record, branch);
  if (!aged && d?.method !== "google-maps") return null;
  const where =
    d.scope === "branch" && isMultiLocation(record) && branch?.label ? ` at ${branch.label}` : "";
  return el("span", {
    className: "caveat-details",
    // Leading space for the accessibility tree, as `currencyLine`'s has.
    textContent: ` ${detailsClaim(d.method)}${where} ${CHECKED_PHRASE[d.method] || "checked"} on ${niceDate(d.date)}${
      aged ? `, so ${aged.toLowerCase()} may be out of date` : ""
    }.`,
  });
}

// A pick is a reference to a dish on this same menu, written as a name today
// (see dish-id.js). It used to be looked up twice — once by name for the price
// and rating, once by slug for the anchor — so a pick could show one dish's
// price and jump to another's row. Both now go through the one resolver, which
// makes that disagreement impossible to express.
function renderPicks(r) {
  if (!r.picks?.length) return null;
  // Closed here before, by this viewer, with the ✕ below. Read through the same
  // store the dietary prefs come from, so the whole block is simply absent from
  // the render rather than hidden by a class — nothing to un-hide, and no dead
  // headings left in the accessibility tree.
  if (settings.get().picksClosed.includes(r.id)) return null;
  const list = el("div", { className: "picks-list" });
  const units = settings.get().units;
  for (const ref of r.picks) {
    const found = findDish(r, ref);
    const item = found?.item ?? null;
    // Unresolvable pick: no price, no rating, and a dead anchor — exactly what
    // it did before. validate.py is where a dangling pick gets caught; a menu
    // that has already shipped one still has to render.
    const href = `#dish-${item ? dishId(item) : slug(ref)}`;
    list.append(
      el("a", { className: "pick", href }, [
        // The dish's own name, so the chip cannot label itself differently from
        // the row it lands on. Identical to `ref` for every pick written as a
        // name, which today is all of them.
        el("span", { className: "pick-name", textContent: item ? dishText(item, "name", item.name, units) : ref }),
        item && item.price != null
          ? el("span", { className: "pick-price", textContent: money(item.price) })
          : null,
        // Optional curated household rating for this pick (static, from the
        // data; absent today — dormant until the owner supplies real values).
        curatedRating(item?.rating),
      ])
    );
  }
  const close = el(
    "button",
    {
      type: "button",
      className: "picks-close",
      "aria-label": "Hide these suggestions",
      "data-i18n-aria": "menu.picksClose",
    },
    [el("span", { "aria-hidden": "true", textContent: "✕" })]
  );
  const section = el("section", { className: "picks", "aria-label": "Our picks", "data-i18n-aria": "menu.picksAria" }, [
    el("div", { className: "picks-headrow" }, [
      el("h2", { className: "picks-head", "data-i18n": "menu.picksHead", textContent: "If it’s your first time, try…" }),
      close,
    ]),
    list,
  ]);
  close.addEventListener("click", () => closePicks(r.id, section));
  return section;
}

// Closing the block is remembered, so it writes to settings — and every
// settings write re-renders the whole menu (`reapply`, which is how an allergen
// change re-treats every dish live). Rebuilding the page under the reader's
// thumb to remove one block that has already gone is motion nobody asked for,
// so the removal is done here and the write is bracketed by a flag `reapply`
// honours — the same shape recipe.js uses for the ingredients fold.
let picksWrite = false;
function closePicks(venueId, section) {
  // Focus is standing on a button that is about to stop existing, and the
  // browser's answer to that is <body> — i.e. back to the top of the document
  // for anyone on a keyboard or a screen reader. Park it on whatever the block
  // was sitting above (the menu itself) so reading carries on from here.
  //
  // HIDDEN SIBLINGS ARE SKIPPED, and that is not defensive padding. This took
  // the immediate `nextElementSibling` until 2026-09-06, when the "Showing N of
  // M" line was inserted between the picks block and the menu. That line is
  // `hidden` whenever no filter is on, `.focus()` on a hidden element is a
  // no-op, and focus silently fell back to <body> — the exact failure the
  // handoff exists to prevent, reintroduced by a change nowhere near it.
  // picks_check caught it. Anything parked here must be something a reader can
  // actually land on.
  let after = section.nextElementSibling;
  while (after?.hidden) after = after.nextElementSibling;
  after = after ?? section.parentElement;
  section.remove();
  if (after) {
    after.tabIndex = -1;
    after.focus();
  }
  const next = new Set(settings.get().picksClosed);
  next.add(venueId);
  picksWrite = true;
  try {
    settings.set({ picksClosed: [...next] });
  } finally {
    picksWrite = false;
  }
  // Says WHAT was closed and HOW FAR it reaches. Without it the ✕ is a control
  // whose scope you can only learn by opening another place and checking.
  toast("Suggestions hidden for this place.");
}

// Deep-link chips for "goes well with": a same-record dish name, or a
// cross-record "id#Dish Name". Anchors match the dish li ids below.
//
// Only the same-record half can be resolved here: `r` is the one menu this page
// holds, and fetching another venue's record to resolve a chip would put a
// network round-trip behind a link. The cross-record half falls back to
// `slug(name)` and the target page's own resolver has the last word once you
// are there.
//
// ⚠️ That last clause was FALSE until 2026-09-08 (roadmap `490/100`, defect 5).
// `slug(name)` is the id of any dish that has not been given one, and 85 of
// 3,506 now have: for those the anchor matched no element and `findDish` — the
// resolver this sentence points at — could not recover it either, so the chip
// dead-ended. The recovery belongs at the destination, where the other record
// actually is, so `findDish` grew a final name-slug tier rather than this
// function growing a fetch.
function pairingLinks(refs, r) {
  const wrap = el("div", { className: "dish-pairs" }, [
    el("span", { className: "dish-pairs-label", "data-i18n": "menu.goesWith", textContent: "Goes well with" }),
  ]);
  for (const ref of refs) {
    const hash = ref.indexOf("#");
    const [id, name] = hash === -1 ? [null, ref] : [ref.slice(0, hash), ref.slice(hash + 1)];
    const here = id ? null : findDish(r, name)?.item;
    const anchor = here ? dishId(here) : slug(name);
    const href = id ? `restaurant.html?id=${id}#dish-${anchor}` : `#dish-${anchor}`;
    // Chip text stays the reference as written: a cross-record ref carries its
    // own display name after the "#" and there is nothing here to check it
    // against, so resolving only the local half would read as inconsistent.
    wrap.append(el("a", { className: "pair-chip", href, textContent: name }));
  }
  return wrap;
}

// Lazy-loaded, layout-stable dish photo (only when the item has one).
//
// A THUMBNAIL, not a hero. Shipped 2026-08-16 full-bleed at 4/3 and the owner
// hit the obvious problem within the hour: one dish filled a phone screen, so a
// menu became a photo gallery you had to scroll past to read. The row's job is
// name, description, tags, rating, heart, report and the order stepper — the
// photo is one of eight things competing for it, and the only one that had been
// given the whole width. It floats, so the text wraps beside it and the actions
// clear underneath, and it opens full-size on a tap for the times you do want
// to look properly.
//
// `object-fit: contain`, not `cover`: these are transparent cutouts trimmed to
// the food (ADR 0053), so cropping to fill a square eats the product.
//
// Where the dish has its own page (a recipe), the photo is a second way into
// it — it goes where the title goes (owner, 2026-11-18: "it should do the same
// thing as clicking on the title"), and the bigger photo moves to that page's
// hero. Kept out of the tab order and the accessibility tree: the title is the
// same link one stop later, and announcing it twice is noise. A restaurant
// dish has no page, so its photo still opens the viewer.
function dishPhoto(item, href = null) {
  if (!item.image) return null;
  const img = el("img", {
    className: "dish-photo",
    src: item.image,
    alt: item.alt || "",
    loading: "lazy",
    decoding: "async",
  });
  let button;
  if (href) {
    button = el("a", {
      className: "dish-photo-btn is-link",
      href,
      tabIndex: -1,
      "aria-hidden": "true",
    }, [img]);
  } else {
    button = el("button", {
      type: "button",
      className: "dish-photo-btn",
      "aria-label": `See a bigger photo of ${item.name}`,
    }, [img]);
    button.addEventListener("click", () => openPhoto(item.image, item.alt || ""));
  }
  // A photo that fails to load leaves a broken-image icon and the alt text
  // sprawling inside a 269 px empty box — measurably uglier than no photo at
  // all. And this is not the rare case: dish photos are runtime-cached, never
  // precached (ADR 0047 — they are excluded from the 300 KB first-visit budget
  // *because* they lazy-load), so the first offline visit to a menu hits it on
  // every row. Removing the element degrades to exactly the layout every menu
  // had before photos existed, which is a good layout.
  // Remove the BUTTON, not just the image: an empty tappable box that opens a
  // lightbox onto a picture that failed to load is worse than no photo.
  img.addEventListener("error", () => button.remove(), { once: true });
  return button;
}

// `r` carries the kind, so the row no longer needs to be TOLD what it is
// rendering — the old `isRecipes` boolean was a second copy of a fact already
// in the arguments, and a second copy is a thing that can disagree.
function renderDish(
  item,
  r = null,
  avoid = EMPTY_SET,
  section = null,
  dietary = EMPTY_SET,
  onConfigured = null
) {
  const kind = kindOf(r);
  // Your own recipes are listed on Cook at Home's page (roadmap 510/300) but
  // belong to the virtual collection `u:mine`: that is the venue their heart,
  // rating, note and recipe page are all keyed under (recipes.js), so a row's
  // identity comes from the ROW, never from the page it happens to sit on. One
  // test — `isPersonalId` on the dish id, a shape a published id can never
  // take — decides the owner label and every key below.
  const ownKind = isPersonalId(dishId(item)) ? "mine" : null;
  const collectionId = ownKind ? MY_RECIPES : r?.id ?? null;
  // The price slot doubles as a recipe meta chip (serves · time). A value that
  // is OUR estimate (ADR 0125) carries a "~": most recipes gained one from
  // data/estimates/, and a bare number would present our guess as the recipe's
  // own. The mark was the word "about" until the owner ruled "~" (2026-09-29,
  // ADR 0141). A screen reader still hears "about" — "~" alone is read as
  // "tilde" or skipped, depending on the reader's punctuation setting.
  // The time is prep + cook (owner ruling 2026-09-28, roadmap 36a): `time` on
  // five bakes is the oven time alone and read as the whole job. `time` stays
  // only as the fallback for a recipe that lacks either half.
  const approx = (on) => (on
    ? [el("span", { textContent: "~", "aria-hidden": "true" }),
       el("span", { className: "sr-only", textContent: "about " })]
    : []);
  const servesEst = Array.isArray(item.estimated) && item.estimated.includes("serves");
  const total = kind.itemsHaveRecipeFields ? totalTime(item) : null;
  const timeBit = total ? [...approx(total.estimated), total.value] : item.time ? [item.time] : null;
  const metaBits = kind.itemsHaveRecipeFields
    ? [item.serves ? ["Serves ", ...approx(servesEst), String(item.serves)] : null, timeBit].filter(Boolean)
    : [];
  const aside = !kind.hasPrices
    ? metaBits.length
      ? el("span", { className: "dish-meta" }, metaBits.flatMap((b, i) => (i ? [" · ", ...b] : b)))
      : null
    : el("span", {
        // Three states, not two. A dash has always meant "this one varies —
        // ask" (market fish, P.O.A). A dish we simply failed to read gets a
        // "?" instead, so the reader can tell the shop's uncertainty from
        // ours; the row below says which and what would fix it (needs.js).
        className: priceUnknown(item) ? "dish-price is-unknown" : "dish-price",
        textContent:
          item.price != null ? money(item.price) : priceUnknown(item) ? "?" : "—",
      });
  // What the price is FOR ("each", "per person", "per 100 g"; roadmap 200/170, ADR
  // 0166), after a number only: "$7 each" reads as such, and a dash with "each"
  // after it would claim a price we do not have. Words, in the price's own span so
  // a screen reader hears "seven dollars each" as one thing.
  // "per 100 g" gains a US reader's figure beside it (ADR 0176); the cart keeps the venue's words.
  const unit = item.price != null ? (isRecipeKind(r) ? unitWords(item) : venueText(unitWords(item), settings.get().units)) : "";
  const paintPrice = (amount) => {
    if (!aside || !aside.classList.contains("dish-price")) return;
    aside.replaceChildren(
      money(amount),
      ...(unit ? [el("span", { className: "dish-unit", textContent: ` ${unit}` })] : []),
    );
  };
  if (unit) paintPrice(item.price);

  // Some venues take orders by number; render that code as a distinct badge
  // rather than run into the title (it's kept out of `name` in the data).
  const codeBadge = item.code
    ? el("span", {
        className: "dish-code",
        textContent: `#${item.code}`,
        title: "Order number",
      })
    : null;

  // What to lead with, and what to show beneath it (ADR 0044). For the ~all
  // records carrying no translations this is exactly `item.name` and an empty
  // list, and the markup is unchanged from before.
  const venueLang = venueLanguage(r);
  const lead = preferred(item, "name", venueLang) ?? { text: item.name, lang: venueLang };
  // A restaurant dish's own measures, in the reader's units BESIDE the menu's words
  // (ADR 0173). Drawn text only: the heart, the rating, the order line, the share
  // text and every `item.name` below stay the venue's words. A recipe has its own
  // page and its own conversion (ADR 0170/0172), so it is not rewritten here.
  const units = settings.get().units;
  const shown = (field, text) => (isRecipeKind(r) ? text : dishText(item, field, text, units));
  const leadText = shown("name", lead.text);
  const otherNames = alternates(item, "name", venueLang);

  // A recipe's name links to its own full page; a restaurant dish is plain
  // text (its detail already lives inline on the menu).
  //
  // `lang` on every one of these is a WCAG 2.2 AA 3.1.2 requirement, not a
  // nicety: unmarked, a screen reader reads Thai with English pronunciation
  // rules. The link carries the dish's id, never a translated rendering —
  // identity is one string per dish and recipe.js resolves the same one.
  // "My recipe" after the name, as the order-number badge is: words in the
  // heading, so a screen reader says it with the dish (the one label, shared
  // with Favourites and the recipe page).
  const ownerBadge = ownKind ? ownerLabel(ownKind) : null;
  const itemHref = kind.itemPage && collectionId
    ? `${kind.itemPage}?id=${collectionId}&dish=${dishId(item)}`
    : null;
  const nameEl =
    itemHref
      ? el("h3", { className: "dish-name", lang: lead.lang }, [
          el("a", {
            className: "dish-name-link",
            href: itemHref,
            textContent: leadText,
          }),
          codeBadge,
          ownerBadge,
        ].filter(Boolean))
      : el("h3", { className: "dish-name", lang: lead.lang }, [
          el("span", { className: "dish-name-text", textContent: leadText }),
          codeBadge,
          ownerBadge,
        ].filter(Boolean));

  // The name as the menu on the wall writes it, so you can point at it. A
  // separator between renderings, never before the first one.
  const alsoKnown = otherNames.length
    ? el(
        "p",
        { className: "dish-name-alt" },
        otherNames.flatMap((n, i) => [
          i ? el("span", { className: "dish-name-sep", "aria-hidden": "true", textContent: " · " }) : null,
          el("span", { lang: n.lang, textContent: n.text }),
        ]).filter(Boolean)
      )
    : null;

  const head = el("div", { className: "dish-head" }, [nameEl, aside]);
  // Note: li.append() below stringifies null, so only push real nodes.
  const children = [head];
  if (alsoKnown) children.push(alsoKnown);
  // Your personal rating sits directly under the name — it's an identity mark on
  // the dish, so it reads clearest there and stays clear of the heart/Add action
  // cluster below (side by side the two were mistaken for one control). dishEntry
  // is shared with the actions row.
  const dishEntry = r
    ? {
        type: "dish",
        venueId: ownKind ? MY_RECIPES : r.id,
        venueName: ownKind ? MY_RECIPES_NAME : r.name,
        name: item.name,
        // What the heart and the rating key off. `name` stays because it is
        // what the favourites view prints; without the id, three dishes called
        // "Cheeseburger" shared one heart between them.
        dishId: dishId(item),
        // Stored on the heart and the rating — identity, not capability.
        isRecipe: isRecipeKind(r),
      }
    : null;
  if (dishEntry) {
    children.push(el("div", { className: "dish-rating" }, [ratingControl(dishEntry, item.name)]));
  }
  // The photo goes in FIRST, ahead of the name row, and that position is the
  // whole point (owner, 2026-08-16: "aligning the top of the photo roughly with
  // the top of the dish title, not below the rating as it is now"). A float
  // starts on the line where it is declared, so appended after the rating it
  // began a line down and the title sat above it rather than beside it. Nothing
  // about the reading order changes — a float is taken out of flow, and it
  // carries its own accessible name — but the picture now starts level with the
  // name it belongs to.
  const photo = dishPhoto(item, itemHref);
  if (photo) children.unshift(photo);
  if (item.desc) {
    const d = preferred(item, "desc", venueLang) ?? { text: item.desc, lang: venueLang };
    children.push(el("p", { className: "dish-desc", lang: d.lang, textContent: shown("desc", d.text) }));
  }
  // The venue's minimum order, in words, where the reader decides to add (roadmap
  // 200/170, ADR 0166): "Minimum 3" — or "Minimum 2 people" where the quantity is
  // a head-count. The rule is also enforced by the stepper; the words are why.
  const minSaid = kind.hasPrices ? minWords(item) : "";
  if (minSaid) children.push(el("p", { className: "dish-min", textContent: minSaid }));
  // Above the tags, below the description: it qualifies what we just told you
  // about this dish, so it reads as a footnote to the description rather than
  // as another property of the food.
  const needs = needsRow(item, r?.id ?? "x");
  if (needs) children.push(needs);
  // ⚠️ NOTHING RENDERS `item.prices` HERE, and that is deliberate.
  //
  // A line reading "$25 on Delivereasy — about 25% more" shipped under every
  // dish on 2026-09-06 and the owner removed it the same day: *"this is not how
  // we are going to show pricing variances over time, per channel, delivered vs
  // in-store… this is just you dumping more content in the UI."* He is right
  // that the ruling he gave was about the DATA MODEL (ADR 0089) — how a record
  // holds two prices honestly — and that putting a second price on all 48 rows
  // was a rendering decision nobody asked for.
  //
  // The data stays; it is correct and it cost a real reading to get. How a
  // reader is ever shown price variance — over time, per channel, delivery
  // against the counter — is its own piece of design work and is not this.
  // THE CHIP ROW IS REBUILT FROM THE COMPOSED TAGS, not written once from
  // `item.tags` (roadmap 200/060, owner-ruled 2026-09-07). It shipped as a
  // build-once row, so ticking Salmon on a `v` pizza left a green `Veg` chip
  // sitting beside a warning saying it is no longer vegetarian — three surfaces
  // (chips, `dataset.tags`, `dish-flagged`) carrying two meanings of "this
  // dish", with nothing on screen saying which was in force.
  //
  // The container is created unconditionally because a dish with NO tags can
  // GAIN one by configuration — satay on a plain kebab — and there would
  // otherwise be nowhere to put it. `.dish-tags:empty` is display:none in
  // app.css so an untagged, unconfigured row is laid out exactly as before.
  const tags = el("div", { className: "dish-tags" });
  // Flicker guard: the row must not visibly rebuild on every tap, and most taps
  // change no tag at all (a free sauce that carries none, a pick-one swapped for
  // another with the same tags). Compare the painted list and do nothing when it
  // has not moved; when it HAS, `replaceChildren` swaps it in one paint.
  // (The guard lives in tagRow, which also keeps the row's "show all" open
  // across repaints — configuring a dish must not fold up what the reader
  // unfolded.)
  const chipRow = tagRow(tags, {
    avoid,
    dietary,
    notes: item.tagNotes,
    base: item.tags,
    recipe: isRecipeKind(r),
    idPrefix: `tip-${r?.id ?? "menu"}-${dishId(item)}`,
    // The "may contain" tier (ADR 0136): a line in every tip, and a chip only
    // for a reader who flagged it. Never fed to dishFlagged — the row accent
    // is PRESENT-only by the same ruling.
    trace: traceEntries(item),
  });
  const paintChips = (list) => chipRow.paint(list);
  paintChips(item.tags);
  children.push(tags);
  if (kind.itemsHaveRecipeFields && (item.ingredients?.length || item.steps?.length)) {
    children.push(renderRecipeDetail(item));
  }
  if (item.goesWith?.length) {
    children.push(pairingLinks(item.goesWith, r));
  }
  // Actions: a ♥ on every dish (restaurant + recipe); a quantity stepper on
  // restaurant dishes only — Cook at Home is for cooking, not an order to
  // read down the phone.
  let plainStepper = null;
  let plainStepperMeta = null;
  let plainStepperKey = JSON.stringify([item.price ?? null, [], false]);
  // What the picker last said about the row's own ＋ Add: the chosen variant
  // (ADR 0133) and whether a required choice is still open (ADR 0156). Kept
  // together because either one rebuilds the stepper.
  let plainVariant = null;
  let plainGate = null;
  let plainCarry = null;
  // Set once the picker exists (it is built after this row's stepper). Pressing
  // the row's ＋ Add opens a must-see picker (ADR 0159) — every size ladder and
  // any group flagged `mustSee` — so a choice made for the reader is not missed.
  let revealPicker = null;
  const openMustSee = () => revealPicker?.();
  const restepPlain = () => {
    if (!plainStepper || !plainStepperMeta) return;
    // Rebuilt only when something moved: a stepper subscribes to the order
    // store for life, so one per tap on the same state would pile up.
    // The picker's `carry` (variant + required choices) supersedes the bare
    // variant once it has spoken; both are the same thing for a dish with no
    // required group.
    const st = plainCarry ?? plainVariant;
    const key = JSON.stringify([st?.price ?? item.price ?? null, st?.options ?? [], plainGate?.reason ?? false]);
    if (key === plainStepperKey) return;
    plainStepperKey = key;
    const next = dishStepper(
      st ? { ...plainStepperMeta, price: st.price, options: st.options } : plainStepperMeta,
      plainGate,
      openMustSee,
    );
    plainStepper.replaceWith(next);
    plainStepper = next;
  };
  if (r) {
    // ⚑ leftmost, furthest from the primary "Add" — a report is a rare,
    // deliberate action and must never be a mis-tap of the order stepper. Venue
    // dishes only: a recipe has no price or venue to correct, and its feedback
    // route is the ⋯ menu (ADR 0028).
    const actions = el("div", { className: "dish-actions" }, [
      kind.canReport ? dishReportButton(r, item) : null,
      heartButton(dishEntry, item.name),
    ]);
    if (kind.canOrder) {
      // Kept so a chosen VARIANT (roadmap 28m) can swap it: the row's ＋ Add
      // orders the plate the row is showing the price of.
      plainStepperMeta = {
        venueId: r.id,
        venueName: r.name,
        phone: r.phone,
        name: item.name,
        // The order line keys on the id; `name` is what the tally reads out
        // and what gets read down the phone, so both travel.
        dishId: dishId(item),
        price: item.price ?? null,
        // The least the venue takes (ADR 0166). Read by the stepper to start a
        // new line there; never stored on the line itself. Omitted when there is
        // none, so a plain dish's meta is the shape it has always been.
        ...(minQtyOf(item) > 1 ? { minQty: minQtyOf(item) } : {}),
        // The venue's own currency, stored on the line. An order can span
        // venues in different countries, and a line that does not say what
        // its number is in defaults to NZD — so a London price renders as
        // "$8.95" beside a Wellington one and the two look addable.
        currency: venueCurrency(r),
      };
      plainStepper = dishStepper(plainStepperMeta, null, openMustSee);
      actions.append(plainStepper);
    }
    children.push(actions);
  }
  // A dish carrying an allergen the viewer flagged gets a warning accent so it
  // stands out while scanning — surfacing our tag, never asserting safety. Same
  // predicate the live re-apply uses (dietary.js), so a settings change can't
  // leave a stale highlight behind.
  const hasFlagged = dishFlagged(item.tags, avoid);
  const itemModifier = labelsOf(r).itemModifier;
  const cls =
    (itemModifier ? `dish ${itemModifier}` : "dish") + (hasFlagged ? " dish-flagged" : "");
  const li = el("li", { className: cls, id: `dish-${dishId(item)}` });
  // Two fields, two jobs. `data-name` is the haystack the in-menu text filter
  // matches against — the reader typed a name, not an id — and stays lowercased
  // for that. `data-dish-id` is the row's identity, the same string as the DOM
  // id, so anything wanting to address one particular "Cheeseburger" of three
  // can, without parsing the id off the element.
  // Lower-cased AND macron-folded (search.js), so "kumara" narrows to
  // "Kūmara fries" here as it does in the home search.
  li.dataset.name = foldSearchText(item.name);
  li.dataset.dishId = dishId(item);
  // Include ingredients in the search haystack so "lemon" finds the pasta.
  li.dataset.desc = foldSearchText(
    [item.desc, ...ingredientKeys(item.ingredients)].filter(Boolean).join(" ")
  );
  li.dataset.tags = (item.tags || []).join(" ");
  // The dietary vocabulary this dish answers to, folded for matching. It is
  // what makes typing "vegan" narrow the menu to the vegan dishes WITHOUT a
  // control existing (owner-ruled 2026-09-06): search is the filter, so the
  // words a reader would search by have to be in the haystack. Labels and the
  // aliases people actually type — "veg", "gf", "coeliac", "plant based".
  li.dataset.terms = foldSearchText(dietTerms(item.tags));
  li.append(...children);

  // Add-ons hang off the row rather than sitting in the actions bar: choosing
  // sauces is a considered act, and the ＋ Add beside it is a one-tap one.
  // Configuring the dish rewrites BOTH the flagged treatment and dataset.tags,
  // because applyView() re-reads dataset.tags for the live diet filter — a dish
  // configured out of "vegan" must dim with the rest of them, not linger
  // looking like a match (ADR 0048 §3).
  if (r && kind.canOrder) {
    const picker = dishAddOns(r, section, item, (composed) => {
      li.dataset.tags = composed.join(" ");
      li.classList.toggle("dish-flagged", dishFlagged(composed, avoid));
      // ⚑ THE THIRD SURFACE, wired 2026-09-07 (roadmap 200/060). `dataset.tags`
      // and `dish-flagged` have followed the configuration since ADR 0048 §3;
      // the chips did not, so a dish the warning had just called non-vegetarian
      // went on wearing a green `Veg`. One truth on the row now.
      paintChips(composed);
      // ⚑ FIXED 2026-09-06. ADR 0048 §3 requires that a dish configured out of
      // an active dietary filter "must dim with the rest of them, not linger
      // looking like a match" — and until this line that was documented and
      // never wired. The callback rewrote dataset.tags and stopped; the class
      // that expresses the mismatch is set by applyView, which nothing called.
      // So the row went on looking like a match until the reader happened to
      // type in the search box or toggle a chip. `addon_check` never saw it
      // because it never turns a dietary filter on, and `device_check` never
      // saw it because it never configures a dish. Found by focus_check, which
      // is the first check to do both at once.
      onConfigured?.();
    }, (variant) => {
      // A dish with sizes (a `selects` group, ADR 0130/0133): the row's price
      // IS the chosen variant's whole `dishPrice` — never the dish's price plus
      // it — so choosing Large changes the number the reader is looking at.
      // The row's own ＋ Add follows, so it orders the plate whose price is
      // printed beside it; for the default that is the plain dish, unchanged.
      paintPrice(variant.price);
      plainVariant = variant;
      restepPlain();
    }, (gate, carry) => {
      // A required choice still open (ADR 0156): the row's own ＋ Add must not
      // order the dish without it, any more than the picker's can.
      plainGate = gate;
      plainCarry = carry;
      restepPlain();
    });
    if (picker) {
      li.append(picker.node, picker.live);
      revealPicker = picker.reveal;
    }
  }
  return li;
}

function renderRecipeDetail(item) {
  const body = [];
  // The credit renders here too, not only on the recipe's own page: 37e took
  // "adapted from the Edmonds cookbook" OUT of the description, and the
  // description is what this row shows. One screen rendering the field would
  // have quietly deleted the fact from the other.
  if (item.attribution) {
    body.push(el("p", { className: "recipe-credit", textContent: item.attribution }));
  }
  const blocks = ingredientBlocks(item.ingredients);
  // The same reader's measures the recipe's own page shows (ADR 0170). Unscaled
  // here, so no scaler verdict: a line with no US spelling simply stays as the
  // recipe wrote it, and the page it opens into is where that is marked.
  const units = settings.get().units;
  if (blocks.length) {
    body.push(el("h4", { className: "recipe-head", "data-i18n": "recipe.ingredients", textContent: "Ingredients" }));
    for (const block of blocks) {
      // No ticks on this surface — this row is a preview, and the tick boxes
      // live on the recipe's own page (ADR 0067). It still has to render a
      // component's lines under their heading, or a grouped recipe reads as one
      // undifferentiated list here and a structured one there.
      if (block.component) {
        body.push(el("h5", { className: "ingredient-component", textContent: block.component }));
      }
      const ul = el("ul", { className: "ingredients" });
      for (const line of block.lines) {
        // No ⓘ on an ingredient here (owner, 2026-09-29, ADR 0139): this row
        // is a preview, a note's panel had no room to open in it, and the note
        // still reads behind its ⓘ on the recipe's own page.
        const li = el("li", { textContent: convertQuantities(line.text, units) });
        ul.append(li);
      }
      body.push(ul);
    }
  }
  if (item.steps?.length) {
    // Oven temperatures live inside the step text, so an imperial reader gets
    // the °C swapped for °F as the step is built (units.js, ADR 0029). The
    // stored recipe is untouched; a settings change re-runs this whole render.
    const ol = el("ol", { className: "method" });
    for (const step of item.steps) {
      ol.append(el("li", { textContent: convertStep(step, units) }));
    }
    body.push(el("h4", { className: "recipe-head", "data-i18n": "recipe.method", textContent: "Method" }), ol);
  }
  // No "Start cooking" here (owner, 2026-09-29: "don't show the 'Start
  // cooking' button to keep the UX simple"; ADR 0139 supersedes 0034 §6's
  // second entry point). The recipe's own page is the one way into cook mode.
  return el("details", { className: "recipe-detail" }, [
    el("summary", { className: "recipe-summary", "data-i18n": "recipe.detail", textContent: "Ingredients & method" }),
    el("div", { className: "recipe-body" }, body),
  ]);
}

function render(r) {
  pageRecord = r;
  document.title = `${r.name} — Faves`;
  const kind = kindOf(r);
  const allItems = r.menu.flatMap((s) => s.items);

  root.replaceChildren();
  root.classList.remove("menu-twocol");
  root.setAttribute("aria-busy", "false");
  // A prior render's compact bar (body-level, so replaceChildren misses it).
  document.querySelector(".contact-bar")?.remove();
  document.body.classList.remove("contact-bar-open");
  root.append(renderHeader(r));

  // Contact + order info. Its own column on wide screens; stacked under the
  // header on a phone. Recipe collections have no contact/order.
  const aside = kind.hasContactCard ? renderAside(r) : null;
  if (aside) root.append(aside);

  // Mobile: pin a compact call/status bar once the full card scrolls away.
  // Body-level (like the FAB) so its fixed position is viewport-relative, and
  // translated here since the boot's translate() only scopes to `root`.
  if (aside) {
    const bar = compactContactBar(r);
    if (bar) {
      document.body.append(bar);
      translate(bar);
      initContactBar(bar, aside.querySelector(".contact-card"));
    }
  }

  // The menu proper lives in its own block so it can sit left of the aside in
  // the two-column layout (and so nothing else needs to know about the grid).
  const main = el("div", { className: "menu-main" });
  root.append(main);

  // Built here, appended below the controls (owner ruling, 2026-08-17: the
  // search field goes above this block on every page that has both). Search is
  // the thing a returning reader came for and it was sitting under a block of
  // suggestions aimed at a first-time one.
  const picks = renderPicks(r);

  // Stub / empty menu: show a friendly note instead of empty controls. Stay
  // single-column — there's no menu to sit beside the info column.
  if (allItems.length === 0) {
    // No toolbar is built on this path at all, so the picks go straight under
    // the header — there is nothing for them to sit below.
    if (picks) main.append(picks);
    // Whole-string i18n keys per variant — the engine swaps complete strings.
    // A kind with a note of its own wins; otherwise the venue wording, which
    // turns on whether we hold a number to call rather than on the kind.
    const own = labelsOf(r).emptyMenuNote;
    const [key, note] = own
      ? [own.key, own.text]
      : r.phone
        ? ["menu.stubCall", "Full menu coming soon — call ahead to order in the meantime."]
        : ["menu.stub", "Full menu coming soon."];
    main.append(el("p", { className: "menu-status", "data-i18n": key, textContent: note }));
    return;
  }

  // A venue with a real menu + an info column gets the two-column grid on wide
  // screens (the CSS gates it by width; the class just opts this page in).
  if (aside) root.classList.add("menu-twocol");

  // Search + section nav share one sticky toolbar so both stay reachable
  // while scrolling a long menu (was: search scrolled away, only the nav
  // stuck). Dietary chips sit just below it and scroll with the content
  // they filter — keeping the pinned chrome light.
  const search = el("input", {
    type: "search",
    className: "menu-search",
    placeholder: labelsOf(r).searchPlaceholder.text,
    autocomplete: "off",
    "aria-label": "Search this menu",
    "data-i18n-ph": labelsOf(r).searchPlaceholder.key,
    "data-i18n-aria": "menu.search.aria",
  });
  // Custom clear ✕, same as the home search (the native type=search clear is
  // WebKit-only and absent on mobile). Shown whenever the field has any text.
  const searchClear = el(
    "button",
    { type: "button", className: "search-clear", hidden: true, "aria-label": "Clear search", "data-i18n-aria": "search.clear" },
    [el("span", { "aria-hidden": "true", textContent: "✕" })]
  );
  const searchField = el("div", { className: "menu-search-field" }, [search, searchClear]);

  // Personal food preferences (settings.js): the viewer's dietary needs
  // pre-select the matching menu chips, and flagged allergens shout below.
  // Halal/Kosher add their warnings to the flagged set HERE, through the one
  // dietary.js function the recipe page and the picker also read — and this
  // render() is what the live re-apply re-runs, so both paths get it (ADR 0140).
  const all = settings.get();
  const prefs = all.diet;
  const avoid = effectiveAvoid(prefs.avoid, all.foodPrefs);
  const preselect = declaredClaims(prefs.dietary, all.foodPrefs);

  // Hearted dishes at THIS venue, by dish id (ADR 0051 — never by name, or the
  // three "Cheeseburger" rows would match together). Recomputed rather than
  // cached because the reader can heart a dish while "favourites" is typed, and
  // the row must leave or arrive on the spot.
  const favouriteIds = () => favouriteDishIds(favourites.dishes(), r.id);

  // THERE IS NO CHIP ROW. Owner-ruled 2026-09-06, after seeing one:
  // *"I hate the chips for favourites, vegetarian, vegan etc. lose them."*
  //
  // The ask was never a control. It was: **the search box filters the dishes.**
  // *"If I search vegan then it should hide all the non vegan dishes leaving me
  // with a shorter list to review."* So the whole feature is that `applyView`
  // below matches a dish's DIETARY VOCABULARY and its hearted state as well as
  // its name and description — type "vegan", get the vegan dishes; type
  // "favourites", get the hearted ones. One box, no new furniture, and nothing
  // to discover.
  //
  // The chips were me answering a question he had not asked, and they cost a
  // row of chrome on a screen whose pinned band was already measured as
  // contested (Theme 29: the order pill owning 82.5% of a chip's tap at large
  // text). Do not bring them back without him asking for them by name.
  const nav = el("nav", { className: "section-nav", "aria-label": "Menu sections", "data-i18n-aria": "menu.sections.aria" });
  const navScroll = el("div", { className: "section-nav-scroll" });
  nav.append(navScroll);

  const toolbar = el("div", { className: "menu-toolbar" }, [searchField, nav]);
  main.append(toolbar);
  // Search and the jump-nav are the controls; the picks are content, and they
  // go after. Splitting the controls to slot content into the middle of them is
  // what made the search hard to find in the first place.
  if (picks) main.append(picks);
  // Theme 26a: this venue's saved orders, below the picks and above the menu —
  // after the controls for the reason above. Hides itself when there are none.
  if (kindOf(r).canOrder) main.append(savedOrdersPanel(r));

  const menuWrap = el("div", { className: "menu-sections" });
  const sectionEls = [];

  // ⚠️ EVERYTHING applyView() TOUCHES IS DECLARED BEFORE THE SECTION LOOP, and
  // that is load-bearing rather than tidy. `dishAddOns` calls its own
  // `refresh()` once at construction to publish a dish's starting tags, so the
  // onConfigured hook passed into renderDish below fires DURING the loop —
  // before any `const` declared after it has initialised. Declaring these
  // afterwards put them in the temporal dead zone, applyView threw a
  // ReferenceError on the first venue that has add-on groups, and the whole
  // menu fell back to nothing. Add a new element applyView reads? Declare it
  // here, not down there.
  const noResults = el("p", { className: "menu-status", hidden: true, "data-i18n": "menu.noMatch", textContent: "No dishes match." });
  // The line that keeps a narrowing honest (ADR 0088). `role="status"` so a
  // screen reader is told the count changed without the focus moving —
  // pressing a chip and hearing nothing is the version of this that fails
  // silently for the people who can least afford it.
  const countText = el("span", { className: "menu-count-text" });
  const showAll = el(
    "button",
    { type: "button", className: "menu-count-clear", "data-i18n": "menu.showAll", textContent: "Show all" }
  );
  const countLine = el(
    "p",
    { className: "menu-count", role: "status", "aria-live": "polite", hidden: true },
    [countText, showAll]
  );
  /** Does the typed query mean "the ones I hearted"? Kept to words that could
   *  not plausibly be a dish, so a menu selling a "Favourite Fried Rice" is
   *  still findable by name — the prefix must be at least 3 characters, which
   *  is why "fav" works and "f" does not. */
  const FAV_WORDS = ["favourites", "favourite", "favorites", "favorite", "faves", "hearted"];
  const wantsFavourites = (q) => q.length >= 3 && FAV_WORDS.some((w) => w.startsWith(q));
  // When a section is served (Theme 28c). Read ONCE for the whole menu, off the
  // venue's own clock via the same route every other screen uses — never the
  // device clock, or a reader overseas is told a Wellington brunch is on at
  // 3am. The timezone and the hours are resolved from the SAME origin so they
  // describe one branch: a null `served` open means "from opening", and
  // opening times and clocks from two different branches would resolve it to a
  // time neither branch keeps.
  const servedOrigin = recallOrigin();
  const servedTz = venueTimezone(r, servedOrigin);
  const servedHours = venueHours(r, servedOrigin);
  // What this record's canonical strings are written in — the same value each
  // dish row resolves for itself, read once here for the section headings.
  const venueLang = venueLanguage(r);
  const servedNow = nowIn(servedTz);
  const sectionUnits = settings.get().units;
  for (const section of r.menu) {
    // A section whose rows are all offered as add-ons is not shown twice
    // (owner ruling, 2026-08-16). The rows stay in the data — a shared order
    // link naming "Extra halloumi" still decodes, and validate.py guarantees
    // every one of them is reachable as an option before the flag is allowed.
    if (section.addOnsOnly) continue;
    // The anchor comes from the section's STORED id, never from its heading
    // (ADR 0058). ADR 0057 renamed six headings and invalidated every deep link
    // to them in the same commit; an id computed from a display name is not an
    // identity. The slug fallback is fail-soft only — it runs for a record that
    // has already failed validate.py's gate, and exists so one missing field
    // costs a link rather than the whole page. Same reasoning as `dish_id()`.
    const id = `section-${section.sectionId || slug(section.section)}`;
    // The heading in the reader's language where the record offers one (ADR
    // 0044), and every other rendering beneath it — exactly what a dish's name
    // and description already do. `validate.py` has accepted `translations` on a
    // section since ADR 0044 and ARCHITECTURE.md says why ("a heading is read
    // before any dish under it"); nothing rendered it until 2026-09-08, so a
    // Thai menu handed an English reader translated dishes under an
    // untranslated heading (roadmap `490/100`, defect 4).
    //
    // Safe to translate BECAUSE of ADR 0058: the anchor above comes from the
    // stored `sectionId`, so the words in the heading are display text and
    // nothing links to them. That is exactly why a dish's `name` is NOT
    // translated in the same sense — its slug is the dish's identity.
    // For the ~all records carrying no translations, `lead.text` IS
    // `section.section` and `others` is empty, so the markup does not move.
    const secLead0 = preferred(section, "section", venueLang) ?? {
      text: section.section,
      lang: venueLang,
    };
    // A heading and its notes carry a measure beside the venue's words like a dish's
    // name does ("Beer (330ml [11 fl oz])", ADR 0176). The jump chip reads the same
    // text as the heading it lands on. A recipe collection has its own page-level conversion.
    const secShow = (t) => (isRecipeKind(r) ? t : venueText(t, sectionUnits));
    const secLead = { ...secLead0, text: secShow(secLead0.text) };
    const secOthers = alternates(section, "section", venueLang).map((n) => ({ ...n, text: secShow(n.text) }));
    navScroll.append(
      el("a", {
        className: "section-link",
        href: `#${id}`,
        lang: secLead.lang,
        textContent: secLead.text,
      })
    );
    const dishes = el("ul", { className: "dish-list" });
    for (const item of section.items)
      // The last argument re-runs the view when an add-on choice changes what
      // the dish claims. applyView is a hoisted declaration further down this
      // same scope, so it is defined by the time any reader can click.
      dishes.append(renderDish(item, r, avoid, section, preselect, () => applyView()));
    // Subtext under the heading, never inside it (ADR 0057). The heading string
    // is also the jump-nav chip, so "Brunch (served till 2pm)" costs 24 chars of
    // a horizontal strip the reader scrolls with a thumb; the qualifier belongs
    // where it is read once, not where it is scanned.
    // The two notes stack rather than being joined: they are separate facts from
    // separate sources — `section.note` is what the venue prints beside the
    // heading, `available.note` is why the section is on the menu at all
    // ("The Borough's entry in Burger Wellington"). Joining them with a
    // separator would assert they are one statement. No venue carries both yet.
    const notes = [section.note, section.available?.note]
      .filter((n) => typeof n === "string" && n.trim())
      .map((n) => el("p", { className: "section-note", textContent: secShow(n.trim()) }));
    // The structured serving window, phrased like the venue's own hours table,
    // and — when the venue's clock is outside it — a quiet marker saying so and
    // when it is next on. It ANNOTATES: the section stays, its dishes stay
    // readable, and `#section-<id>` still resolves at 1am (hours.js, "When a
    // SECTION is served"). Both are real text in the accessibility tree, not a
    // colour or a ::before, because "not right now" is the whole message.
    const servedLine = servedText(section.served);
    if (servedLine) {
      notes.unshift(el("p", { className: "section-note section-served", textContent: servedLine }));
    }
    const marker = section.served
      ? notServedText(servedStatus(section.served, servedNow, servedHours))
      : null;
    if (marker) {
      notes.push(
        el("p", { className: "section-note section-not-served" }, [
          el("span", { className: "section-not-served-ico", textContent: "🕐", "aria-hidden": "true" }),
          el("span", { className: "section-not-served-text", textContent: marker }),
        ])
      );
    }
    // The other renderings sit under the heading, above the notes — the same
    // place, and the same shape, as a dish's `.dish-name-alt` line. `lang` on
    // each is WCAG 2.2 AA 3.1.2, not decoration: unmarked, a screen reader
    // pronounces a Thai heading with English rules.
    const secAlt = secOthers.length
      ? el(
          "p",
          { className: "section-title-alt" },
          secOthers
            .flatMap((n, i) => [
              i ? el("span", { className: "dish-name-sep", "aria-hidden": "true", textContent: " · " }) : null,
              el("span", { lang: n.lang, textContent: n.text }),
            ])
            .filter(Boolean)
        )
      : null;
    const sec = el("section", { className: "menu-section", id }, [
      el("h2", { className: "section-title", lang: secLead.lang, textContent: secLead.text }),
      secAlt,
      ...notes,
      dishes,
    ].filter(Boolean));
    sectionEls.push(sec);
    menuWrap.append(sec);
  }
  main.append(menuWrap);

  main.append(noResults);

  // Above the dishes, below the controls that cause it: the reader who wonders
  // "where did the rest of the menu go?" reads the answer before scrolling into
  // the gap, not after.
  menuWrap.before(countLine);

  // --- View logic: search and filters both HIDE ---------------------
  //
  // This used to read "search hides, dietary dims". The dietary half changed on
  // 2026-09-06 (ADR 0088): a filter now removes the row, because the owner's
  // ask was to FOCUS the list rather than to decorate it. `countLine` above is
  // the price of that — a narrowing this aggressive has to say so.
  function applyView() {
    const q = foldSearchText(search.value.trim());
    searchClear.hidden = search.value.length === 0;
    // "favourites" is the one query that is not text at all — it asks about the
    // reader, not about the dish — so it is resolved once per pass rather than
    // per row, and only when the word was actually typed.
    const favIds = wantsFavourites(q) ? favouriteIds() : null;
    // "my recipes" / "our recipes" ask whose a row is, not what it says (510/360);
    // only the Cook at Home page has rows that are anyone's. "our" finds none
    // until a shared recipe exists, which is an empty list, not an error.
    const whose = r.id === COOK_AT_HOME ? ownerQuery(q) : null;
    let visibleTotal = 0;
    let total = 0;
    for (const sec of sectionEls) {
      let visibleInSection = 0;
      for (const dish of sec.querySelectorAll(".dish")) {
        total++;
        // ONE predicate, and it is the search box. `data-terms` carries the
        // dish's dietary vocabulary — "vegetarian", "vegan", "gluten free" and
        // the words people actually type for them — so typing a diet narrows
        // the menu to it without a control existing. `data-name` and
        // `data-desc` are unchanged.
        const visible = whose
          ? whose === "mine" && isPersonalId(dish.dataset.dishId)
          : favIds
          ? favIds.has(dish.dataset.dishId)
          : !q ||
            dish.dataset.name.includes(q) ||
            dish.dataset.desc.includes(q) ||
            dish.dataset.terms.includes(q);
        dish.hidden = !visible;
        if (visible) visibleInSection++;
      }
      sec.hidden = visibleInSection === 0;
      const link = navScroll.querySelector(`a[href="#${sec.id}"]`);
      if (link) link.hidden = visibleInSection === 0;
      visibleTotal += visibleInSection;
    }
    noResults.hidden = visibleTotal !== 0;
    const sum = summarise(visibleTotal, total);
    countText.textContent = sum.text;
    // Shown only while something is actually being withheld. A permanent
    // "showing 47 of 47" is chrome that teaches the reader to stop reading the
    // line, which is precisely when it needs to be believed.
    countLine.hidden = !sum.filtering;
  }

  showAll.addEventListener("click", () => {
    // The query IS the filter now, so clearing it is the whole action.
    search.value = "";
    applyView();
  });

  // Hearting a dish while "favourites" is typed must move the row on the spot;
  // otherwise the list quietly disagrees with the heart the reader just tapped.
  favourites.subscribe(() => {
    // `isConnected` because the menu re-renders on a profile switch and this
    // closure would otherwise outlive its own DOM, filtering a detached tree on
    // every heart for the rest of the session.
    if (countLine.isConnected && wantsFavourites(foldSearchText(search.value.trim()))) {
      applyView();
    }
  });

  search.addEventListener("input", applyView);

  // --- Autocomplete: words that will actually narrow THIS menu ---------
  //
  // Every row is a term you could have typed yourself, and choosing one types
  // it. There are no modes and no actions here — a suggestion cannot do
  // anything the box cannot, so there is nothing to learn and nothing that
  // behaves differently from what it says.
  //
  // Offered: the dietary words this menu can actually answer, "Favourites" when
  // the reader has hearted something here, and the dish names. Sections are
  // deliberately NOT offered — the jump-nav strip immediately above already
  // does that, and a list whose rows sometimes filter and sometimes navigate is
  // a list you have to read before you can trust it.
  const menuCandidates = () => {
    const rows = [];
    const favCount = favouriteIds().size;
    if (favCount) {
      rows.push(textCandidate({
        id: "term:favourites", kind: "term", label: "Favourites",
        sub: favCount === 1 ? "1 dish" : `${favCount} dishes`,
        terms: FAV_WORDS,
      }));
    }
    for (const f of DIET_FILTERS) {
      const n = allItems.filter((i) =>
        f.satisfies.some((t) => (i.tags || []).includes(t))
      ).length;
      if (!n) continue; // never offer a word that would empty this menu
      rows.push(textCandidate({
        id: `term:${f.key}`, kind: "term", label: f.label,
        sub: n === 1 ? "1 dish" : `${n} dishes`,
        terms: [f.label, ...(DIET_ALIASES[f.key] || [])],
      }));
    }
    for (const i of allItems) {
      rows.push(textCandidate({ id: `dish:${dishId(i)}`, kind: "dish", label: i.name }));
    }
    return rows;
  };
  // Attached BEFORE wireSearchClear, and that ordering is load-bearing: the
  // Escape handler below stops propagation so a first Escape closes the popup
  // without also emptying the field, and `stopImmediatePropagation` can only
  // stop a listener registered after it.
  // A single dish is a destination, not a filter (owner, 2026-09-28): picking
  // a dish suggestion, or pressing Enter when the search has left exactly one
  // dish, OPENS it — a recipe on its own page; a venue dish, which has no page,
  // at its row in the whole menu with the search cleared, which is where a
  // home-search dish result already lands.
  const openDish = (id) => {
    if (isRecipeKind(r)) {
      // Your own recipe on Cook at Home's page opens under `u:mine`, not under
      // the page it was listed on (roadmap 510/300).
      const venue = isPersonalId(id) ? MY_RECIPES : r.id;
      location.href = `recipe.html?id=${encodeURIComponent(venue)}&dish=${encodeURIComponent(id)}`;
      return;
    }
    search.value = "";
    applyView();
    history.pushState(null, "", `#dish-${id}`);
    scrollToHash();
  };
  attachSuggestions(search, {
    getCandidates: menuCandidates,
    onChoose(c) {
      if (c.kind === "dish") return openDish(c.id.slice("dish:".length));
      // Every other row (a section, a dietary word) puts the word in the box:
      // what happens next is exactly what would have happened had the reader
      // finished typing it.
      search.value = c.label;
      applyView();
    },
  });
  // Registered AFTER attachSuggestions, so an Enter that took a highlighted
  // suggestion arrives here already defaultPrevented and is left alone.
  search.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.defaultPrevented || e.isComposing || !search.value.trim()) return;
    const shown = [...root.querySelectorAll("li.dish")].filter((li) => li.offsetParent !== null);
    if (shown.length === 1) {
      e.preventDefault();
      openDish(shown[0].dataset.dishId);
    }
  });

  // Custom ✕ + Escape both clear the field (shared with the home search).
  wireSearchClear(search, searchClear, applyView);

  // --- Scroll-spy: highlight the section in view --------------------
  const links = [...navScroll.querySelectorAll(".section-link")];

  // Keep the highlighted jump-link in view: scroll the horizontal nav strip so
  // the active chip is centred (skipped when it's already near centre, and
  // instant under reduced motion). Otherwise, deep in the menu, the section
  // you're reading has no visible chip. Scrolls the strip only, not the page.
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const centerNavLink = (link) => {
    const nr = navScroll.getBoundingClientRect();
    const lr = link.getBoundingClientRect();
    const delta = lr.left + lr.width / 2 - (nr.left + nr.width / 2);
    if (Math.abs(delta) < 4) return;
    navScroll.scrollBy({ left: delta, behavior: reduceMotion.matches ? "auto" : "smooth" });
  };
  const spy = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const id = e.target.id;
        // Do all the class/attr writes first, note which link *became* active,
        // then read its rect once — so centring doesn't force a reflow mid-loop.
        let activated = null;
        for (const l of links) {
          const on = l.getAttribute("href") === `#${id}`;
          if (on && !l.classList.contains("active")) activated = l;
          l.classList.toggle("active", on);
          if (on) l.setAttribute("aria-current", "true");
          else l.removeAttribute("aria-current");
        }
        if (activated) centerNavLink(activated);
      }
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  for (const sec of sectionEls) spy.observe(sec);

  // Pin section headings (and dish scroll-jumps) just below the sticky
  // toolbar, whatever height it renders at. Measured once — the toolbar is a
  // single search + one-row nav, so its height is stable.
  const setToolbarH = () =>
    root.style.setProperty("--toolbar-h", `${Math.round(toolbar.getBoundingClientRect().height)}px`);
  requestAnimationFrame(setToolbarH);
  addEventListener("resize", setToolbarH);

  // Nothing is pre-filtered: the query is the filter, and it starts empty.
}

// A slim contact bar that pins to the top of the menu on mobile once the full
// contact card has scrolled out of view — so "call to order" and the open-now
// status stay one tap away while you read down a long menu. Desktop keeps the
// sticky aside column instead (CSS suppresses this bar there). Returns null
// when there's nothing worth pinning (no phone and no determinate status).
function compactContactBar(r) {
  const inner = el("div", { className: "contact-bar-inner" });

  // ⚠️ This read `r.hours` — the PRIMARY branch, projected up by data.js — with
  // a comment saying that was correct for a chain. It was not (roadmap
  // `490/100`, defect 3). The card below it, the header's freshness caveat and
  // every section's serving window all resolve the NEAREST branch once the home
  // screen has captured a location, so on a chain this bar could pin "Closed"
  // over a card saying the branch you are reading is open. Same origin, same
  // branch, same answer as the page it floats above.
  const origin = recallOrigin();
  const branch = nearestBranch(r, origin).branch;
  const tz = venueTimezone(r, origin);
  // Open-now status, mirroring the full card's badge (dot + "Open · until 9pm").
  // A lifecycle closure replaces it — the same precedence the card applies. A
  // closure is a fact about the whole venue, so it takes no branch.
  const closure = closureBadge(r, todayIn(tz));
  if (closure) {
    closure.classList.add("contact-bar-status");
    inner.append(closure);
  } else if (branch.hours) {
    const st = openStatus(branch.hours, nowIn(tz));
    if (st.state !== "unknown") {
      const badge = el("span", {
        className: "hours-badge contact-bar-status",
        textContent: st.detail ? `${st.label} · ${st.detail}` : st.label,
      });
      badge.dataset.state = st.state;
      inner.append(badge);
    }
  }

  // Call is the star: a compact tel: button. It's why the bar exists for
  // phone-order venues, so it stays reachable the whole way down the menu.
  //
  // The nearest branch's OWN number when it publishes one, so the button dials
  // the shop the status above it is describing. The fallback is the venue's
  // projected number rather than nothing, because most branches of a chain
  // publish none — 6 of TJ Katsu's 7, measured 2026-09-08 — and a bar that
  // disappears on six branches out of seven would be a worse answer than a
  // number the venue itself gives out for the whole chain.
  const phone = branch.phone || r.phone;
  if (phone) {
    inner.append(
      el("a", { className: "contact-bar-call", href: `tel:${phone.replace(/\s+/g, "")}` }, [
        el("span", { className: "contact-ico", textContent: "📞", "aria-hidden": "true" }),
        el("span", { "data-i18n": "menu.call", textContent: "Call to order" }),
      ])
    );
  }

  if (!inner.childElementCount) return null;
  return el("div", { className: "contact-bar", hidden: true }, [inner]);
}

// Reveal the compact bar (and drop the sticky toolbar below it) once the full
// contact card scrolls out of view. An IntersectionObserver on the card is
// cheaper and jitter-free vs a scroll listener; the .contact-bar-open body
// class is what CSS keys the toolbar offset off. Falls back to always-hidden
// where IntersectionObserver is missing — the full card still works.
function initContactBar(bar, cardEl) {
  if (!cardEl || !("IntersectionObserver" in window)) return;
  // The bar is a mobile affordance only (desktop has the sticky aside column,
  // where CSS forces it display:none). Match that 48rem breakpoint here so we
  // never toggle .contact-bar-open on desktop — otherwise the sticky toolbar
  // picks up a ~3rem offset for a bar that isn't shown. Re-evaluated on resize.
  const mobile = matchMedia("(max-width: 47.999rem)");
  // The toolbar offset and the bar's own min-height both key off --contact-bar-h.
  // Its 3rem default is only a guess; at large font settings the bar's content
  // is taller and the toolbar would overlap it. Measure the *inner* (not the
  // bar, whose box adds the safe-area padding — measuring that and feeding it
  // back would grow the bar every pass) and pin the var to it. Measured lazily
  // on first show, when the bar finally has a real width.
  const inner = bar.querySelector(".contact-bar-inner");
  let measured = false;
  const io = new IntersectionObserver(
    ([entry]) => {
      const show = mobile.matches && !entry.isIntersecting;
      bar.hidden = !show;
      document.body.classList.toggle("contact-bar-open", show);
      if (show && inner && !measured) {
        measured = true;
        const h = Math.ceil(inner.getBoundingClientRect().height);
        if (h) document.documentElement.style.setProperty("--contact-bar-h", `${h}px`);
      }
    },
    { threshold: 0 }
  );
  io.observe(cardEl);
  // A desktop→mobile resize (or rotate) won't re-fire the observer on its own;
  // nudge it so the class reflects the new width without needing a scroll.
  mobile.addEventListener("change", () => {
    if (!mobile.matches) {
      bar.hidden = true;
      document.body.classList.remove("contact-bar-open");
    }
  });
}

// --- Boot ------------------------------------------------------------
// The order FAB rides along on every screen so a running order is always
// reachable — even on a stub page or if this menu fails to load.
initOrderUI();
startSync(); // continual sync, if the user turned it on (Theme 9 v2)
startPersistence(); // ask the browser to keep your data, after the first write (510/010)
initBackToTop();
// Remember where the page is scrolled to *before* the Settings dialog opens —
// opening it scrolls the document to the top, so reapply() would otherwise
// capture 0 and drop the viewer back at the top of the menu (ui-state.js).
initScrollMemory();
// Apply the stored UI language to the static chrome (the back link) and set
// <html lang>. Menu content — dish names, descriptions, section names — stays
// as the venue wrote it; generated chrome carries data-i18n and is translated
// after render() below. Safety text (tags, caveats) stays English (reo.js).
initReo();

// This screen reads the active profile's dietary/allergen prefs once, at render
// time (there's no switcher here — you switch on the home screen). If another
// tab switches profile while this menu is open, its chips/warnings would be
// stale — someone else's allergy filter. Reload so prefs re-apply fresh; only
// fire when the *active* profile actually changed (a plain settings edit
// re-reads without a reload elsewhere).
const activeProfileAtLoad = profiles.activeId();
window.addEventListener("storage", (e) => {
  // Your own recipes are listed on Cook at Home's page (roadmap 510/300): one
  // written in another tab (an import) shows here without a reload.
  if (e.key === profiles.scopedKey(RECIPES_KEY)) recipes.reload();
  if (e.key === profiles.scopedKey(SAVED_ORDERS_KEY)) savedOrders.reload(); // a usual saved in another tab (26a)
  if (e.key !== PROFILES_KEY) return;
  profiles.reload();
  if (profiles.activeId() !== activeProfileAtLoad) location.reload();
});

// The loaded restaurant, held at module scope so the SAFETY re-apply below can
// re-render the exact menu on screen. null until the first render, so a settings
// change or profile switch that lands *during* load re-points the stores now but
// defers painting to the first render (which then reads them fresh).
let current = null;

// What is drawn: the loaded record, and — on Cook at Home only — the active
// person's own recipes folded into its menu (cookbook-menu.js, roadmap 510/300).
// Built at every render from the device's store, so a profile switch, a sync
// pull and an import all show up through the same re-render; `current` stays
// the published record, which is what a fragment scroll and a refresh resolve
// against.
const view = (r) => (r.id === COOK_AT_HOME ? mergeCookbook(r, recipes.all()) : r);

// SAFETY-CRITICAL re-apply. Re-runs the SAME render(current) the first paint
// uses — re-reading settings.get().diet and rebuilding every dish through the
// shared dietary.js predicates, so the initial and reactive paths cannot
// diverge. No-op until a menu has actually rendered.
//
// The capture/restore either side of it (owner ruling 2026-07-25) hands the
// viewer back their search query, dietary-chip toggles and scroll position. It
// deliberately brackets the re-render rather than touching it: render(current)
// is byte-for-byte the call it always was, and the restore only replays normal
// user-facing handlers afterwards. See ui-state.js for why that separation is
// the whole point.
function reapply() {
  if (!current) return;
  // Our own write (closePicks): the DOM is already in the state this re-render
  // would produce, and re-rendering would only throw away the focus it just
  // placed. Every other settings change falls through as before.
  if (picksWrite) return;
  const ui = captureUiState(root);
  render(view(current));
  translate(root); // re-apply the stored UI language to the freshly built menu
  restoreUiState(root, ui);
}

// The header ⋯ menu (Favourites link / Settings / Share / About). Static markup
// in restaurant.html; wire the same shared modules the home screen uses and fill
// the "browsing as" caption. Independent of the menu load, so the chrome works
// even if the restaurant fails to fetch — which is *why* the Settings dialog and
// its profile switcher become interactive here BEFORE loadRestaurant resolves.
// That makes the store-reload wiring safety-critical to register EARLY, in the
// same synchronous pass as initSettingsUI(): a profile switch mid-load must
// re-point settings/favourites/ratings immediately, or the first render would
// bake in the previous person's allergen filter (stale = unsafe).
function initChrome() {
  initAboutUI();
  initShareApp();
  initReportEntry();
  initOverflowMenu();
  initSettingsUI();
  initShoppingEntry(); // the ⋯ menu's route to the shopping list (17e)

  // Any settings change (allergen/dietary prefs included) → re-apply live.
  settings.subscribe(reapply);
  // Your own recipes changed under this page (a sync pull, an import, another
  // tab, a switch of person). Coalesced to a microtask: a profile switch
  // reloads the cookbook BEFORE the favourites and the allergen prefs, and a
  // repaint between them would be one person's recipes under another's prefs.
  // By the end of the synchronous dispatch every store is the new person's.
  let recipesPending = false;
  recipes.subscribe(() => {
    if (current?.id !== COOK_AT_HOME || recipesPending) return;
    recipesPending = true;
    queueMicrotask(() => {
      recipesPending = false;
      reapply();
    });
  });
  // Profile switch (in-dialog, any time — even while still "Loading…") →
  // re-point every per-profile store NOW; settings.reload() (last, by contract)
  // fires `reapply`, so the caption flip and the allergen re-apply come from the
  // one event, atomically. Before the first render `reapply` no-ops, but the
  // stores are already refreshed so that first render is the new person's.
  profiles.subscribe(() => reloadProfileStores({ favourites, ratings, settings }));

  const nameEl = document.querySelector(".profile-caption-name");
  if (nameEl) {
    const setName = () => { nameEl.textContent = profiles.active().name; };
    setName();
    profiles.subscribe(setName);
  }
  const topbar = document.querySelector(".menu-topbar");
  if (topbar) translate(topbar);
}
initChrome();

const id = new URLSearchParams(location.search).get("id");
const errorEl = document.getElementById("menu-error");
const loadingEl = document.getElementById("menu-loading");

function fail() {
  if (loadingEl) loadingEl.hidden = true;
  if (errorEl) {
    // A venue we can't load is usually a link to a place that moved or closed,
    // not a flat network — but the old copy asserted "check your connection"
    // without having checked anything (ADR 0020). `mountNotFound` names both
    // possibilities and only says *removed* after a live fetch comes back
    // empty. Every node it builds is inline-level, so it is valid inside the
    // `<p id="menu-error">` this page already has.
    // With no `?id=` at all there is no reference to check, so the generic
    // wording stays: the honest two-possibility copy would be wrong there.
    if (id) mountNotFound(errorEl, { venueId: id });
    errorEl.hidden = false;
  }
  root.setAttribute("aria-busy", "false");
}

// Jump to the dish named in location.hash once its row is in the DOM. The id
// is decoded because slugs are ASCII but the hash may arrive percent-encoded.
function scrollToHash() {
  const raw = location.hash.slice(1);
  if (!raw) return;
  let id;
  try {
    id = decodeURIComponent(raw);
  } catch {
    id = raw; // malformed % escape — use as-is
  }
  let target = document.getElementById(id);
  // No element by that id, and it looks like a dish anchor: ask the resolver.
  // This is the half of `formerIds` that faces the outside world — a link
  // shared before a dish's id moved holds the OLD one, and nothing else on the
  // page can turn it back into a row. Scroll to whatever the dish is called
  // now; the address bar keeps the link the reader was sent, which is fine —
  // it will resolve again next time.
  if (!target && current && id.startsWith("dish-")) {
    // `byNameSlug` — the ONE caller that wants the weak tier, because this is
    // the only one holding a string built outside the record: a `#dish-…`
    // fragment off a shared link or a cross-record pairing chip, which is a
    // name's slug and not an id (roadmap `490/100`, defect 5). Every other
    // caller of findDish is asking about identity and must not have it.
    const found = findDish(current, id.slice("dish-".length), { byNameSlug: true });
    if (found) target = document.getElementById(`dish-${dishId(found.item)}`);
  }
  if (!target) return;
  // Wait out render()'s own rAF (which measures --toolbar-h) so the target's
  // scroll-margin-top is correct when we land. Smooth-scroll so you see the dish
  // travel into view (orients you within the menu); instant under reduced motion.
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      target.scrollIntoView({ block: "start", behavior: reduce ? "instant" : "smooth" })
    )
  );
}

if (!id) {
  fail();
} else {
  loadRestaurant(id)
    .then((r) => {
      // Record the menu on screen so the early safety subscribers (initChrome)
      // can re-apply against it. Set BEFORE render so any change racing in during
      // this same microtask still repaints the right restaurant.
      current = r;
      // The order sheet judges "does this line still owe a compulsory choice?"
      // against a live record; this page already holds one (roadmap 200/130).
      noteVenueRecord(r);
      // A heart or a rating stored under a dish id this record has retired
      // moves onto the dish whose `formerIds` claims it, BEFORE the rows are
      // built — or the row reads dark, the rating empty, and the "favourites"
      // query hides the very dish the reader hearted (roadmap 28l, ADR 0153).
      favourites.absorb(r);
      ratings.absorb(r);
      render(view(r));
      // The chrome renders in English with data-i18n keys; this applies the
      // stored language to it (later switches re-translate the whole page).
      translate(root);
      // A #dish- deep-link (e.g. from the app-wide search) arrives before the
      // menu exists — the browser's native fragment scroll fires at parse time,
      // finds no target, and gives up. Now that the dish rows are in the DOM,
      // jump to it ourselves. Two rAFs so --toolbar-h (set in the first) is
      // applied before scroll-margin-top is honoured. Instant, to land exactly
      // like a hard reload of the same URL.
      scrollToHash();
      markUpgradeRan(); // the upgraded data has been read and drawn (510/040)
    })
    .catch((err) => {
      console.error("Faves menu:", err);
      fail();
    });
}
