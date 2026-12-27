#!/usr/bin/env python3
"""Validate Faves restaurant data against the schema in docs/ARCHITECTURE.md.

Stdlib only, no build step. Run from the repo root or anywhere:

    python3 tools/validate.py

Exit code 0 = all good; 1 = one or more errors. Warnings never fail the
build but are printed so gaps (e.g. missing picks) stay visible.
"""

from zoneinfo import ZoneInfo
import difflib
import json
import math
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "site" / "data"
RESTAURANTS = DATA / "restaurants"

# The doors a venue can declare. `delivery` joined on 2026-09-09 (owner-asked;
# ADR 0117) — it is the same axis as the other two, not a new one, and it is
# DECLARED here rather than derived from a dish's `prices.delivery` (ADR 0089)
# or from an `ordering` link, both of which answer different questions.
ORDER_MODES = {"dine-in", "takeaway", "delivery"}
STATUSES = {"stub", "menu-complete", "verified"}
PRICE_BANDS = {"$", "$$", "$$$"}
KINDS = {"venue", "recipes"}
TAGS = {
    "v", "vg", "gf", "df",
    "contains-nuts", "contains-peanuts", "contains-shellfish", "contains-fish",
    "contains-egg", "contains-dairy", "contains-gluten",
    "contains-soy", "contains-sesame",
    "spicy-1", "spicy-2", "spicy-3",
    "gf-option", "v-option", "df-option", "vg-option",
    # Not allergens, and deliberately not in the `contains-` namespace (ADR
    # 0092): they say what an ADD-ON OPTION is, so the picker can say "Bacon is
    # meat, so this is no longer vegetarian" instead of "we can't say".
    "has-meat", "has-fish",
    # Pork, and the two claims only a VENUE may state (ADR 0140, owner-ruled
    # 2026-09-29). `contains-pork` is not an allergen: it sits in the
    # `contains-` namespace so every allergen path carries it, and a reader
    # reaches it through Halal/Kosher. `halal`/`kosher` are written by hand from
    # the venue's own words and by NO tool — tools/test_tag_allergens.py holds
    # that no rule in either tagger can emit them.
    "contains-pork",
    "halal", "kosher",
}
# Legal on an add-on option, an ERROR on a dish. ADR 0047 asks which screen
# renders a field: for these two it is the picker's warning line, reached only
# through `composeTags` from an OPTION's tags. `tagChip` in menu.js has no entry
# for them, so on a dish they would render as a bare, unexplained chip.
OPTION_ONLY_TAGS = {"has-meat", "has-fish"}
# The allergen vocabulary alone — the only words a `trace` list may hold.
ALLERGEN_TAGS = {t for t in TAGS if t.startswith("contains-")}


def check_trace(rid, obj, where):
    """The "may contain" tier (ADR 0136; owner rulings 110/020 and 350/020).

    Only a PRESENT allergen is a `contains-*` tag. A trace statement — "may
    contain peanuts", Pizza Hut's `T` — lives in `trace`, a separate field, so
    no reader of `tags` can take it for a present one. Four rules make that
    hold, and each is a way it was otherwise going to break:

      • `trace` holds allergen words only. A diet label cannot be "traced", and
        a `trace:`/`may-contain-` spelling would be a second vocabulary.
      • An allergen in BOTH `tags` and `trace` is refused: present wins, and a
        record saying both has not decided which the source said.
      • `traceSource` is required with it and refused without it. The tip shows
        it ("— Whittaker's label"), and a trace nobody can attribute is a
        warning nobody can check or retire.
      • `trace` never reaches `tagNotes`: those explain tags, and are written by
        the tagger, which never writes trace (tools/tag_allergens.py).
    """
    trace = obj.get("trace")
    source = obj.get("traceSource")
    if trace is None:
        if source is not None:
            err(rid, f"traceSource on {where} names a source for a trace it does not carry")
        return
    if not isinstance(trace, list) or not trace:
        err(rid, f"trace on {where} must be a non-empty list of allergen tags or absent")
        return
    tags = obj.get("tags") or []
    for t in trace:
        if t not in ALLERGEN_TAGS:
            err(rid, f"trace on {where} holds {t!r}; only allergen tags "
                     f"({', '.join(sorted(ALLERGEN_TAGS))}) can be a trace")
        elif isinstance(tags, list) and t in tags:
            err(rid, f"{t!r} on {where} is in both tags and trace — present wins; "
                     "drop it from trace, or from tags if the source only said 'may contain'")
    if len(set(map(str, trace))) != len(trace):
        err(rid, f"trace on {where} names an allergen twice")
    if not isinstance(source, str) or not source.strip():
        err(rid, f"trace on {where} needs a traceSource — who said 'may contain' "
                 "(e.g. \"Whittaker's label\"), shown in the tip")
    notes = obj.get("tagNotes")
    if isinstance(notes, dict):
        for t in trace:
            if t in notes:
                err(rid, f"tagNotes on {where} explain {t!r}, which is a trace, not a tag")
ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
# The time dimension (ADR 0023) allows reduced precision — "2019" and "2019-05"
# are as valid as "2019-05-21". A menu scan dated only by its year must be
# recordable as such rather than rounded up to an invented day.
PART_DATE_RE = re.compile(r"^\d{4}(-\d{2}(-\d{2})?)?$")
LIFECYCLE_EVENTS = {"closed-temporarily", "reopened", "closed-permanently"}
# How a reading was obtained (ADR 0031, PRINCIPLES §9). Closed set, kept in
# step with VERIFY_METHODS in site/js/temporal.js. Each value names a SOURCE
# CLASS, never a person — the no-personal-data rule binds the schema too.
VERIFY_METHODS = {
    "in-store", "paper-menu", "official-site",
    "phone", "delivery-app", "third-party",
    "google-maps",
}
# ADR 0161: a Google Maps listing is a source for OPENING HOURS and nothing
# else, on two named chains, on a branch. The closed set above is shared by the
# menu's reading, a price channel and a price revision, so a value legal in it
# is legal in all of them unless it is fenced here — and an unfenced `google-maps`
# on a menu would read as a menu source the owner never ruled on.
HOURS_ONLY_METHODS = {"google-maps"}
HOURS_ONLY_VENUES = {"mcdonalds", "subway"}
MENU_METHODS = VERIFY_METHODS - HOURS_ONLY_METHODS
SEASONS = {"summer", "autumn", "winter", "spring"}
# How many of a group's options you may take (ADR 0048). Kept in step with
# site/js/addons.js `selectionAllowed`, which enforces the same two words.
ADD_ON_SELECT = {"one", "many"}
# What choosing an option DOES (ADR 0130). `adds` puts something on the plate —
# a sauce, a side — and is every group written before this field existed, so an
# absent `kind` means `adds` and no existing record changes. `selects` chooses
# WHICH plate — a size, a protein — so exactly one option is always chosen, one
# is the default, and each option states the dish's whole price for that
# variant (`dishPrice`), never a surcharge.
ADD_ON_KINDS = {"adds", "selects"}
ADD_ON_GROUP_KEYS = {"id", "name", "kind", "select", "required", "mustSee", "min", "max",
                     "included", "extraPrice", "price", "options", "replaces"}
ADD_ON_OPTION_KEYS = {"name", "id", "price", "dishPrice", "default", "tags"}
# The tags that make a dietary CLAIM, `-option` forms included — the Python
# mirror of DIET_FILTERS' `satisfies` lists in site/js/dietary.js, which is what
# addons.js composeTags intersects. A `selects` option must restate exactly the
# claims of every dish it is a variant of (ADR 0130), so this is the set that
# comparison is made over.
CLAIM_TAGS = {"v", "vg", "gf", "df", "v-option", "vg-option", "gf-option", "df-option", "halal", "kosher"}
# The two claims composition intersects WITHOUT their being filters (ADR 0140):
# site/js/dietary.js `STATED_CLAIMS`. Each is satisfied by itself alone — there
# is no `halal-option` — which is what `claim_satisfiers` below falls back to
# when DIET_FILTERS (read out of dietary.js) has no entry for the key.
STATED_CLAIM_TAGS = {"halal", "kosher"}
TIME_RE = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]

# A close BEFORE its open means the next day (ADR 0094, owner-ruled 2026-09-07).
# TIME_RE is unchanged by that ruling — the wrap is carried by the pair, not by
# a new notation — but two things beside it are:
#
#   1. A close EQUAL to its open stays a hard error. The engine's formula
#      (`c <= o` ⇒ +1440) makes `["09:00","09:00"]` a 24-hour span, but nobody
#      writes a day that way on purpose and the reader cannot tell it from a
#      typo. Both unambiguous spellings already exist — `["00:00", null]` is
#      midnight to midnight, and a real span states a real close — so refusing
#      the ambiguous one costs nothing and catches a duplicated field.
#   2. A WRAPPED span longer than this is advisory. The risk the ruling
#      introduces is a TRANSPOSITION: `["23:00","16:30"]` for
#      `["16:30","23:00"]` used to be a hard error and is now silently a
#      17½-hour trading day. The threshold is measured, not invented — the
#      longest closed-ended span in the corpus on 2026-09-07 was 15h30
#      (kaffee-eis, Fri 07:30–23:00), so 16h clears every real record while a
#      transposed pair of ordinary hours lands above it. A WARNING, not an
#      error: a genuinely long night is possible and the validator cannot know.
WRAP_ADVISORY_MIN = 16 * 60

# The four key sets the record is built from, mirroring the jsonc block under
# "Data model" in docs/ARCHITECTURE.md. Every nested object in this file already
# refused an unknown key — `available`, `revisions`, `needs`, `lifecycle`, each
# add-on group and option — and these four, the ones a transcriber actually
# types into, did not. The failure they let through is silent by construction:
# `"cusine": ["Thai"]` sits in the payload, ships to every phone (ADR 0047),
# renders nowhere, and the venue simply has no cuisine. Nothing said so.
#
# `served` is in ITEM_KEYS on purpose even though a dish may not carry one: the
# menu loop has a SPECIFIC message for it ("served is a section field, not a
# dish field"), and a generic "unknown key" here would replace a message that
# explains the rule with one that only reports a violation.
VENUE_KEYS = {
    "id", "kind", "name", "cuisine", "area", "city", "address",
    "timezone", "currency", "language", "formerIds", "lat", "lng", "phone",
    "lifecycle", "website", "ordering", "orderMode", "hours", "locations",
    "image", "alt", "vibe", "picks", "priceBand", "pricePerPerson",
    "verified", "verifiedBy", "detailsVerified", "detailsVerifiedBy",
    "rating", "status", "addOnGroups", "priceChannels", "menu",
    # Only where a venue's branches serve different menus (ADR 0180): see check_menus.
    "menus",
}
SECTION_KEYS = {
    "section", "sectionId", "menu", "note", "served", "available",
    "addOns", "addOnsOnly", "items", "translations",
}
ITEM_KEYS = {
    "name", "dishId", "formerIds", "code", "desc", "price", "prices", "available",
    "revisions", "needs", "tags", "tagNotes", "trace", "traceSource", "image", "alt", "rating", "goesWith",
    "addOns", "served", "translations",
    # Recipe-only fields (kind: "recipes"), all optional and all validated
    # above whether or not the record is a recipe collection.
    "steps", "ingredients", "serves", "time", "attribution", "attributionUrl",
    "prepMinutes", "cookMinutes", "difficulty", "estimated", "yield",
    # How the dish is sold, only where the menu prints it (roadmap 200/170, ADR 0166).
    "minQty", "unit",
    # Where a measure in the dish's own text is the venue's NAME for it, or a fluid
    # ounce (roadmap 260/060, ADR 0173). menu.js reads it to decide what to convert.
    "measure",
    # A sized vessel or a count of them that a method step names, so a scaled
    # recipe can say what tin to use instead (roadmap 250/090, ADR 0175).
    "vessels",
}
# One of a venue's menus, where it has more than one (roadmap 530/070, ADR 0180).
MENU_KEYS = {"id", "name", "branches", "verified", "verifiedBy"}
# What a price is FOR - the closed vocabulary site/js/dish-rules.js UNITS reads.
# Closed on purpose: a free-text unit is a string the page would print as the
# venue's own words, and "per 100g" against "per 100 g" would then be two units.
# `weighed` units cannot be totalled (quantity is not a count of what the price
# is for), so they carry no minimum and always need a price to show.
DISH_UNITS = {"each", "per person", "per 100 g"}
# What a measure in a restaurant dish's own text IS, where the default reading is
# wrong (ADR 0173). Closed: "name" = the measure is the dish's name ("Quarter
# Pounder"), so its NAME is never converted for a reader; "fluid" = a bare `oz` in
# this dish is a fluid ounce (a cup), not the weight ounce. Whether a marker still
# changes anything is judged by tests/menu-units.test.js, which runs the real
# converter - a second copy of its rules here would be the duplicated-rule bug.
DISH_MEASURES = {"name", "fluid"}
WEIGHED_UNITS = {"per 100 g"}
# A vessel a method step names (roadmap 250/090, ADR 0175). `shape` says how its
# size is read; the two units are the ones a recipe is written in and the only
# ones the suggestion's table of owned sizes (site/js/vessels.js OWNED) covers.
VESSEL_KEYS = {"text", "shape", "size", "count", "unit", "noun", "doneness"}
VESSEL_SHAPES = {"round", "square", "rect", "count"}
VESSEL_UNITS = {"cm", "in"}
# The stats panel's difficulty scale (ADR 0125), easiest first.
DIFFICULTY = {"very-easy", "easy", "medium", "challenging"}
# The recipe fields that may be marked as our estimate rather than the recipe's.
ESTIMABLE = {"serves", "prepMinutes", "cookMinutes", "difficulty"}

BRANCH_KEYS = {
    "id", "label", "address", "lat", "lng", "phone", "hours",
    "timezone", "detailsVerified", "detailsVerifiedBy",
    # ADR 0132: a branch may shut while its chain trades. Same shape as the
    # venue's block, `added` optional — see check_branch_lifecycles.
    "lifecycle",
}


def check_keys(rid, obj, allowed, where):
    """Refuse a key the schema does not define, on one of the four objects a
    transcriber writes by hand. Suggests the nearest legal key when there is an
    obvious one — a typo is the realistic cause, and naming the intended key is
    what turns the complaint into a fix."""
    if not isinstance(obj, dict):
        return
    for k in obj:
        if k in allowed:
            continue
        # difflib rather than a hand-rolled rule: the first version here matched
        # only a case change or an anagram, which missed "adress" for "address"
        # — a DROPPED LETTER, the commonest typo there is. A near-miss ratio
        # covers insertion, deletion and transposition without enumerating them.
        near = difflib.get_close_matches(str(k), sorted(allowed), n=1, cutoff=0.8)
        hint = f" — did you mean {near[0]!r}?" if near else ""
        err(rid, f"{where}: unknown key {k!r}{hint} (see the schema in "
                 f"docs/ARCHITECTURE.md). A key no screen reads ships to every "
                 f"phone and renders nothing")


def minutes(hhmm):
    """Minutes since midnight from a TIME_RE-shaped "HH:MM". Mirrors
    `toMinutes` in site/js/hours.js; callers check the shape first."""
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)


def span_minutes(o, c):
    """One [open, close] pair as absolute `(start, end)` minutes from that day's
    midnight, applying the wrapping close (ADR 0094) exactly as `segments()` in
    site/js/hours.js does — so the validator and the engine cannot disagree
    about which spans overlap.

    A null open is the start of the day and a null close is its end; both are
    the reasoning bounds the two shapes already use ("from opening", "till
    late"). Returns None for a pair whose shape the caller has not vouched
    for."""
    if o is not None and not (isinstance(o, str) and TIME_RE.match(o)):
        return None
    if c is not None and not (isinstance(c, str) and TIME_RE.match(c)):
        return None
    start = 0 if o is None else minutes(o)
    if c is None:
        return start, 1440
    end = minutes(c)
    return start, end + (1440 if end <= start else 0)


def overlapping(intervals):
    """The first pair of intervals in one day's list that overlap, or None.

    A day is a list of [open, close] pairs; `hours` allows a null close ("till
    late") and `served` also allows a null open ("from opening"), so an open end
    widens to the edge of the day rather than being skipped — two open-ended
    windows on one day DO overlap, and skipping them would be the decorative
    read of this check. Malformed pairs are ignored: the shape checks beside the
    call site already complain about those, and complaining twice about one
    fault buries the message that explains it.

    COMPARED IN MINUTES, NOT AS STRINGS (ADR 0094). Lexical comparison was
    right while every close was after its open and is wrong the moment one
    wraps: `[["16:30","03:00"], ["20:00","22:00"]]` is a real clash that the
    string form sorted apart and never saw, because "20:00" is not less than
    "03:00". Minutes make the wrapped span 990–1620 and the clash obvious.

    KNOWN AND NOT BUILT: a span that wraps out of one day can overlap the NEXT
    day's early window (Fri 16:30–03:00 against Sat 01:00–02:00). That is a
    cross-day question and this function is handed one day at a time; no record
    in the corpus has the shape. Recorded in ADR 0094 rather than guessed at."""
    spans = []
    for iv in intervals:
        if not (isinstance(iv, list) and len(iv) == 2):
            continue
        span = span_minutes(iv[0], iv[1])
        if span is None:
            continue
        spans.append((span[0], span[1], iv))
    spans.sort(key=lambda s: (s[0], s[1]))
    for a, b in zip(spans, spans[1:]):
        # Strict overlap only. Two windows that merely ABUT ("07:00–14:00" then
        # "14:00–21:00") describe one continuous service written in two lines —
        # redundant, not contradictory, and the app renders it correctly.
        if b[0] < a[1]:
            return a[2], b[2]
    return None


def check_close_against_open(rid, o, c, where, field, day):
    """The close/open relationship for one interval, shared by `hours` and
    `served` so the two cannot drift apart — they feed the same `segments()`.

    Since ADR 0094 a close BEFORE its open is legal and means the next day. What
    is refused is a close EQUAL to its open (ambiguous — see WRAP_ADVISORY_MIN),
    and what is flagged is a wrapped span long enough to look like a
    transposition."""
    if not (isinstance(o, str) and TIME_RE.match(o) and isinstance(c, str) and TIME_RE.match(c)):
        return
    om, cm = minutes(o), minutes(c)
    if cm == om:
        err(rid, f"{where}: {field}[{day}] close {c} is the same as open {o} — write "
                 f"[\"00:00\", null] for a day that never shuts, or state the real close")
        return
    if cm < om:
        length = cm + 1440 - om
        if length > WRAP_ADVISORY_MIN:
            err_h, err_m = divmod(length, 60)
            warn(rid, f"{where}: {field}[{day}] {o}–{c} reads as a {err_h}h{err_m:02d} span "
                      f"closing after midnight — check it is not a transposed "
                      f"[\"{c}\", \"{o}\"]")

errors = []
warnings = []


def _load_renames():
    """The rename table from site/js/renames.js, read as text.

    Parsing a JS object literal with a regex is crude, and right here: the table
    is a frozen list of quoted string pairs by construction, and the alternative
    is a second copy of it in JSON that could disagree with the one the browser
    actually uses — which is exactly the drift this check exists to catch."""
    src = (ROOT / "site" / "js" / "renames.js").read_text(encoding="utf-8")
    body = re.search(r"RENAMED\s*=\s*Object\.freeze\(\{(.*?)\}\)", src, re.S)
    if not body:
        return {}
    return dict(re.findall(r'"([^"]+)"\s*:\s*"([^"]+)"', body.group(1)))


RENAMED = _load_renames()


def _load_contradicts():
    """The dietary-claim contradiction table from site/js/addons.js, read as
    text — same crude technique as _load_renames above, and right for the same
    reason: the alternative is a second copy of the table in Python that could
    disagree with the one the browser actually composes tags with.

    Returns {} when the file or the table cannot be read; the check below turns
    that into an error rather than a pass, because a table that silently reads
    empty is a gate that can never fire."""
    try:
        src = (ROOT / "site" / "js" / "addons.js").read_text(encoding="utf-8")
    except OSError:
        return {}
    body = re.search(r"CONTRADICTS\s*=\s*\{(.*?)\n\};", src, re.S)
    if not body:
        return {}
    return {
        key: set(re.findall(r'"([^"]+)"', arr))
        for key, arr in re.findall(r"(\w+)\s*:\s*\[([^\]]*)\]", body.group(1))
    }


CONTRADICTS = _load_contradicts()


def _load_diet_filters():
    """The dietary-claim SATISFYING table from site/js/dietary.js, read as
    text — same technique as _load_contradicts above, and for the same reason:
    a hand-kept Python copy of `satisfies` could accept a tag the browser would
    never treat as satisfying a claim, or refuse one it would.

    Returns {key: [satisfying tags]}, e.g. {"v": ["v", "vg", "v-option"]}.
    A parse that comes back short is FATAL, as `_load_vibes` is: an empty table
    made every recipe claim "unstated" and read as a data fault (found by this
    gate's own break-probe in test_validate's sandbox), and a table missing a
    key would quietly skip that claim. Better no validator than a wrong one."""
    path = ROOT / "site" / "js" / "dietary.js"
    try:
        src = path.read_text(encoding="utf-8")
    except OSError as exc:
        raise SystemExit(f"error: cannot read {path} — the ingredient-claims gate cannot run ({exc})")
    body = re.search(r"DIET_FILTERS\s*=\s*\[(.*?)\n\];", src, re.S)
    table = {
        key: re.findall(r'"([^"]+)"', items)
        for key, items in re.findall(r'key:\s*"([^"]+)".*?satisfies:\s*\[([^\]]*)\]', body.group(1), re.S)
    } if body else {}
    missing = {"v", "vg", "gf", "df"} - set(table)
    if missing or not all(table.values()):
        raise SystemExit(
            f"error: read {sorted(table)} out of {path}'s DIET_FILTERS, missing "
            f"{sorted(missing)} — the ingredient-claims gate would misjudge every "
            "recipe. Has the DIET_FILTERS literal changed shape?"
        )
    return table


DIET_FILTERS = _load_diet_filters()
# noteSource on an ingredient line's `note` (roadmap 350/020 step 4): who the
# aside is attributed to, so a substitution tip reads as ours, the recipe's, or
# a guess rather than an unstated blend of the three.
NOTE_SOURCES = {"owner", "publisher", "inferred"}


# BCP-47, loosely: a 2-3 letter primary subtag plus optional script/region/variant
# subtags. Deliberately a shape check, not a registry lookup — the IANA registry
# is not in the stdlib, and a shape check catches the realistic error (a language
# NAME where a tag belongs: "Thai", "Chinese") without pretending to more
# authority than it has.
BCP47_RE = re.compile(r"^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$")


def check_translations(rid, obj, where, fields):
    """`translations` on a dish or section: {field: {bcp47: text}} (ADR 0044).

    Additive by design — the canonical `name`/`desc` stays a plain string,
    because it is the dish's IDENTITY (slugs, picks, stored hearts), not just
    display text. So this validates the sidecar and never the identity."""
    tr = obj.get("translations")
    if tr is None:
        return
    if not isinstance(tr, dict):
        err(rid, f"{where}: translations must be an object")
        return
    for field, by_lang in tr.items():
        if field not in fields:
            err(rid, f"{where}: translations has no such field {field!r} (allowed: {sorted(fields)})")
            continue
        if not isinstance(obj.get(field), str) or not obj[field].strip():
            err(rid, f"{where}: translations.{field} but the record has no {field} to translate")
            continue
        if not isinstance(by_lang, dict) or not by_lang:
            err(rid, f"{where}: translations.{field} must be a non-empty object keyed by language tag")
            continue
        for tag, text in by_lang.items():
            if not BCP47_RE.match(str(tag)):
                err(rid, f"{where}: translations.{field} key {tag!r} is not a BCP-47 tag")
            if not isinstance(text, str) or not text.strip():
                err(rid, f"{where}: translations.{field}[{tag!r}] must be a non-empty string")


def _load_fx_rates():
    """Rate codes from site/data/fx.json, so a venue can't use a currency the
    app has no rate for. Read rather than hard-coded — the file is refreshed by
    a scheduled job, and a second list here would drift the first time it ran."""
    path = ROOT / "site" / "data" / "fx.json"
    try:
        return set(json.loads(path.read_text(encoding="utf-8")).get("rates", {}))
    except (OSError, json.JSONDecodeError):
        return set()


FX_RATES = _load_fx_rates()


def _load_vibes():
    """The `vibe` vocabulary from site/js/vibes.js: (keys in file order, the
    FORMER_VIBES migration map).

    Read out of the JS rather than restated here — same reason as _load_renames
    and _load_contradicts above. The vocabulary is what the cards render and
    what the filter offers; a Python copy of it could refuse a value the browser
    happily shows, or wave through one it cannot label.

    A parse that came back empty would make this gate DECORATIVE — it would
    still run, still print nothing, and still pass every file (ADR 0072). So an
    empty key list is fatal here, not a quiet {}: better no validator than one
    that cannot fail. FORMER_VIBES may legitimately be empty (nothing has been
    superseded yet), so only the keys are load-bearing."""
    path = ROOT / "site" / "js" / "vibes.js"
    try:
        src = path.read_text(encoding="utf-8")
    except OSError as exc:
        raise SystemExit(f"error: cannot read {path} — the vibe vocabulary gate cannot run ({exc})")
    keys = re.findall(r'\{\s*key:\s*"([^"]+)"\s*,', src)
    if not keys:
        raise SystemExit(
            f"error: read no vibe keys out of {path} — the vocabulary gate would "
            f"pass every value silently. Has the VIBES literal changed shape?"
        )
    former = {}
    body = re.search(r"FORMER_VIBES\s*=\s*\{(.*?)\n\};", src, re.S)
    if body:
        for m in re.finditer(
            r'^\s*(?:"([^"]+)"|([A-Za-z_$][\w$]*))\s*:\s*(?:"([^"]+)"|null)\s*,?\s*$',
            body.group(1),
            re.M,
        ):
            # group(3) is None when the JS value was `null` — "dropped, not renamed".
            former[m.group(1) or m.group(2)] = m.group(3)
    return keys, former


VIBES, FORMER_VIBES = _load_vibes()

CURRENCY_RE = re.compile(r"^[A-Z]{3}$")

def valid_timezone(tz):
    """True when `tz` is an IANA zone. Uses the stdlib's own tz database rather
    than a hand-kept list — the same source the browser's Intl consults, so a
    zone that passes here is one the app can actually format in."""
    try:
        ZoneInfo(tz)
        return True
    except Exception:
        return False

# {id: set(dish names)} for the whole dataset — populated before checks so
# cross-record `goesWith` ("id#Dish") references can be resolved.
ALL_NAMES = {}


def err(rid, msg):
    errors.append(f"[{rid}] {msg}")


def warn(rid, msg):
    warnings.append(f"[{rid}] {msg}")


INGREDIENT_OBJECT_KEYS = {"text", "tags", "trace", "traceSource", "note", "noteSource"}


def check_ingredient_object(rid, name, entry, where):
    """One ingredient line written as an object (owner ruling, roadmap 350/020
    step 4): ``{text, tags?, trace?, traceSource?, note?, noteSource?}``. `where`
    names the line's position (top-level, or under a component) for messages.

    An object line that carries `tags` is a PART — the same shape as an add-on
    OPTION, and reasoned about the same way (ADR 0048's composeTags): its tags
    union allergens onto the dish and its dietary claims must be intersected
    with the dish's own. Returns ``{"text": str, "tags": list}`` when the line
    is a part with a usable text and tags list, so `check_ingredients` can pass
    every part on to the dish-level composition check; ``None`` otherwise (a
    plain note-only line, or one broken enough that composing it would only
    compound the error already raised here)."""
    for extra in sorted(set(entry) - INGREDIENT_OBJECT_KEYS):
        err(rid, f"ingredients for {name!r}: {where} has unknown key {extra!r}")

    text = entry.get("text")
    if not isinstance(text, str) or not text.strip():
        err(rid, f"ingredients for {name!r}: {where} needs a non-empty 'text'")
        text = None
    label = repr(text) if text is not None else where

    raw_tags = entry.get("tags")
    tags = None
    if raw_tags is not None:
        if not isinstance(raw_tags, list):
            err(rid, f"ingredients for {name!r}: {label} tags must be a list")
        else:
            tags = raw_tags
            for t in tags:
                if t not in TAGS:
                    err(rid, f"ingredients for {name!r}: {label} has unknown tag {t!r}")

    # `trace` says "may contain"; that is a fact about a PART (an ingredient
    # that was actually used), never about a line with no tags to hang it off —
    # a line that states neither presence nor absence has nothing for `trace`
    # to qualify (see check_trace's own docstring on the present/traced split).
    if entry.get("trace") is not None and not tags:
        err(rid, f"ingredients for {name!r}: {label} carries a trace but no tags — "
                 "a trace belongs on a part; give the line its tags")
    check_trace(rid, entry, f"{label} on {name!r}")

    note = entry.get("note")
    note_source = entry.get("noteSource")
    if note is not None:
        if not isinstance(note, str) or not note.strip():
            err(rid, f"ingredients for {name!r}: {label} note must be a non-empty string")
        if note_source not in NOTE_SOURCES:
            err(rid, f"ingredients for {name!r}: {label} needs a noteSource "
                     f"({', '.join(sorted(NOTE_SOURCES))}) to go with its note")
    elif note_source is not None:
        err(rid, f"ingredients for {name!r}: {label} has noteSource but no note")

    if text is None or tags is None:
        return None
    return {"text": text, "tags": tags}


def check_ingredient_claims(rid, name, dish_tags, parts):
    """After `check_ingredients` has gathered every PART (an ingredient object
    carrying `tags`), check the dish's own dietary claims still hold once they
    are composed with ALL of them together — a recipe uses every listed
    ingredient, so this is the ADR 0048 `composeTags` rule with the whole part
    list standing in for a fully-ticked add-on selection, never a subset.

    For each dietary claim the dish's own `tags` make, EVERY part must state a
    tag that satisfies it (`DIET_FILTERS`, read out of site/js/dietary.js), and
    none may carry a tag that contradicts it (`CONTRADICTS`, out of
    site/js/addons.js) — otherwise the card would compose the claim away the
    moment the ingredients render, and nothing else here would say so. An
    ERROR, not a warning: the dish's tags are what the card shows before any
    composition, so a silent mismatch is a claim the reader is shown and the
    ingredients quietly contradict."""
    if not parts:
        return
    for tag in (t for t in (dish_tags or []) if t in CLAIM_TAGS):
        key = tag.replace("-option", "")
        clashes = CONTRADICTS.get(key, set())
        satisfying = set(DIET_FILTERS.get(key) or ([key] if key in STATED_CLAIM_TAGS else []))
        for part in parts:
            ptags = part["tags"]
            hit = next((t for t in ptags if t in clashes), None)
            if hit is not None:
                err(rid, f"ingredients for {name!r}: {part['text']!r} carries {hit!r}, "
                         f"which contradicts the dish's {tag!r} claim — composing the "
                         "ingredients (ADR 0048) would drop it silently; give the dish's "
                         f"tags without {tag!r}, or drop {hit!r} from that line")
            elif not any(t in satisfying for t in ptags):
                err(rid, f"ingredients for {name!r}: {part['text']!r} states no tag "
                         f"satisfying the dish's {tag!r} claim — composing the "
                         "ingredients (ADR 0048) would drop it silently; give that line "
                         f"a satisfying tag ({', '.join(sorted(satisfying))}), or remove "
                         f"{tag!r} from the dish")


def check_ingredients(rid, name, value):
    """`ingredients` is optional; when present it is a list whose entries are
    a plain string (one ungrouped line), an ingredient OBJECT (owner ruling,
    roadmap 350/020 step 4 — see `check_ingredient_object`), or a group object
    ``{"component": str, "items": [str | object, ...]}`` — ADR 0070, widened to
    let a group's items be objects too. Returns the list of every PART found
    (top-level or inside a group), so the caller can run
    `check_ingredient_claims` once the dish's own `tags` are in hand.

    Two rules beyond the shape, both load-bearing:

    * **Loose lines must lead.** A bare string or object after a component
      would render under that component's heading while claiming not to
      belong to it, so the reader cannot tell which block it is in. Refuse it
      at the gate rather than leave the render to guess.
    * **A component may not repeat.** Two "Sauce" groups would put two headings
      with the same name on one page and, worse, could key two different lines
      to the same tick hash (``"<component>: <text>"``, ADR 0067/0070). One
      component, one block.
    """
    parts = []
    if value is None:
        return parts
    shape = (f"ingredients for {name!r} must be a list of strings, {{text, ...}} "
             "objects, or {component, items} groups, or absent")
    if not isinstance(value, list):
        err(rid, shape)
        return parts
    seen_group = False
    components = set()
    for entry in value:
        if isinstance(entry, str):
            if seen_group:
                err(
                    rid,
                    f"ingredients for {name!r}: ungrouped line {entry!r} follows a component "
                    f"group — loose lines must come first, or give it a component of its own",
                )
            continue
        if not isinstance(entry, dict):
            err(rid, shape)
            return parts
        # A group is keyed by `component`; a group with the component key
        # dropped by mistake still names itself by `items`, so that shape is
        # kept a group too (and errors as one) rather than being reinterpreted
        # as a badly-formed ingredient object with a stray `items` key.
        is_group = "component" in entry or ("items" in entry and "text" not in entry)
        if not is_group:
            if seen_group:
                err(
                    rid,
                    f"ingredients for {name!r}: an ungrouped ingredient object follows a "
                    f"component group — loose lines must come first, or give it a "
                    f"component of its own",
                )
            part = check_ingredient_object(rid, name, entry, "an ingredient object")
            if part is not None:
                parts.append(part)
            continue
        seen_group = True
        component = entry.get("component")
        items = entry.get("items")
        if not isinstance(component, str) or not component.strip():
            err(rid, f"ingredients for {name!r}: a group needs a non-empty string component")
            continue
        if component in components:
            err(rid, f"ingredients for {name!r}: component {component!r} appears twice")
        components.add(component)
        if not isinstance(items, list) or not items or not all(
            isinstance(x, (str, dict)) for x in items
        ):
            err(
                rid,
                f"ingredients for {name!r}: component {component!r} needs a non-empty list "
                "of strings or ingredient objects",
            )
        else:
            for item in items:
                if isinstance(item, dict):
                    part = check_ingredient_object(
                        rid, name, item, f"an ingredient object under {component!r}"
                    )
                    if part is not None:
                        parts.append(part)
        for extra in set(entry) - {"component", "items"}:
            err(rid, f"ingredients for {name!r}: unknown key {extra!r} on component {component!r}")
    return parts


def check_image(rid, obj, where):
    """image is an optional self-hosted path; alt is required when set."""
    img = obj.get("image")
    if img is not None and not (isinstance(img, str) and img.strip()):
        err(rid, f"{where}: image must be a non-empty string path or null")
    if isinstance(img, str) and img.strip():
        alt = obj.get("alt")
        if not (isinstance(alt, str) and alt.strip()):
            err(rid, f"{where}: alt text is required when image is set (a11y)")


def check_rating(rid, obj, where):
    """Optional curated household rating on `obj` (a venue or a menu item): our
    own static 1..5 mark, distinct from the device-local personal ratings (which
    never touch the repo). When present it must be an integer 1..5 — a bool or a
    float is rejected. Absent = not rated (the field ships dormant until the
    owner supplies real values). Scale widened from 1..3 to 1..5 in ADR 0019."""
    r = obj.get("rating")
    if r is None:
        return
    if isinstance(r, bool) or not isinstance(r, int) or not (1 <= r <= 5):
        err(rid, f"{where}: rating must be an integer 1..5 or absent, got {r!r}")


# The "anywhere" branch (ADR 0155, owner-ruled 2026-09-08 on roadmap 470/050):
# Cook at Home's one public branch "should match any address or GPS
# coordinate". Declared as a VALUE in the address slot, exactly
# `{"anywhere": true}` — never an absent field or a null, which already mean
# "nobody has captured this yet". An object rather than a word because a
# misspelt word is still a plausible street address, and this gate cannot tell
# "Anywhere" the typo from "Anywhere" the street; a misspelt OBJECT is not a
# string at all, so it is refused here. site/js/locations.js's `isAnywhere` is
# the reader's twin of `is_anywhere` and must accept exactly the same value.
ANYWHERE = {"anywhere": True}

# Strings that are somebody reaching for the wildcard in the wrong spelling.
# Compared with every non-letter stripped, so "*", "?" and "-" (no letters at
# all — no real address is spelled without one) land on "" and are refused too.
_ANYWHERE_NEAR_MISSES = {"", "anywhere", "everywhere", "any", "anyaddress", "wildcard", "wherever", "whereveryouare"}


def is_anywhere(v):
    """True for exactly `{"anywhere": true}`. `is True`, not `== True`: in
    Python `1 == True`, so `{"anywhere": 1}` would otherwise slip through as
    the wildcard while the app — which compares with `=== true` — reads it as
    an object it cannot render."""
    return isinstance(v, dict) and set(v) == {"anywhere"} and v["anywhere"] is True


def looks_like_anywhere(v):
    """A STRING address that reads as an attempt at the wildcard."""
    return isinstance(v, str) and re.sub(r"[^a-z]", "", v.lower()) in _ANYWHERE_NEAR_MISSES


def check_coords(rid, obj, where):
    """lat/lng on `obj`: optional decimal coordinates for the maps handoff and
    distance sort. If given they must be real numbers in range, both-or-neither.
    Returns True when a usable pair is present. Used for both the top-level venue
    (single location) and each branch of a multi-location venue."""
    lat, lng = obj.get("lat"), obj.get("lng")
    for field, val, lo, hi in (("lat", lat, -90, 90), ("lng", lng, -180, 180)):
        if val is None:
            continue
        if not finite(val):
            err(rid, f"{where}: {field} must be a finite number")
        elif not (lo <= val <= hi):
            err(rid, f"{where}: {field} {val} out of range [{lo}, {hi}]")
    if (lat is None) != (lng is None):
        err(rid, f"{where}: lat and lng must be set together")
    return lat is not None and lng is not None


def is_part_date(v):
    return isinstance(v, str) and bool(PART_DATE_RE.match(v))


def start_of(d):
    """Widen a partial date to the first day it can mean, for ordering."""
    return d if len(d) == 10 else (f"{d}-01-01" if len(d) == 4 else f"{d}-01")


def check_temporal(rid, obj, field, where, scalar_check=None):
    """A field carrying the time dimension (ADR 0023): either the plain value,
    or a dated series [{value, from?, recorded?, note?}] oldest first. Returns
    the list of values so the caller can type-check each the way it always did —
    dating a field must never weaken the checks on what it holds.

    `from` is world time (when it became true out there), `recorded` is record
    time (when we read it). An entry needs at least one of them once a series
    has more than one entry, or nothing can order it."""
    val = obj.get(field)
    if not isinstance(val, list):
        return [val] if field in obj else []

    values = []
    prev_key = None
    for i, e in enumerate(val):
        at = f"{where}: {field}[{i}]"
        if not isinstance(e, dict) or "value" not in e:
            err(rid, f"{at} must be an object with a 'value'")
            continue
        values.append(e["value"])
        for k in ("from", "recorded"):
            if k in e and e[k] is not None and not is_part_date(e[k]):
                err(rid, f"{at}: {k} must be an ISO date (YYYY[-MM[-DD]]), got {e[k]!r}")
        if "note" in e and e["note"] is not None and not isinstance(e["note"], str):
            err(rid, f"{at}: note must be a string")
        # A reading that came from somewhere other than the venue's own
        # `verifiedBy` states its own method; otherwise it inherits (ADR 0031).
        if "method" in e and e["method"] is not None and e["method"] not in MENU_METHODS:
            err(rid, f"{at}: method {e['method']!r} not in {sorted(MENU_METHODS)}")
        for k in e:
            if k not in ("value", "from", "recorded", "note", "method"):
                err(rid, f"{at}: unknown key {k!r}")
        # Ordering: a series the reader has to re-sort is a series that will be
        # read wrong by hand. Undated entries may only lead.
        key = e.get("from") or e.get("recorded")
        if key is None:
            if len(val) > 1 and i > 0:
                err(rid, f"{at}: needs a 'from' or 'recorded' — only the first entry may be undated")
        elif is_part_date(key):
            if prev_key is not None and start_of(key) < start_of(prev_key):
                err(rid, f"{at}: entries must be oldest first ({key} follows {prev_key})")
            prev_key = key
    if len(val) == 1 and not (val[0].get("from") or val[0].get("recorded")):
        warn(rid, f"{where}: {field} is a one-entry series with no date — a plain value says the same thing")
    return values


def check_dish_rules(rid, item, name, is_recipes):
    """`minQty` and `unit` (roadmap 200/170, ADR 0166): how a dish is sold.

    Both optional and both only where the venue's menu prints them - a unit the
    menu never states is not ours to supply. `minQty` is the least the venue will
    take: an integer of 2 or more (1 is the default and a stored 1 is noise, so it
    is refused rather than ignored). `unit` is from a closed set. A unit describes
    a PRICE, so it needs one; a weighed unit cannot also carry a minimum, because
    a count of 100 g portions is a different claim from "minimum order 3".
    Neither means anything on a recipe, which is cooked, not ordered.
    """
    where = repr(name)
    minq = item.get("minQty")
    unit = item.get("unit")
    if minq is not None:
        if isinstance(minq, bool) or not isinstance(minq, int) or minq < 2:
            err(rid, f"minQty for {where} must be a whole number of 2 or more, or absent (got {minq!r})")
        if is_recipes:
            err(rid, f"minQty on {where}: a recipe is cooked, not ordered, so it has no minimum order")
    if unit is not None:
        if not isinstance(unit, str) or unit not in DISH_UNITS:
            err(rid, f"unit for {where} must be one of {sorted(DISH_UNITS)} or absent (got {unit!r})")
        else:
            if is_recipes:
                err(rid, f"unit on {where}: a recipe has no price for a unit to describe")
            if item.get("price") is None:
                err(rid, f"unit {unit!r} on {where}: the dish has no price for it to describe")
            if unit in WEIGHED_UNITS and minq is not None:
                err(rid, f"{where} is priced {unit!r} and also has a minQty: a minimum count of "
                         "weighed portions is not a claim the menu makes")


def check_dish_measure(rid, item, name, is_recipes):
    """`measure` (roadmap 260/060, ADR 0173): optional, from DISH_MEASURES.

    It exists only for a restaurant dish: a recipe's measures are converted by its
    own page (ADR 0170, 0172), so a marker there would be read by nothing.
    """
    if "measure" not in item:
        return
    m = item["measure"]
    if not isinstance(m, str) or m not in DISH_MEASURES:
        err(rid, f"measure for {name!r} must be one of {sorted(DISH_MEASURES)} or absent (got {m!r})")
    elif is_recipes:
        err(rid, f"measure on {name!r}: a recipe's measures are converted by its own page, so nothing reads this")


def _numbers_in(text):
    """The numbers a piece of prose writes, as strings ("20", "10", "0.5")."""
    return set(re.findall(r"(?<![\d.])\d+(?:\.\d+)?(?![\d])", text))


def check_vessels(rid, item, name):
    """`vessels` (roadmap 250/090, ADR 0175): optional, recipes only in effect.

    A vessel is DATA: the exact words a step uses for it, what shape it is, and the
    size or count those words state, so a scaled recipe can show a different tin
    beside them. Every claim the record makes must be checkable against the words
    it came from, or the suggestion would rest on a figure nobody can see:
      - `text` is in the method exactly once, across ALL steps (it is the key, so
        it must name one place; no step number to rot when a step is inserted);
      - every figure in `size`/`count` is a figure `text` writes;
      - `doneness`, where given, is the recipe's own words verbatim and holds no
        digit (a cue with a figure is a clock, and 17i governs those).
    """
    if "vessels" not in item:
        return
    where = f"vessels for {name!r}"
    vessels = item["vessels"]
    steps = item.get("steps")
    if not isinstance(vessels, list) or not vessels:
        err(rid, f"{where} must be a non-empty list or absent")
        return
    if not isinstance(steps, list) or not all(isinstance(x, str) for x in steps):
        err(rid, f"{where}: a recipe with no method has nothing for a vessel to be named in")
        return
    seen = set()
    for n, v in enumerate(vessels, 1):
        at = f"{where}, entry {n}"
        if not isinstance(v, dict):
            err(rid, f"{at} must be an object")
            continue
        extra = sorted(set(v) - VESSEL_KEYS)
        if extra:
            err(rid, f"{at} has unknown key(s) {extra}; allowed: {sorted(VESSEL_KEYS)}")
        text = v.get("text")
        if not isinstance(text, str) or not text.strip():
            err(rid, f"{at}: text must be the exact words the method uses for the vessel")
            continue
        if text in seen:
            err(rid, f"{at}: text {text!r} is listed twice")
        seen.add(text)
        hits = sum(step.count(text) for step in steps)
        if hits != 1:
            err(rid, f"{at}: text {text!r} must appear in the method exactly once (found {hits})")
        shape = v.get("shape")
        if shape not in VESSEL_SHAPES:
            err(rid, f"{at}: shape must be one of {sorted(VESSEL_SHAPES)} (got {shape!r})")
            continue
        noun = v.get("noun")
        if not isinstance(noun, str) or not noun.strip() or len(noun) > 30:
            err(rid, f"{at}: noun must be a short word for the vessel, such as 'tin' or 'ramekins'")
        written = _numbers_in(text)
        if shape == "count":
            count = v.get("count")
            if isinstance(count, bool) or not isinstance(count, int) or count < 2:
                err(rid, f"{at}: a count vessel needs a whole `count` of 2 or more")
            elif str(count) not in written:
                err(rid, f"{at}: count {count} is not a figure its text {text!r} writes")
            for k in ("size", "unit", "doneness"):
                if k in v:
                    err(rid, f"{at}: a count vessel has no {k}")
            continue
        if "count" in v:
            err(rid, f"{at}: only a count vessel carries a count")
        unit = v.get("unit", "cm")
        if unit not in VESSEL_UNITS:
            err(rid, f"{at}: unit must be one of {sorted(VESSEL_UNITS)} or absent for cm (got {unit!r})")
        size = v.get("size")
        want = 2 if shape == "rect" else 1
        if (
            not isinstance(size, list) or len(size) != want
            or not all(isinstance(x, (int, float)) and not isinstance(x, bool) and x > 0 for x in size)
        ):
            err(rid, f"{at}: a {shape} vessel needs `size` as {want} positive number(s)")
        else:
            for x in size:
                lo, hi = (2, 40) if unit == "in" else (5, 100)
                if not lo <= x <= hi:
                    err(rid, f"{at}: size {x} {unit} is outside {lo}-{hi}; a typo for a tin")
                if (str(int(x)) if x == int(x) else str(x)) not in written:
                    err(rid, f"{at}: size {x} is not a figure its text {text!r} writes")
        cue = v.get("doneness")
        if cue is not None:
            if not isinstance(cue, str) or not cue.strip():
                err(rid, f"{at}: doneness must be the recipe's own words for its test, or absent")
            elif re.search(r"\d", cue):
                err(rid, f"{at}: doneness {cue!r} holds a figure; a cue is a test, never a time (17i)")
            elif not any(cue in step for step in steps):
                err(rid, f"{at}: doneness {cue!r} is not in the recipe's own method, word for word")


def check_available(rid, obj, where):
    """Optional availability window on a menu section or dish (ADR 0023):
    {from?, to?, offBy?, season?, note?}. `from`/`to` are world time (the days it
    was first/last on the menu); `offBy` is record time (the day we confirmed it
    was gone, for the usual case where the real removal date is unknowable);
    `season` recurs every year."""
    a = obj.get("available")
    if a is None:
        return
    if not isinstance(a, dict):
        err(rid, f"{where}: available must be an object or absent")
        return
    for k in ("from", "to", "offBy"):
        if k in a and a[k] is not None and not is_part_date(a[k]):
            err(rid, f"{where}: available.{k} must be an ISO date (YYYY[-MM[-DD]]), got {a[k]!r}")
    if "season" in a and a["season"] is not None and a["season"] not in SEASONS:
        err(rid, f"{where}: available.season must be one of {sorted(SEASONS)}, got {a['season']!r}")
    if "note" in a and a["note"] is not None and not isinstance(a["note"], str):
        err(rid, f"{where}: available.note must be a string")
    for k in a:
        if k not in ("from", "to", "offBy", "season", "note"):
            err(rid, f"{where}: available has unknown key {k!r}")
    if is_part_date(a.get("from")) and is_part_date(a.get("to")) and start_of(a["to"]) < start_of(a["from"]):
        err(rid, f"{where}: available.to {a['to']} is before available.from {a['from']}")
    if not any(k in a for k in ("from", "to", "offBy", "season")):
        err(rid, f"{where}: available must state at least one of from/to/offBy/season")


def check_served(rid, section, hours, where):
    """`section.served`: the hours of the day a section is actually served
    (ROADMAP 28c) — "Mon–Fri 11:30–17:30", the thing `available` cannot say.

    EXACTLY the shape of a venue's `hours`: all seven day keys, each a list of
    [open, close] "HH:MM" pairs, [] meaning not served that day. Reusing the
    shape verbatim is the point — site/js/hours.js's week reasoning then applies
    to a section unchanged, and there is one engine rather than two.

    ONE EXTENSION OVER `hours`: `open` may be null, meaning "from opening".
    `hours` already allows a null close for "till late"; this is the symmetric
    case, and it is needed because real menus say *"served till 2pm"* without
    stating a start. Writing a start time we were never told would be inventing
    evidence, so `[[null, "14:00"]]` says exactly what the shop said. Both ends
    null is rejected: it describes no window at all.

    `served` and `available` may COEXIST — they answer different questions ("is
    this on the menu this month?" vs "is it being served at this hour?")."""
    served = section.get("served")
    if served is None:
        return
    if not isinstance(served, dict):
        err(rid, f"{where}: served must be an object keyed mon..sun, or absent")
        return
    if set(served) != set(DAYS):
        err(rid, f"{where}: served must have exactly the 7 day keys {DAYS}, got {sorted(served)}")
        return
    any_window = False
    for day, intervals in served.items():
        if not isinstance(intervals, list):
            err(rid, f"{where}: served[{day}] must be a list of intervals ([] = not served that day)")
            continue
        for iv in intervals:
            if not (isinstance(iv, list) and len(iv) == 2):
                err(rid, f"{where}: served[{day}] interval must be [open, close], got {iv!r}")
                continue
            o, c = iv
            o_ok = o is None or (isinstance(o, str) and TIME_RE.match(o))
            c_ok = c is None or (isinstance(c, str) and TIME_RE.match(c))
            if not o_ok:
                err(rid, f"{where}: served[{day}] open {o!r} must be 'HH:MM' or null (null = from opening)")
            if not c_ok:
                err(rid, f"{where}: served[{day}] close {c!r} must be 'HH:MM' or null")
            if o is None and c is None:
                err(rid, f"{where}: served[{day}] states neither a start nor an end — that is not a window")
            # The SAME rule as `hours`, deliberately: `servedStatus` resolves a
            # window through the very same `segments()`, so a late-night menu
            # served 22:00–02:00 must be expressible here or one engine would be
            # reading two dialects (ADR 0094).
            check_close_against_open(rid, o, c, where, "served", day)
            if o_ok and c_ok and not (o is None and c is None):
                any_window = True
        clash = overlapping(intervals) if isinstance(intervals, list) else None
        if clash:
            err(rid, f"{where}: served[{day}] {clash[0]!r} and {clash[1]!r} "
                     f"overlap — one day, one set of windows")
    if not any_window:
        err(rid, f"{where}: served has no window on any day — omit the field instead")

    # A section served when the venue is shut is not a schema error — it is a
    # transcription that needs a human. A WARNING, because the venue's hours and
    # the section's window are two separate readings and either one may be the
    # stale one; the validator cannot know which, and silently trimming the
    # section to fit the hours would destroy what the menu actually said.
    if not isinstance(hours, dict):
        return
    for day in DAYS:
        windows = served.get(day)
        open_ivs = hours.get(day)
        # A day the venue never published (`None`, ADR 0105) fails the `list`
        # test and is skipped — deliberately. "Served on a day the venue is
        # shut" needs to know the venue is shut, and on that day we do not.
        if not isinstance(windows, list) or not windows or not isinstance(open_ivs, list):
            continue
        if not open_ivs:
            warn(rid, f"{where}: served on {day}, but the venue's hours say it is closed that day")
            continue
        for iv in windows:
            if not (isinstance(iv, list) and len(iv) == 2):
                continue
            o, c = iv
            # COMPARED IN MINUTES (ADR 0094). The lexical form these two lines
            # used was right while every close was after its open and silently
            # WRONG the moment one wraps: against a venue trading 16:30–03:00,
            # "22:00" > "03:00" is true as text, so a section served squarely
            # inside opening hours was warned about as being served after close.
            # A false warning on the one venue the feature was built for is how
            # a warning stream stops being read.
            venue_spans = [s for s in (span_minutes(*x[:2]) for x in open_ivs
                                       if isinstance(x, list) and len(x) == 2) if s]
            if isinstance(o, str) and TIME_RE.match(o) and venue_spans and all(
                minutes(o) < start for start, _ in venue_spans
            ):
                warn(rid, f"{where}: served from {o} on {day}, before the venue opens")
            if isinstance(c, str) and TIME_RE.match(c) and venue_spans:
                served_span = span_minutes(o, c)
                # The section's own close, on the same absolute scale as the
                # venue's — so a section that wraps is measured at its wrapped
                # end rather than at the small number it is written as.
                close_at = served_span[1] if served_span else minutes(c)
                if all(close_at > end for _, end in venue_spans):
                    warn(rid, f"{where}: served until {c} on {day}, after the venue closes")


def check_section_ids(rid, menu):
    """`sectionId`: a section's stored, immutable identity (ADR 0058).

    The anchor `#section-<id>` is built from this and never from the heading, so
    renaming a heading no longer invalidates every link to it — the fault ADR
    0057's rename fired, and ADR 0051's ruling ("identity must be immutable")
    one level up the tree.

    Two gates, and uniqueness is the one with teeth: two sections sharing an id
    means one anchor in the document, and the second section becomes unreachable
    by link and invisible to the scroll-spy — silently, because a duplicate
    `id` attribute is valid HTML that `querySelector` simply resolves to the
    first match.

    Presence became REQUIRED on 2026-08-16, once the last of 235 sections was
    seeded. It was deliberately ungated for the few hours in between: a parallel
    session held six venue files open, and a required field that 25 sections
    could not yet satisfy would have turned this gate red on `main` for
    everyone. `tools/seed_section_ids.py --check` reported the gap meanwhile."""
    seen = {}
    for section in menu:
        if not isinstance(section, dict):
            continue
        sid = section.get("sectionId")
        where = f"section {section.get('section')!r}"
        if sid is None:
            err(rid, f"{where}: no sectionId — run tools/seed_section_ids.py. "
                     "An anchor derived from the heading is not an identity (ADR 0058)")
            continue
        if not isinstance(sid, str) or not sid.strip():
            err(rid, f"{where}: sectionId must be a non-empty string, got {sid!r}")
            continue
        if sid != slug(sid):
            # Not cosmetic: the id goes straight into an `id` attribute and a
            # URL fragment. A space or a capital there is a link that works in
            # one browser and not the next.
            err(rid, f"{where}: sectionId {sid!r} is not a slug — expected {slug(sid)!r}")
        if sid in seen:
            err(rid, f"{where}: sectionId {sid!r} is already used by section {seen[sid]!r} "
                     "— one anchor cannot address two sections")
        else:
            seen[sid] = section.get("section")


def check_menus(rid, data, menu, is_recipes):
    """`menus`: a venue whose branches serve different menus (ADR 0180, stage 1 of
    ADR 0169's model). The sections stay in one list, `menu`, and each names the
    menu it belongs to, so every reader of `menu` still sees the whole venue.

    Absent is the ordinary venue, one menu served at every branch, and then nothing
    here applies except that no section may name a menu. Everything refused below
    has no symptom on a screen: a section naming a menu that does not exist would
    simply never be shown, and a branch serving none would show another's prices."""
    menus = data.get("menus")
    named = [s for s in menu if isinstance(s, dict) and "menu" in s]
    if menus is None:
        for s in named:
            err(rid, f"section {s.get('section')!r} names menu {s['menu']!r}, but the "
                     "venue declares no `menus`")
        return
    if is_recipes:
        err(rid, "a recipe collection has no `menus`: its recipes are not served at a branch")
        return
    if not isinstance(menus, list) or len(menus) < 2:
        err(rid, "menus must list two or more: one menu served everywhere is the "
                 "ordinary venue, and says nothing")
        return
    branches = [b.get("id") for b in data.get("locations") or [] if isinstance(b, dict)]
    if not branches:
        err(rid, "menus needs `locations`: a menu is served at a branch")
    ids, names, served = set(), set(), set()
    for i, m in enumerate(menus):
        where = f"menus[{i}]"
        if not isinstance(m, dict):
            err(rid, f"{where} must be an object")
            continue
        check_keys(rid, m, MENU_KEYS, where)
        mid, name = m.get("id"), m.get("name")
        if not (isinstance(mid, str) and mid and mid == slug(mid)):
            err(rid, f"{where}: id must be a slug, got {mid!r}")
        elif mid in ids:
            err(rid, f"{where}: menu id {mid!r} is used twice")
        ids.add(mid)
        if not (isinstance(name, str) and name.strip()):
            err(rid, f"{where}: name must be a non-empty string: a reader chooses by it")
        elif name in names:
            err(rid, f"{where}: two menus are both called {name!r}, so nobody could choose")
        names.add(name)
        at = m.get("branches")
        if not isinstance(at, list) or not at:
            err(rid, f"{where}: branches must name at least one branch that serves it")
            at = []
        for b in at:
            if b not in branches:
                err(rid, f"{where}: branch {b!r} is not one of this venue's {branches}")
        if len(set(map(str, at))) != len(at):
            err(rid, f"{where}: a branch is listed twice")
        served.update(map(str, at))
        # The venue's own `verified` is the FIRST menu's reading, because that is
        # what every screen already dates. A second menu read on another day must
        # say so itself: borrowing the venue's date would claim a reading nobody made.
        if i == 0:
            for k in ("verified", "verifiedBy"):
                if k in m:
                    err(rid, f"{where}: the first menu's {k} is the venue's own; "
                             "say it once, there")
        else:
            for k in ("verified", "verifiedBy"):
                if k not in m:
                    err(rid, f"{where}: {k} is missing: write null if this menu's "
                             "reading is not known, never leave it to the venue's")
            when, by = m.get("verified"), m.get("verifiedBy")
            if when is not None and not (isinstance(when, str) and DATE_RE.match(when)):
                err(rid, f"{where}: verified must be null or an ISO date, got {when!r}")
            if by is not None and by not in MENU_METHODS:
                err(rid, f"{where}: verifiedBy {by!r} not in {sorted(MENU_METHODS)}")
            if by is not None and when is None:
                err(rid, f"{where}: verifiedBy is set but verified is null")
    for b in branches:
        if b not in served:
            err(rid, f"branch {b!r} serves none of the venue's menus; a reader there "
                     "would be shown another branch's prices")
    used = set()
    for s in menu:
        if not isinstance(s, dict):
            continue
        if s.get("menu") not in ids:
            err(rid, f"section {s.get('section')!r}: menu {s.get('menu')!r} is not one "
                     f"of {sorted(map(str, ids))}; with `menus` every section names its own")
        used.add(s.get("menu"))
    for mid in sorted(map(str, ids - used)):
        err(rid, f"menu {mid!r} has no sections")


def check_branch_id(rid, branch, where, seen):
    """A branch's `id`: its stored, immutable identity (ADR 0103).

    A branch had two names before this and neither was one. Its POSITION —
    `data.js` projects `locations[0]` to the top level, so reordering the array
    moves the venue's address, phone and hours to a different shop, silently.
    And its `label`, which is optional, free text, and the field a transcriber
    is most likely to tidy.

    The gate is ADR 0058's, one entity over, and uniqueness is again the half
    with teeth: two branches sharing an id means a per-branch price override
    (ADR 0080 D4), a closure notice (`210/040`) or a reader's own stored
    preference lands on whichever one a lookup happens to reach first. Unlike a
    duplicate `sectionId` this one has no visible symptom at all — nothing
    renders a branch id — so the gate is the ONLY thing that can ever say so.

    Presence is REQUIRED from the day all 47 were seeded, which is the same day
    the field was added: there was no window to leave it ungated in, because no
    reader existed to break. `tools/seed_branch_ids.py --check` reports the gap
    for anyone adding a branch by hand."""
    bid = branch.get("id")
    if bid is None:
        err(rid, f"{where}: no id — run tools/seed_branch_ids.py. A branch addressed by its "
                 "position in the array is not an identity (ADR 0103)")
        return
    if not isinstance(bid, str) or not bid.strip():
        err(rid, f"{where}: id must be a non-empty string, got {bid!r}")
        return
    if bid != slug(bid):
        # Same reason as `sectionId`: whatever ends up pointing at a branch —
        # a URL, a stored key, an `absent_at_location_ids` list — is safest
        # holding a slug, and the cheapest moment to require one is now, while
        # nothing holds one yet.
        err(rid, f"{where}: id {bid!r} is not a slug — expected {slug(bid)!r}")
    if bid in seen:
        err(rid, f"{where}: id {bid!r} is already used by {seen[bid]} "
                 "— two branches cannot share one identity")
    else:
        # The earlier branch is named by its index AND its label: the index is
        # what the reader scrolls to, the label is what they recognise.
        label = branch.get("label")
        seen[bid] = f"{where}" + (f" ({label!r})" if isinstance(label, str) and label.strip() else "")


def check_section_note(rid, section):
    """`section.note`: the qualifier a venue prints beside its heading — "12 and
    under", "Gold Card holders only" (ADR 0057). Prose, deliberately: it is
    where a qualifier lives that has no structure to go into.

    A TIMETABLE IS NO LONGER ONE OF THOSE. `served` (ROADMAP 28c) took the four
    windows this field used to carry as prose — "served till 2pm", "Mon–Fri
    11:30–17:30" — because a note nothing reads cannot tell a reader at 9pm that
    the Gold Card menu is not on. What is left here is the class of qualifier a
    machine still has nothing to say about: who may order it, not when.

    Distinct from `available.note`, which says why a section is on the menu at
    all. The gate below is the one that matters: the point of the field is that
    the qualifier LEFT the heading, so a note still embedded in the section name
    means the split was started and not finished — the heading is long again,
    and the reader sees the same phrase twice."""
    note = section.get("note")
    if note is None:
        return
    where = f"section {section.get('section')!r}"
    if not isinstance(note, str) or not note.strip():
        err(rid, f"{where}: note must be a non-empty string, got {note!r}")
        return
    name = section.get("section")
    if isinstance(name, str) and note.strip().lower() in name.lower():
        err(rid, f"{where}: note {note!r} is still inside the section name — take it out of the heading")


def check_revisions(rid, obj, where):
    """Optional dated log of what changed about a dish — the muffin that went
    vegan (ADR 0023). `date` is world time (when it changed), `recorded` is
    record time (when we learned); at least one, because an undated change
    answers none of the questions the log exists for."""
    revs = obj.get("revisions")
    if revs is None:
        return
    if not isinstance(revs, list):
        err(rid, f"{where}: revisions must be a list or absent")
        return
    for i, rv in enumerate(revs):
        at = f"{where}: revisions[{i}]"
        if not isinstance(rv, dict):
            err(rid, f"{at} must be an object")
            continue
        if not (isinstance(rv.get("change"), str) and rv["change"].strip()):
            err(rid, f"{at}: change must be a non-empty string")
        for k in ("date", "recorded"):
            if k in rv and rv[k] is not None and not is_part_date(rv[k]):
                err(rid, f"{at}: {k} must be an ISO date (YYYY[-MM[-DD]]), got {rv[k]!r}")
        if not (is_part_date(rv.get("date")) or is_part_date(rv.get("recorded"))):
            err(rid, f"{at}: needs a 'date' (when it changed) or 'recorded' (when we learned)")
        for k in rv:
            if k not in ("date", "recorded", "change"):
                err(rid, f"{at}: unknown key {k!r}")


# Closed set, mirroring site/js/needs.js KINDS. Kept in step by
# test_validate.py, which fails if the two drift: a kind the renderer doesn't
# know is silently dropped on the page, so the data would claim a gap the
# reader never sees.
NEED_KINDS = ("price", "ingredients", "allergens", "name", "availability")


def check_needs(rid, obj, where):
    """Optional per-dish record of what we know we DON'T know about it.

    Distinguishes "the shop prices this on application" from "we failed to read
    it" — `price: null` had been carrying both. Also the worklist: `needs.py`
    derives it, so ROADMAP.md never has to name a dish again.

    `what` is a closed set; `note` says why it is open; `since` is record time
    (the day we noticed), never world time — nothing happened in the world.
    """
    needs = obj.get("needs")
    if needs is None:
        return
    if not isinstance(needs, list):
        err(rid, f"{where}: needs must be a list or absent")
        return
    if not needs:
        err(rid, f"{where}: needs must not be empty — omit it instead")
        return
    seen = set()
    for i, n in enumerate(needs):
        at = f"{where}: needs[{i}]"
        if not isinstance(n, dict):
            err(rid, f"{at} must be an object")
            continue
        what = n.get("what")
        if what not in NEED_KINDS:
            err(rid, f"{at}: what must be one of {', '.join(NEED_KINDS)}, got {what!r}")
        elif what in seen:
            err(rid, f"{at}: duplicate what {what!r} — one entry per kind")
        else:
            seen.add(what)
        if "note" in n and n["note"] is not None:
            if not (isinstance(n["note"], str) and n["note"].strip()):
                err(rid, f"{at}: note must be a non-empty string or absent")
        if "since" in n and n["since"] is not None and not is_part_date(n["since"]):
            err(rid, f"{at}: since must be an ISO date (YYYY[-MM[-DD]]), got {n['since']!r}")
        for k in n:
            if k not in ("what", "note", "since"):
                err(rid, f"{at}: unknown key {k!r}")
    # A priced dish claiming its price is unread is a leftover: the renderer
    # shows the price and hides the "?", so the gap would sit in the data
    # forever, invisible, and needs.py would keep reporting a job that's done.
    if obj.get("price") is not None and any(
        isinstance(n, dict) and n.get("what") == "price" for n in needs
    ):
        err(rid, f"{where}: has a price but still claims needs.what='price' — drop the entry")


def check_add_on_price(rid, obj, where):
    """A price on an add-on group or one of its options (ADR 0048 §2).

    Optional, non-negative, finite, never a bool — and, unlike a dish price,
    **never null**. A dish price carries three states: a number; a `null`
    meaning "the shop prices this on application", rendered `—`; and a `null`
    plus a `needs: price` entry meaning "we failed to read it", rendered `?`
    (site/js/needs.js `priceUnknown`). An add-on must not inherit that
    ambiguity — nothing on the add-on screen can tell the three apart — so if we
    do not know what an extra costs it stays in the prose and is not structured
    yet."""
    if "price" not in obj:
        return
    p = obj["price"]
    if p is None:
        err(
            rid,
            f"{where}: price must not be null — a dish price uses null for two "
            "different unknowns (priced on application, and unread); an add-on "
            "price says a number or says nothing, and free is 0 (ADR 0048)",
        )
        return
    if isinstance(p, bool) or not isinstance(p, (int, float)):
        err(rid, f"{where}: price must be a number, got {p!r}")
    elif not math.isfinite(p):
        err(rid, f"{where}: price must be a finite number, got {p!r}")
    elif p < 0:
        err(rid, f"{where}: price must not be negative, got {p!r}")


# A venue may charge different amounts through different doors. The closed set
# is short on purpose: each value is a DOOR, not a brand, so a second delivery
# platform is another entry under "delivery" rather than a new channel key.
PRICE_CHANNELS = {
    "delivery",  # a third-party platform (Uber Eats, Delivereasy…)
    "online",    # the venue's own online-ordering storefront
}


def check_price_channels(rid, data):
    """`record.priceChannels`: what a dish's `prices` map is allowed to say, and
    where each of those readings came from. Returns the declared channel keys.

    WHY THIS EXISTS, and it is not a hypothetical. On 2026-09-06 the owner
    photographed the in-store menus at KK Malaysian and R & S Satay Noodle
    House and they did not agree with what Faves was showing. Not slightly:
    KK's satay was $19.00 on the counter card and $24.00 in the record, and
    twenty-one of R & S's dishes sat at a flat 1.65× their printed price. The
    records were not stale and they were not wrong — KK's carried
    `verifiedBy: "delivery-app"` and said so honestly. They were reading a
    DIFFERENT PRICE LIST.

    That breaks the refresh rule's own test (`ARCHITECTURE.md`, "Refreshing a
    menu": *did the shop change it, or did we?*) because the answer is neither.
    Appending the counter price as a change would have written a 20-40% price
    CUT into the history that never happened; overwriting as a correction would
    have thrown away a true reading of a real price somebody actually pays. The
    owner ruled on 2026-09-06 to model the thing itself.

    So: **`price` is what you pay at the counter.** Every other door hangs off
    `prices`, and the venue declares each door ONCE here rather than repeating a
    platform name and a date on all seventy dishes — that is both the honest
    shape (one reading of one platform's menu on one day) and the reason this
    costs the payload almost nothing.

    The check that carries the weight is that a dish may not name a channel the
    venue has not declared. Without it, a typo produces a price on a door
    nobody can see, which is exactly the class of silent wrongness this whole
    feature exists to end."""
    channels = data.get("priceChannels")
    if channels is None:
        return set()
    if not isinstance(channels, dict):
        err(rid, "priceChannels must be an object keyed by channel")
        return set()
    declared = set()
    for key, meta in channels.items():
        if key not in PRICE_CHANNELS:
            err(rid, f"priceChannels key {key!r} not in {sorted(PRICE_CHANNELS)} — "
                     "a channel is a DOOR, not a brand; a second platform is "
                     "another entry under the same door")
            continue
        if not isinstance(meta, dict):
            err(rid, f"priceChannels.{key} must be an object")
            continue
        for k in meta:
            if k not in {"platform", "recorded", "method", "note"}:
                err(rid, f"priceChannels.{key}.{k} is not a field of a channel")
        if not str(meta.get("platform", "")).strip():
            err(rid, f"priceChannels.{key}: platform is required — "
                     "'delivery' without a name tells a reader nothing they can act on")
        # The method is what makes the second price as accountable as the first.
        # A channel reading is a reading: it says how it was obtained or it is
        # an assertion (ADR 0031).
        if meta.get("method") not in MENU_METHODS:
            err(rid, f"priceChannels.{key}: method must be one of {sorted(MENU_METHODS)}")
        if not DATE_RE.match(str(meta.get("recorded", ""))):
            err(rid, f"priceChannels.{key}: recorded must be a YYYY-MM-DD date")
        declared.add(key)
    return declared


def check_item_prices(rid, item, where, declared):
    """A dish's `prices` — the same dish's price on another channel."""
    prices = item.get("prices")
    if prices is None:
        return
    if not isinstance(prices, dict) or not prices:
        err(rid, f"{where}: prices must be a non-empty object keyed by channel")
        return
    if item.get("price") is None:
        # Otherwise the app would show a delivery price as though it were the
        # counter price, which is the original defect wearing a new hat.
        err(rid, f"{where}: has prices for another channel but no counter price — "
                 "`price` is what you pay in the shop and it is what every screen "
                 "renders; a channel price may only ever sit BESIDE it")
    for key, value in prices.items():
        if key not in declared:
            err(rid, f"{where}: prices.{key} is not declared in the venue's "
                     "priceChannels — a price on a door nobody can see")
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            err(rid, f"{where}: prices.{key} must be a number, got {value!r}")
        elif not math.isfinite(value) or value < 0:
            err(rid, f"{where}: prices.{key} must be a finite, non-negative number")


REPLACES_MAX = 60


def check_replaces_shape(rid, g, where, selects):
    """`replaces` on a pick-one group (ADR 0168): the thing a swap takes the place
    of, in the menu's own words ("milk bun"). The picker says "instead of the milk
    bun" and the order line carries it, so the kitchen is not left to infer it.

    Refused where it would mean nothing or something false, for the reason ADR
    0156 and 0159 give (a field that does nothing is one a transcriber believes
    is doing something):

    - a `selects` group chooses WHICH plate (a size, a protein); there is nothing
      it takes the place of, and the field would never be read;
    - a pick-many group is a list of extras, not one thing swapped for another;
    - it is a noun phrase, not a sentence: the app supplies "instead of the", so a
      leading article or "instead" would print twice.

    Whether the MENU says it is a separate gate over the dishes that offer the
    group (`check_replaces_stated`): that one needs the menu, this one does not."""
    if "replaces" not in g:
        return
    r = g["replaces"]
    if selects:
        err(rid, f"{where}: replaces does not apply to a selects group — a variant "
                 "chooses which plate, it takes the place of nothing (ADR 0130, ADR 0168)")
        return
    if g.get("select") != "one":
        err(rid, f"{where}: replaces only applies to a pick-one group — a swap puts one "
                 "thing in the place of another (ADR 0168)")
    if not isinstance(r, str) or not r.strip():
        err(rid, f"{where}: replaces must be a non-empty string, got {r!r} — absent already "
                 "means the group replaces nothing named (ADR 0168)")
        return
    if r != r.strip() or any(ord(c) < 32 for c in r):
        err(rid, f"{where}: replaces must be trimmed and free of control characters, got {r!r}")
    if len(r) > REPLACES_MAX:
        err(rid, f"{where}: replaces is {len(r)} characters, over {REPLACES_MAX} — name the "
                 "component, not the sentence")
    if re.match(r"(?i)(the|a|an|instead|in place)\b", r.strip()):
        err(rid, f"{where}: replaces {r!r} starts with an article or \"instead\" — write the "
                 "noun phrase alone (\"milk bun\"); the app says \"instead of the …\" (ADR 0168)")


def check_replaces_stated(rid, data, defs):
    """A swap may only name what the MENU says it replaces (ADR 0168).

    The picker would print "instead of the milk bun" under the owner's name for a
    venue's option, and a venue's food is not ours to describe. So every dish that
    offers a `replaces` group must state the phrase itself — in its own `desc` or
    in its section's `note` — compared case-insensitively, as whole words (review
    F12c: "bun" is not stated by "bundle"). Not stated in ONE of the
    dishes sharing a group is an error, not a warning: the group's wording would be
    a claim about that dish that nothing on its menu supports, and the fix is to
    leave `replaces` out (or give that dish its own group), never to guess."""
    for section in data.get("menu") or []:
        if not isinstance(section, dict):
            continue
        for item in section.get("items") or []:
            if not isinstance(item, dict):
                continue
            for g in groups_for(defs, section, item):
                r = g.get("replaces")
                if not isinstance(r, str) or not r.strip() or is_selects(g):
                    continue
                said = " ".join(
                    str(x) for x in (item.get("desc"), section.get("note")) if isinstance(x, str)
                ).lower()
                # Whole words: "bun" must not be satisfied by "bundle" (review F12c),
                # which would pass a wording gate on text that says nothing of it.
                if not re.search(rf"(?<!\w){re.escape(r.strip().lower())}(?!\w)", said):
                    err(rid, f"add-on group {g.get('id')!r}: replaces {r!r}, but "
                             f"{item.get('name')!r} (section {section.get('section')!r}) does not "
                             "say so in its desc or its section note — the menu must state what "
                             "a swap takes the place of (ADR 0168)")


def check_pick_counts(rid, g, where, options, selects):
    """`min`, `included` and `extraPrice` on a pick-many group (ADR 0163).

    All three are optional and leaving them out is every group written before
    they existed. Each is refused where it would do nothing, because a field that
    is silently ignored is a field a transcriber believes is doing something (the
    reasoning of ADR 0156 and 0159, applied again):

    - `min` is how many the reader MUST pick ("choose 2"); exactly N is
      `min == max`. It is a pick-many field - a pick-one group says `required`.
      `min: 0` is a second spelling of absent, so it is refused; `min` above `max`
      or above the options is a rule nobody can meet; and `mustSee` beside it is
      redundant, because Add already waits (as for `required`).
    - `included` + `extraPrice` go together: the first N picks are covered and each
      pick beyond costs `extraPrice`. One without the other says nothing. An
      allowance that `max` (or the option count) already caps can never charge, and
      an allowance over options that carry their own prices would not say WHICH
      picks are the included ones, so the options must be free."""
    keys = [k for k in ("min", "included", "extraPrice") if k in g]
    if not keys:
        return
    if selects:
        for k in keys:
            err(rid, f"{where}: {k} does not apply to a selects group — exactly one "
                     "variant is always chosen (ADR 0130, ADR 0163)")
        return
    if g.get("select") != "many":
        for k in keys:
            err(rid, f"{where}: {k} only applies to a pick-many group — a pick-one group "
                     "says `required` (ADR 0156, ADR 0163)")
        return
    cap = g.get("max") if isinstance(g.get("max"), int) and not isinstance(g.get("max"), bool) else None
    top = cap if cap is not None else len(options)
    if "min" in g:
        m = g["min"]
        if isinstance(m, bool) or not isinstance(m, int) or m < 1:
            err(rid, f"{where}: min must be an integer >= 1, got {m!r} — absent already "
                     "means no minimum (ADR 0163)")
        elif options and m > top:
            err(rid, f"{where}: min {m} exceeds the {top} pick(s) the group allows "
                     "— a minimum nobody can meet")
        elif g.get("mustSee") is True:
            err(rid, f"{where}: mustSee does not apply to a group with a min — Add "
                     "already waits for it (ADR 0159, ADR 0163)")
    if ("included" in g) != ("extraPrice" in g):
        err(rid, f"{where}: included and extraPrice go together — an allowance with no fee, "
                 "or a fee with no allowance, says nothing (ADR 0163)")
        return
    if "included" in g:
        n, fee = g["included"], g["extraPrice"]
        if isinstance(n, bool) or not isinstance(n, int) or n < 1:
            err(rid, f"{where}: included must be an integer >= 1, got {n!r}")
        elif options and n >= top:
            err(rid, f"{where}: included {n} is not below the {top} pick(s) the group allows "
                     "— no pick could ever be charged")
        if isinstance(fee, bool) or not isinstance(fee, (int, float)) or not math.isfinite(fee) or fee <= 0:
            err(rid, f"{where}: extraPrice must be a finite number > 0, got {fee!r} — an "
                     "extra that is free is no rule at all")
        paid = [o for o in options if isinstance(o, dict)
                and isinstance(o.get("price", g.get("price")), (int, float))
                and o.get("price", g.get("price")) > 0]
        if paid:
            err(rid, f"{where}: included/extraPrice need free options, but "
                     f"{paid[0].get('name')!r} carries a price — the allowance would not say "
                     "WHICH picks are the included ones (ADR 0163)")


def check_selects_group(rid, g, where, options):
    """The group-level rules for `"kind": "selects"` (ADR 0130).

    A selects group chooses WHICH plate, so exactly one option is always chosen.
    That makes three fields of an `adds` group meaningless here, and each is
    refused rather than ignored, because a field that is silently ignored is a
    field a transcriber believes is doing something:

    - `select` — "one" or "many" answers "how many may I add?", and the answer
      for a variant is always exactly one; `kind` already says so.
    - `max` — a cap on a group where exactly one is chosen can never bind.
    - `price` — a group default. On an `adds` group it is the terseness that
      writes twelve free sauces once; on a ladder it would be ONE price for
      every size, which is a price the menu did not state.

    And one the item did not name: a ladder of one option chooses nothing. It
    is a dish with a price, and it already has a place to put that."""
    for k, why in (
        ("select", "a variant group always chooses exactly one — `kind` already says so"),
        ("max", "exactly one is chosen, so a cap can never bind"),
        ("price", "each variant states its own `dishPrice`; one default for every "
                  "size would be a price the menu did not state"),
    ):
        if k in g:
            err(rid, f"{where}: {k} does not apply to a selects group — {why} (ADR 0130)")
    if 0 < len(options) < 2:
        err(rid, f"{where}: a selects group needs at least two options — one variant "
                 "chooses nothing; that is the dish's own price")
    defaults = [o for o in options if isinstance(o, dict) and o.get("default") is True]
    if options and not defaults:
        err(rid, f"{where}: a selects group needs exactly one option marked "
                 '"default": true — the row shows a price before anything is tapped, '
                 "and that price is the default's (ADR 0130)")
    elif len(defaults) > 1:
        labels = ", ".join(repr(o.get("name") or o.get("id")) for o in defaults)
        err(rid, f"{where}: {len(defaults)} options are marked default ({labels}) — "
                 "exactly one is, or the row's price has two answers")


def check_selects_option(rid, o, at):
    """One option of a `selects` group (ADR 0130): `dishPrice`, never `price`.

    `dishPrice` is the WHOLE price of the dish as that variant — Margherita
    Small $14.50 / Large $29.00 — not a surcharge. It is its own word, not
    `price` re-read by kind, because every consumer written before ADR 0130
    (site/js/addons.js `optionPrice`, `selectionPrice`, and cart.js summing it
    onto the dish price) reads an option's `price` as a delta. The same number
    under the same key would be charged twice by every one of them the moment a
    ladder reached the screen: $14.50 + $29.00. A new key is one no old reader
    can misread.

    Never null, for ADR 0048 §2's reason. If the menu does not state what a
    size costs, the ladder stays in the prose (28b's refusal): a structure that
    required a price per size would force inventing one. Two options may share
    a price — Hell's drinks state two volumes at one — and that is not an
    error."""
    if "price" in o:
        err(rid, f"{at}: a variant carries `dishPrice` (the dish's whole price as this "
                 "variant), not `price` (a surcharge added to the dish) — ADR 0130")
    if "dishPrice" not in o:
        err(rid, f"{at}: no dishPrice — a variant states the dish's price as that "
                 "variant. If the menu does not say, the ladder stays in the prose (28b)")
    else:
        p = o["dishPrice"]
        if p is None:
            err(rid, f"{at}: dishPrice must not be null — a variant whose price the menu "
                     "does not state stays in the prose, never structured with a gap (ADR 0130)")
        elif isinstance(p, bool) or not isinstance(p, (int, float)):
            err(rid, f"{at}: dishPrice must be a number, got {p!r}")
        elif not math.isfinite(p) or p < 0:
            err(rid, f"{at}: dishPrice must be a finite, non-negative number, got {p!r}")
    if "default" in o and o["default"] is not True:
        err(rid, f"{at}: default must be true or absent, got {o['default']!r} — "
                 "only the default says so")


def current_price(item):
    """A dish's price as the row shows it today: the plain value, or the LAST
    entry of a dated series (ADR 0023 — series are oldest first). None when
    there is no number to be had."""
    p = item.get("price")
    if isinstance(p, list):
        p = p[-1].get("value") if p and isinstance(p[-1], dict) else None
    return p if isinstance(p, (int, float)) and not isinstance(p, bool) else None


def groups_for(defs, section, item):
    """The add-on groups that apply to `item`, section's first then its own,
    each once — the Python mirror of `groupsFor` in site/js/addons.js. A
    dangling id is dropped here as it is there; the reference check reports it."""
    out, seen = [], set()
    for gid in [*(section.get("addOns") or []), *(item.get("addOns") or [])]:
        if not isinstance(gid, str) or gid in seen:
            continue
        seen.add(gid)
        if isinstance(defs.get(gid), dict):
            out.append(defs[gid])
    return out


def is_selects(group):
    return isinstance(group, dict) and group.get("kind") == "selects"


def check_selects_on_dish(rid, section, item, defs):
    """The rules a `selects` group can only be held to against the DISH it is
    a variant of (ADR 0130). Each is an error.

    1. **One ladder per dish.** Two absolute price ladders cannot price the
       plate they jointly choose: Regular/Large × Chicken/Lamb has four prices
       and two lists of two cannot say them. The corpus has exactly one venue
       shaped like this (Abrakebabra). Refused, not guessed at — an open
       question recorded in ADR 0130.
    2. **The dish's `price` IS its default variant's `dishPrice`.** The row
       prints `item.price` before anything is tapped, so the two are one number
       or the screen shows a price no variant has.
    3. **No per-channel prices beside a ladder.** ADR 0089's `prices.delivery`
       is one number for the dish; with variants it would be the default's
       delivery price and nothing would say what the Large costs on delivery.
       Not expressible yet, so refused rather than half-said.
    4. **A variant restates its dish's dietary claims exactly, and contradicts
       none of them.** ADR 0048 §3 is NOT amended (28i, owner-ruled 2026-09-09):
       composition intersects claims, so a variant that states fewer would
       strip a claim from the dish the moment it is picked — a Large carrying
       no `v` would make a vegetarian pizza unvegetarian — and a variant that
       states MORE claims something intersection can never deliver: `Falafel`
       tagged `v` on a `Kebab` that is not cannot make the kebab vegetarian.
       So the only variant this schema can carry honestly is one whose claims
       agree with its dish's, which is exactly 28i's option 3 — merge the
       groups whose claims already agree, hold the rest as separate dishes.
       Enforced here, not trusted to the migration."""
    name = item.get("name")
    ladders = [g for g in groups_for(defs, section, item) if is_selects(g)]
    if not ladders:
        return
    where = f"item {name!r}"
    if len(ladders) > 1:
        ids = ", ".join(repr(g.get("id")) for g in ladders)
        err(rid, f"{where}: {len(ladders)} selects groups ({ids}) on one dish — two absolute "
                 "price ladders cannot price the plate they choose together; not "
                 "expressible yet (ADR 0130)")
    g = ladders[0]
    gid = g.get("id")
    options = [o for o in (g.get("options") or []) if isinstance(o, dict)]

    defaults = [o for o in options if o.get("default") is True]
    if len(defaults) == 1:
        want = defaults[0].get("dishPrice")
        have = current_price(item)
        if isinstance(want, (int, float)) and not isinstance(want, bool) and (
            have is None or abs(have - want) > 1e-9
        ):
            label = defaults[0].get("name") or defaults[0].get("id")
            err(rid, f"{where}: price {have!r} disagrees with {label!r}, the default of "
                     f"selects group {gid!r} (dishPrice {want!r}) — the row shows the dish's "
                     "price before anything is tapped, so the two are one number")

    if "prices" in item:
        err(rid, f"{where}: per-channel prices beside selects group {gid!r} — a delivery "
                 "price per variant is not expressible yet, so it is refused rather than "
                 "left to mean only the default (ADR 0130)")

    tags = item.get("tags") if isinstance(item.get("tags"), list) else []
    dish_claims = {t for t in tags if t in CLAIM_TAGS}
    for o in options:
        otags = o.get("tags") if isinstance(o.get("tags"), list) else []
        label = o.get("name") or o.get("id")
        at = f"{where}: variant {label!r} of selects group {gid!r}"
        opt_claims = {t for t in otags if t in CLAIM_TAGS}
        missing = sorted(dish_claims - opt_claims)
        extra = sorted(opt_claims - dish_claims)
        if missing:
            err(rid, f"{at} does not restate the dish's {', '.join(missing)} — claims "
                     "intersect (ADR 0048 §3), so picking it would strip them; a variant "
                     "states its dish's claims exactly, and a ladder whose variants "
                     "disagree stays separate dishes (28i, ADR 0130)")
        if extra:
            err(rid, f"{at} claims {', '.join(extra)}, which the dish does not — a variant "
                     "cannot restore a claim (ADR 0048 §3 is not amended; 28i, ADR 0130)")
        for t in sorted(dish_claims):
            for hit in sorted(CONTRADICTS.get(t.replace("-option", ""), set())):
                if hit in otags:
                    err(rid, f"{at} carries {hit}, which contradicts the dish's {t} — a "
                             "variant of a dish making that claim cannot be one (ADR 0130)")


DEFAULT_CUES = ROOT / "data" / "defaults"
DEFAULT_CUE_KINDS = {"wording", "headline"}


def _option_label(o):
    return o.get("name") or o.get("id")


def check_default_cues(rid, defs):
    """Which option of a size ladder is the default, and why (ADR 0157).

    The owner's rule (2026-10-03, roadmap 200/110): the default is the option
    the MENU names — by its wording ("regular") or by a printed headline price
    — and otherwise the CHEAPEST, with the dish priced there. The validator
    cannot read a menu, so it enforces the second half and makes the first half
    admissible only by being written down: a default dearer than the cheapest
    option must have a row in `data/defaults/<venue>.json` saying which cue it
    came from and quoting it.

    That store is repo-only on purpose. A `defaultFrom` field in the venue file
    would ship to every phone and no screen renders it (ADR 0047/0137).

    The check also runs the other way: a row whose default is already the
    cheapest, or that names an option which is no longer the default, is an
    error. A cue nothing needs is a claim a later reader would trust, and a
    stale one is how the exception outlives the menu that earned it."""
    ladders = {gid: g for gid, g in defs.items() if is_selects(g)}
    path = DEFAULT_CUES / f"{rid}.json"
    rows, where = [], f"data/defaults/{rid}.json"
    if path.is_file():
        try:
            doc = json.loads(path.read_text(encoding="utf-8"), parse_constant=_no_constants)
        except (ValueError, OSError) as e:
            err(rid, f"{where}: cannot be read ({e})")
            doc = None
        if doc is not None:
            if not isinstance(doc, dict) or not isinstance(doc.get("rows"), list):
                err(rid, f"{where}: must be an object with a `rows` list")
            else:
                if doc.get("venue") != rid:
                    err(rid, f"{where}: `venue` must be {rid!r}, got {doc.get('venue')!r}")
                rows = doc["rows"]

    cued = {}
    for i, row in enumerate(rows):
        at = f"{where} rows[{i}]"
        if not isinstance(row, dict):
            err(rid, f"{at} must be an object")
            continue
        gid = row.get("group")
        if gid in cued:
            err(rid, f"{at}: a second cue for group {gid!r} — one default, one cue")
            continue
        cued[gid] = row
        if row.get("from") not in DEFAULT_CUE_KINDS:
            err(rid, f"{at}: `from` must be one of {sorted(DEFAULT_CUE_KINDS)}, got "
                     f"{row.get('from')!r}")
        ev = row.get("evidence")
        if not (isinstance(ev, str) and ev.strip()):
            err(rid, f"{at}: `evidence` must quote what the menu printed — converting a "
                     "choice deletes its wording from the dish, so this is the only "
                     "place a later session can check the cue against")
        if gid not in ladders:
            err(rid, f"{at}: no selects group {gid!r} in this venue's addOnGroups")

    for gid, g in ladders.items():
        opts = [o for o in (g.get("options") or []) if isinstance(o, dict)]
        defaults = [o for o in opts if o.get("default") is True]
        prices = [o.get("dishPrice") for o in opts]
        if len(defaults) != 1 or not all(
            isinstance(p, (int, float)) and not isinstance(p, bool) for p in prices
        ):
            continue  # check_selects_group / check_selects_option already said so
        d = defaults[0]
        cheapest = min(prices)
        row = cued.get(gid)
        if d["dishPrice"] > cheapest:
            if row is None:
                cheap = next(o for o in opts if o["dishPrice"] == cheapest)
                err(rid, f"add-on group {gid!r}: the default {_option_label(d)!r} "
                         f"(${d['dishPrice']:.2f}) is not the cheapest option "
                         f"({_option_label(cheap)!r}, ${cheapest:.2f}) and {where} records no "
                         "cue for it — the default is the one the menu names, by wording or "
                         "a headline price, otherwise the cheapest, with the dish priced "
                         "there (ADR 0157). Record the cue, or move the default.")
            elif row.get("option") != d.get("id"):
                err(rid, f"{where}: the cue for group {gid!r} names option "
                         f"{row.get('option')!r}, but the default is {d.get('id')!r}")
        elif row is not None:
            err(rid, f"{where}: a cue for group {gid!r}, whose default "
                     f"{_option_label(d)!r} is already the cheapest — remove the row; a cue "
                     "nothing needs is a claim a later reader would trust (ADR 0157)")


def check_orphan_default_cues(venue_ids):
    """A `data/defaults/` file for a venue that is not in the corpus."""
    if not DEFAULT_CUES.is_dir():
        return
    for f in sorted(DEFAULT_CUES.glob("*.json")):
        if f.stem not in venue_ids:
            err("defaults", f"data/defaults/{f.name}: no venue {f.stem!r} in site/data/restaurants/")


BOOKING_STORE = ROOT / "data" / "bookings"
# The kinds an `ordering[]` entry may declare. Only values with a reader-facing
# branch belong here (ADR 0096's test): Theme 31's "first-party" / "aggregator" /
# "app-store" are proposed, unbuilt, and stay out until a screen reads them.
ORDERING_KINDS = {"booking"}


def _host(url):
    m = re.match(r"https://([^/?#:]+)", url) if isinstance(url, str) else None
    h = m.group(1).lower() if m else None
    return h[4:] if h and h.startswith("www.") else h


def check_bookings(rid, data):
    """A venue's own booking link (roadmap 33a, ADR 0165).

    A booking entry is an `ordering[]` entry with `kind: "booking"`. It sends a
    reader to a third party at the moment they are trying to commit to a table,
    so three things are enforced that an order link never needed:

      * it is https (the OS may upgrade it to the platform's app; a plain
        http link cannot be);
      * the venue PUBLISHED it, on its own website: a row in
        `data/bookings/<venue>.json` names the page it was read from, and that
        page's host must be the venue's `website` host — an aggregator listing
        or a search result is not a source;
      * it answered 200 when fetched, and the row says so. A dead link is worse
        here than a missing one.

    Checked both ways: a row whose link no entry carries is an error too, so a
    removed link cannot leave a stale claim of provenance behind."""
    ordering = data.get("ordering")
    entries = ordering if isinstance(ordering, list) else []
    booking = []
    for o in entries:
        if not isinstance(o, dict):
            continue
        # A typo'd `knd: "booking"` would otherwise ship as an ORDER link and
        # land under "Order online" — no screen would reveal it (ADR 0047).
        stray = sorted(set(o) - {"platform", "url", "kind"})
        if stray:
            err(rid, f"ordering entry carries unknown key(s) {stray}: {o!r}")
        if "kind" not in o:
            continue
        if o["kind"] not in ORDERING_KINDS:
            err(rid, f"ordering entry kind {o['kind']!r} not in {sorted(ORDERING_KINDS)}: {o!r}")
        elif o["kind"] == "booking":
            booking.append(o)
    for o in booking:
        if not (isinstance(o.get("platform"), str) and o["platform"].strip()):
            err(rid, f"booking link needs a platform name: {o!r}")
        if not (isinstance(o.get("url"), str) and o["url"].startswith("https://")):
            err(rid, f"booking link must be an https URL: {o.get('url')!r}")

    path = BOOKING_STORE / f"{rid}.json"
    where = f"data/bookings/{rid}.json"
    rows = {}
    if path.is_file():
        try:
            doc = json.loads(path.read_text(encoding="utf-8"), parse_constant=_no_constants)
        except (ValueError, OSError) as e:
            err(rid, f"{where}: cannot be read ({e})")
            doc = None
        if doc is not None:
            if not isinstance(doc, dict) or not isinstance(doc.get("rows"), list):
                err(rid, f"{where}: must be an object with a `rows` list")
            else:
                if doc.get("venue") != rid:
                    err(rid, f"{where}: `venue` must be {rid!r}, got {doc.get('venue')!r}")
                for i, row in enumerate(doc["rows"]):
                    at = f"{where} rows[{i}]"
                    if not isinstance(row, dict) or not isinstance(row.get("url"), str):
                        err(rid, f"{at} must be an object with a `url`")
                        continue
                    rows[row["url"]] = (row, at)

    site_host = _host(data.get("website"))
    for o in booking:
        hit = rows.get(o.get("url"))
        if hit is None:
            err(rid, f"booking link {o.get('url')!r} has no row in {where} — record the "
                     "venue's own page it was read from, and that it answered 200, or do "
                     "not ship it (roadmap 33a)")
            continue
        row, at = hit
        status = (row.get("http") or {}).get("status") if isinstance(row.get("http"), dict) else None
        if status != 200:
            err(rid, f"{at}: http.status is {status!r}, not 200 — a booking link that does "
                     "not answer is not shipped")
        pub = row.get("publishedOn")
        if not (isinstance(pub, str) and pub.startswith("https://")):
            err(rid, f"{at}: `publishedOn` must be the https page of the venue's own site "
                     "the link was read from")
        elif site_host is None or _host(pub) != site_host:
            err(rid, f"{at}: `publishedOn` host {_host(pub)!r} is not the venue's own "
                     f"website host {site_host!r} — only a link the venue itself publishes "
                     "is a source")
        for k in ("fetched", "sha256", "publisher"):
            if not (isinstance(row.get(k), str) and row[k].strip()):
                err(rid, f"{at}: missing `{k}`")
    carried = {o.get("url") for o in booking}
    for url, (_, at) in rows.items():
        if url not in carried:
            err(rid, f"{at}: no booking link {url!r} in the record — remove the row, or "
                     "the link lost its entry")


def check_orphan_bookings(venue_ids):
    """A `data/bookings/` file for a venue that is not in the corpus."""
    if not BOOKING_STORE.is_dir():
        return
    for f in sorted(BOOKING_STORE.glob("*.json")):
        if f.stem not in venue_ids:
            err("bookings", f"data/bookings/{f.name}: no venue {f.stem!r} in site/data/restaurants/")


def check_add_on_groups(rid, data):
    """`record.addOnGroups`: the venue's priced extras, defined once and named
    by id from a section or a dish (ADR 0048). Returns {id: group} so the caller
    can resolve those references once the whole menu has been read.

    The check that carries the weight is **a price must be resolvable**: absent
    on the option *and* absent on its group is an error, not a zero. The
    roadmap wanted a missing price to mean free so twelve free sauces need not
    say so twelve times; the terseness is worth having and the implication is
    not, because a transcriber who simply forgets a price would then produce a
    silently free add-on and an under-stated total with nothing to catch it.
    The group-level default gets the terseness back — `"price": 0` once for the
    whole sauce board — while leaving every option's cost answerable."""
    groups = data.get("addOnGroups")
    if groups is None:
        return {}
    if not isinstance(groups, list) or not groups:
        err(rid, "addOnGroups must be a non-empty list or absent")
        return {}

    defs = {}
    for i, g in enumerate(groups):
        where = f"addOnGroups[{i}]"
        if not isinstance(g, dict):
            err(rid, f"{where} must be an object")
            continue
        gid = g.get("id")
        if not (isinstance(gid, str) and ID_RE.match(gid)):
            err(rid, f"{where}: id must be a non-empty kebab-case string, got {gid!r}")
        else:
            where = f"add-on group {gid!r}"
            if gid in defs:
                err(rid, f"{where}: duplicate add-on group id — a reference to it is ambiguous")
            else:
                defs[gid] = g

        if not (isinstance(g.get("name"), str) and g["name"].strip()):
            err(rid, f"{where}: name must be a non-empty string (what the venue calls the group)")

        # `kind` (ADR 0130). Absent means `adds`, so every group written before
        # the field existed validates unchanged — and is checked by exactly the
        # code below that always checked it.
        kind = g.get("kind", "adds")
        if kind not in ADD_ON_KINDS:
            err(rid, f"{where}: kind must be one of {sorted(ADD_ON_KINDS)} or absent, got {kind!r}")
            kind = "adds"
        selects = kind == "selects"

        options = g.get("options")
        if not isinstance(options, list) or not options:
            err(rid, f"{where}: options must be a non-empty list")
            options = []

        if selects:
            check_selects_group(rid, g, where, options)
        else:
            if g.get("select") not in ADD_ON_SELECT:
                err(rid, f"{where}: select must be one of {sorted(ADD_ON_SELECT)}, got {g.get('select')!r}")
            check_add_on_price(rid, g, where)

        # `required` (ADR 0156): the venue's menu makes this choice compulsory
        # ("choice of…", "choose…"), so the picker offers no None and Add waits.
        # Only `true` is meaningful, and only on a pick-one `adds` group:
        #  - `false` is refused, not tolerated: absence already means optional,
        #    and a second spelling of it is a field a transcriber believes is
        #    doing something.
        #  - a `selects` group is always chosen already (ADR 0130).
        #  - a pick-many group states its obligation as `min` (ADR 0163, owner-ruled
        #    2026-10-03), not as `required` meaning "at least one"; refusing
        #    `required` there is what left that field free to be designed.
        if "required" in g:
            if g["required"] is not True:
                err(rid, f"{where}: required must be true or absent, got {g['required']!r} "
                         "— absent already means optional (ADR 0156)")
            elif selects:
                err(rid, f"{where}: required does not apply to a selects group — a "
                         "variant is always chosen (ADR 0130, ADR 0156)")
            elif g.get("select") != "one":
                err(rid, f"{where}: required only applies to a pick-one group — a pick-many "
                         "group has no minimum to state (ADR 0156)")

        # `mustSee` (ADR 0159): pressing Add on the dish opens the picker so the
        # reader is SHOWN this group. Only `true` is meaningful, and it is a
        # per-group opt-in for a group that is neither of the two cases the
        # picker already covers, so it is refused where it would be redundant —
        # a flag that does nothing is a flag a transcriber believes is doing
        # something, and "required does not apply to a selects group" (above)
        # is the same refusal for the same reason:
        #  - `false` is a second spelling of absent;
        #  - a `selects` group is must-see BY RULE (owner-ruled 2026-10-03);
        #  - a `required` group already blocks Add until it is answered (0156).
        if "mustSee" in g:
            if g["mustSee"] is not True:
                err(rid, f"{where}: mustSee must be true or absent, got {g['mustSee']!r} "
                         "— absent already means not must-see (ADR 0159)")
            elif selects:
                err(rid, f"{where}: mustSee does not apply to a selects group — every "
                         "variant group is must-see by rule (ADR 0159)")
            elif g.get("required") is True:
                err(rid, f"{where}: mustSee does not apply to a required group — Add already "
                         "waits for it (ADR 0156, ADR 0159)")

        check_replaces_shape(rid, g, where, selects)

        # "Choose up to 3" is a rule the venue set, so it lives in the data — but
        # only a pick-many group can have one, and a cap above the options is a
        # cap that can never bind, i.e. a rule nobody wrote.
        if g.get("max") is not None and not selects:
            m = g["max"]
            if isinstance(m, bool) or not isinstance(m, int) or m < 1:
                err(rid, f"{where}: max must be an integer >= 1, got {m!r}")
            elif g.get("select") != "many":
                err(rid, f"{where}: max only means anything when select is 'many' — a pick-one group already caps at 1")
            elif options and m > len(options):
                err(rid, f"{where}: max {m} exceeds the {len(options)} option(s) in the group")

        check_pick_counts(rid, g, where, options, selects)

        seen_names = set()
        seen_ids = {}
        for j, o in enumerate(options):
            at = f"{where}: options[{j}]"
            if not isinstance(o, dict):
                err(rid, f"{at} must be an object")
                continue
            oname = o.get("name")
            # A `selects` option may be UNLABELLED (ADR 0130): 26 rows in the
            # corpus record that the venue prints two prices and never names the
            # larger size, and inventing "Large" would put a word on the screen
            # the menu never printed. Its id then names it in every message.
            if selects and "name" not in o:
                if isinstance(o.get("id"), str) and o["id"]:
                    at = f"{where}: option id {o['id']!r}"
            elif not (isinstance(oname, str) and oname.strip()):
                err(rid, f"{at}: name must be a non-empty string")
            else:
                at = f"{where}: option {oname!r}"
                if oname in seen_names:
                    err(rid, f"{at}: duplicate option name in this group")
                seen_names.add(oname)
            # `id`: the option's identity, REQUIRED (ADR 0126) for the reason
            # `dishId` is (ADR 0051): the order line keys on it, so a key derived
            # from the display name moves when the venue renames the option and
            # every stored line, backup and share link that chose it stops
            # merging. Seeded once from `slug(name)` — what a line stored before
            # ids existed still resolves to — and never rewritten. It must BE a
            # slug: it sits between the order key's control-character delimiters,
            # and a slug cannot contain one. Unique within its GROUP, the scope
            # the key uses; two groups may each have a "large".
            oid = o.get("id")
            if oid is None:
                if not isinstance(oname, str):
                    err(rid, f'{at}: no "id", and no name to seed one from — an unlabelled '
                             'variant needs its "id" written by hand (ADR 0130)')
                else:
                    want = slug(oname)
                    err(rid, f'{at}: no "id" — add "id": "{want}" (run tools/seed_option_ids.py)')
            elif not (isinstance(oid, str) and ID_RE.match(oid)):
                suggestion = (slug(oid) if isinstance(oid, str) else "") or (
                    slug(oname) if isinstance(oname, str) else "")
                err(rid, f"{at}: id {oid!r} is not in slug form (lower-case, digits, "
                         f"single hyphens) — write {suggestion!r}")
            elif oid in seen_ids:
                err(rid, f"{at}: id {oid!r} is already used by option {seen_ids[oid]!r} in this group "
                         "— two options sharing an id are one order line")
            else:
                seen_ids[oid] = oname
            if selects:
                check_selects_option(rid, o, at)
            else:
                for k in ("dishPrice", "default"):
                    if k in o:
                        err(rid, f"{at}: {k} belongs to a variant — only an option in a "
                                 'group with "kind": "selects" carries one (ADR 0130); '
                                 "an add-on's cost is its `price`, added to the dish")
            if not selects:
                check_add_on_price(rid, o, at)
            if not selects and "price" not in o and "price" not in g:
                err(
                    rid,
                    f"{at}: no price, and its group sets no default — an add-on "
                    "price must be resolvable from the data. Free is written as 0 "
                    "(ADR 0048), never left out",
                )
            # tags is REQUIRED and may be empty: an option that states nothing is
            # a real state the composer must be able to see (it degrades the
            # dish's dietary claim as "not-stated"), and it must not be
            # indistinguishable from a transcriber who never got to the field.
            tags = o.get("tags")
            if not isinstance(tags, list):
                err(rid, f"{at}: tags is required and must be a list (empty is allowed — it means 'not stated')")
            else:
                for t in tags:
                    if t not in TAGS:
                        err(rid, f"{at}: unknown tag {t!r}")
            # A mistyped key here is not a harmless no-op: `"prive": 2.5` inside
            # a group defaulting to `price: 0` validates clean and sells the
            # extra free, which is the exact under-stated total the resolvable-
            # price rule above exists to prevent. Every other nested object in
            # this file rejects unknown keys; so does this one.
            for k in o:
                if k not in ADD_ON_OPTION_KEYS:
                    err(rid, f"{at}: unknown key {k!r}")

        for k in g:
            if k not in ADD_ON_GROUP_KEYS:
                err(rid, f"{where}: unknown key {k!r}")
    return defs


def check_add_ons_only(rid, section, defs):
    """`section.addOnsOnly`: this section's rows are offered as add-ons, so the
    menu screen doesn't print them twice (owner ruling, 2026-08-16).

    The rows deliberately STAY in the data — a stored heart, a personal rating
    or a shared order link naming "Extra halloumi" all still resolve, and
    deleting them would break every one of those silently.

    The gate that earns the flag: **every dish in the section must be reachable
    as an option somewhere in this record.** Hiding a section whose rows are not
    all offered elsewhere would take real, orderable food off the menu and leave
    nothing pointing at it — the flag would be a delete wearing a nicer name.
    """
    if "addOnsOnly" not in section:
        return
    where = f"section {section.get('section')!r}"
    if section["addOnsOnly"] is not True:
        err(rid, f"{where}: addOnsOnly must be true or absent, got {section['addOnsOnly']!r}")
        return
    offered = {o.get("name") for g in defs.values() for o in (g.get("options") or []) if isinstance(o, dict)}
    missing = sorted(
        i["name"] for i in section.get("items", []) if isinstance(i.get("name"), str) and i["name"] not in offered
    )
    if missing:
        err(
            rid,
            f"{where}: addOnsOnly hides {len(missing)} dish(es) that no add-on "
            f"group offers, so nothing on the menu would reach them: "
            f"{', '.join(missing[:5])}",
        )


def collect_add_on_refs(rid, obj, where):
    """The add-on group ids `obj` names (`section.addOns` or `item.addOns`).

    Shape-checked here and returned as (id, where) pairs; resolved against the
    record's own definitions by the caller, once they are all known."""
    ids = obj.get("addOns")
    if ids is None:
        return []
    if not isinstance(ids, list) or not ids:
        err(rid, f"{where}: addOns must be a non-empty list of add-on group ids, or absent")
        return []
    out = []
    for x in ids:
        if not (isinstance(x, str) and x.strip()):
            err(rid, f"{where}: addOns entries must be non-empty group ids, got {x!r}")
        else:
            out.append((x, where))
    return out


def check_lifecycle(rid, data):
    """The venue's dated lifecycle (ADR 0023). `added` is record time and is
    REQUIRED — every venue entered Faves on a knowable day, and git knows it.
    `opened` is world time and is optional: absent means we never established
    it, which is honest, where a guess would not be. States are transitions
    with dates; there is deliberately no `closed: true` flag to go stale.

    Returns the state the events END in ("trading" when there are none, None
    when the block is unreadable) — `check_branch_lifecycles` needs it."""
    lc = data.get("lifecycle")
    if lc is None:
        err(rid, "lifecycle is required — at minimum {\"added\": \"<ISO date>\"} (ADR 0023)")
        return None
    return check_lifecycle_block(rid, lc, "lifecycle", "venue", require_added=True)


def check_lifecycle_block(rid, lc, where, noun, require_added):
    """One lifecycle block — a venue's, or (ADR 0132) one branch's. The same
    shape at both levels on purpose: `temporal.venueState` folds a branch's
    block with the very function that folds a venue's, so a rule enforced on
    one and not the other is a branch the app would fold differently from how
    this gate read it. Only `added` differs: required on a venue, optional on a
    branch (absent = it entered Faves with its venue)."""
    if not isinstance(lc, dict):
        err(rid, f"{where} must be an object")
        return None
    if require_added or "added" in lc:
        if not is_part_date(lc.get("added")):
            err(rid, f"{where}.added must be an ISO date (when it entered Faves), got {lc.get('added')!r}")
    if "opened" in lc and lc["opened"] is not None and not is_part_date(lc["opened"]):
        err(rid, f"{where}.opened must be an ISO date or absent, got {lc['opened']!r}")
    if is_part_date(lc.get("opened")) and is_part_date(lc.get("added")) and start_of(lc["added"]) < start_of(lc["opened"]):
        warn(rid, f"{where}: added {lc['added']} precedes opened {lc['opened']} — one of them is wrong")
    for k in lc:
        if k not in ("opened", "added", "events"):
            err(rid, f"{where} has unknown key {k!r}")

    events = lc.get("events")
    if events is None:
        return "trading"
    if not isinstance(events, list):
        err(rid, f"{where}.events must be a list or absent")
        return None
    prev = None
    state = "trading"
    for i, e in enumerate(events):
        at = f"{where}.events[{i}]"
        if not isinstance(e, dict):
            err(rid, f"{at} must be an object")
            continue
        if e.get("type") not in LIFECYCLE_EVENTS:
            err(rid, f"{at}: type must be one of {sorted(LIFECYCLE_EVENTS)}, got {e.get('type')!r}")
        if not is_part_date(e.get("date")):
            err(rid, f"{at}: date must be an ISO date, got {e.get('date')!r}")
        elif prev is not None and start_of(e["date"]) < start_of(prev):
            err(rid, f"{at}: events must be oldest first ({e['date']} follows {prev})")
        else:
            prev = e.get("date", prev)
        if "until" in e:
            if e["until"] is not None and not is_part_date(e["until"]):
                err(rid, f"{at}: until must be an ISO date or absent, got {e['until']!r}")
            if e.get("type") != "closed-temporarily":
                err(rid, f"{at}: only a closed-temporarily event may carry 'until'")
        if "note" in e and e["note"] is not None and not isinstance(e["note"], str):
            err(rid, f"{at}: note must be a string")
        for k in e:
            if k not in ("type", "date", "until", "note"):
                err(rid, f"{at}: unknown key {k!r}")
        # Transitions must make sense in sequence, or the fold that resolves
        # them silently reports the wrong state.
        t = e.get("type")
        if t == "reopened" and state == "trading":
            err(rid, f"{at}: 'reopened' but the {noun} was not closed")
        if t == "closed-temporarily" and state != "trading":
            err(rid, f"{at}: 'closed-temporarily' but the {noun} was already {state}")
        if state == "closed-permanently":
            err(rid, f"{at}: nothing can follow 'closed-permanently'")
        state = "trading" if t == "reopened" else (t if t in LIFECYCLE_EVENTS else state)
    return state


def check_branch_lifecycles(rid, data, venue_state):
    """Per-branch closure (ADR 0132, owner-ruled 2026-08-22). One branch of a
    chain can shut while the others trade, and until this landed the only way
    to record that was to DELETE the branch — destroying the record that it
    ever traded, the exact loss ADR 0023 exists to prevent.

    The venue's closure stays the floor (`temporal.branchClosure`): a branch's
    own lifecycle can only say MORE than its venue's, never less. So three
    things are refused here rather than resolved quietly in the browser:

    * a lifecycle on the SOLE branch of a one-branch `locations` — that
      branch's life is the venue's, and two places to say one thing is two
      answers waiting to drift;
    * a branch `added` before its venue's — a branch cannot enter Faves before
      the venue it belongs to did;
    * EVERY branch ending permanently closed while the venue does not. The app
      reads the venue's closure for ranking, "Open now", search and the home
      card; a chain whose every branch is gone but whose venue still trades
      would be offered as open forever. The closure belongs on the venue.
      (Every branch shut only TEMPORARILY is a warning: they may reopen on
      different days, and a warning is the honest strength for "probably".)
    """
    locations = data.get("locations")
    if not isinstance(locations, list):
        return
    venue_added = (data.get("lifecycle") or {}).get("added") if isinstance(data.get("lifecycle"), dict) else None
    finals = []
    for i, b in enumerate(locations):
        if not isinstance(b, dict):
            continue
        lc = b.get("lifecycle")
        where = f"locations[{i}].lifecycle"
        if lc is None:
            finals.append("trading")
            continue
        if len(locations) == 1:
            err(rid, f"{where}: a venue's only branch has no life of its own — "
                     "record its closure on the venue's lifecycle")
        state = check_lifecycle_block(rid, lc, where, "branch", require_added=False)
        finals.append(state)
        if (isinstance(lc, dict) and is_part_date(lc.get("added")) and is_part_date(venue_added)
                and start_of(lc["added"]) < start_of(venue_added)):
            err(rid, f"{where}.added {lc['added']} precedes the venue's added {venue_added} — "
                     "a branch cannot enter Faves before its venue did")
    if len(finals) < 2 or venue_state is None or None in finals:
        return
    if venue_state != "closed-permanently" and all(f == "closed-permanently" for f in finals):
        err(rid, "every branch is permanently closed but the venue's lifecycle is not — "
                 "record the closure on the venue, or it is offered as open forever (ADR 0132)")
    elif venue_state == "trading" and all(f != "trading" for f in finals):
        warn(rid, "every branch is closed but the venue's lifecycle says trading — "
                  "if the whole chain is shut, record it on the venue (ADR 0132)")


def check_verification(rid, data, status):
    """The record's derivation: WHEN this menu was last read and BY WHAT METHOD
    (ADR 0031; PRINCIPLES §9 — "a stored result carries how it came to be true,
    not only when"). Three states are kept distinguishable on purpose, because
    §9's "unknown is not none" says a single null that means both "never read"
    and "read, method never recorded" is a lie the next reader cannot detect.

    `verified` stays FULL date precision, unlike the partial dates allowed
    elsewhere: a reading happens on a day we know we did it. It is the menu
    *document* that may be dated loosely ("the 2019 scan"), and that date
    belongs on the price-series entry, not here."""
    verified = data.get("verified")
    by = data.get("verifiedBy")
    has_date = isinstance(verified, str) and bool(DATE_RE.match(verified))

    if verified is not None and not has_date:
        err(rid, f"verified must be null or an ISO date (YYYY-MM-DD), got {verified!r}")
    if by is not None and by not in MENU_METHODS:
        err(rid, f"verifiedBy {by!r} not in {sorted(MENU_METHODS)} — "
                 "a Google Maps listing is a source for opening hours only (ADR 0161)")
    # A method with no date establishes nothing — §9 wants both halves or neither.
    if by is not None and verified is None:
        err(rid, "verifiedBy is set but verified is null — a method with no date is not a derivation")
    # No backfill (ADR 0031): a reading whose method we never recorded stays
    # honestly method-less. Warned, never errored — inventing the method would
    # be worse than the gap, and a warning keeps the gap loud for new records.
    if has_date and by is None:
        warn(rid, f"verified {verified} carries no verifiedBy — state how the menu was read ({sorted(VERIFY_METHODS)})")
    # `status: "verified"` is a claim that this menu is current. A claim with no
    # derivation is exactly what §9 forbids: unfalsifiable and un-ageable.
    if status == "verified" and not (has_date and by is not None):
        err(rid, "status is 'verified' but there is no dated derivation — set verified AND verifiedBy")

    # The venue's DETAILS — phone, address, opening hours — carry their own
    # reading (ADR 0037), checked here for the venue and again for each branch.
    check_details_verification(rid, data, "card")


def check_details_verification(rid, obj, where, branch=False):
    """`detailsVerified` + `detailsVerifiedBy` on one object — the venue record
    or one branch of it.

    Because `verified` dates the menu and nothing else (ADR 0037). Same shape,
    same closed method set, and equally optional: absent means those were never
    checked as a distinct act, and the menu screen then declines to claim they
    were.

    Valid at BOTH levels, branch winning, exactly as `timezone` is — details
    belong to a place, not to a chain, and a venue whose branches were checked
    from different sources cannot state one honest derivation for all of them.
    A branch that omits the pair inherits the venue's. Unlike address / phone /
    hours, the top level is NOT forbidden when `locations` is set: there it is
    the default, not an ambiguity."""
    d_verified = obj.get("detailsVerified")
    d_by = obj.get("detailsVerifiedBy")
    d_has_date = isinstance(d_verified, str) and bool(DATE_RE.match(d_verified))

    if d_verified is not None and not d_has_date:
        err(rid, f"{where}: detailsVerified must be null or an ISO date (YYYY-MM-DD), got {d_verified!r}")
    if d_by is not None and d_by not in VERIFY_METHODS:
        err(rid, f"{where}: detailsVerifiedBy {d_by!r} not in {sorted(VERIFY_METHODS)}")
    # ADR 0161's bounds. The exception is for the hours of a BRANCH of one of two
    # chains: a listing is read per place, so a venue-level value (which every
    # branch without its own would inherit) would vouch for places nobody read.
    if d_by in HOURS_ONLY_METHODS:
        if not branch:
            err(rid, f"{where}: detailsVerifiedBy {d_by!r} is for a branch's opening hours, "
                     "not the venue's — a listing is read per place (ADR 0161)")
        elif rid not in HOURS_ONLY_VENUES:
            err(rid, f"{where}: detailsVerifiedBy {d_by!r} is ruled for {sorted(HOURS_ONLY_VENUES)} only (ADR 0161)")
        elif not obj.get("hours"):
            err(rid, f"{where}: detailsVerifiedBy {d_by!r} speaks for opening hours, and this branch has none")
    if d_by is not None and d_verified is None:
        err(rid, f"{where}: detailsVerifiedBy is set but detailsVerified is null — a method with no date is not a derivation")
    # Unlike `verified`, this one is an ERROR without its method. There is no
    # pre-ADR-0037 corpus to be gentle about: every use of the field is new,
    # so a method-less one is a gap being created now, not inherited.
    if d_has_date and d_by is None:
        err(rid, f"{where}: detailsVerified {d_verified} carries no detailsVerifiedBy — state how the details were checked ({sorted(VERIFY_METHODS)})")


def check_hours(rid, hours, where):
    """hours on `obj`: null, or a full week keyed mon..sun. Each day is a list of
    [open, close] intervals ([] = closed); multiple intervals express a
    lunch/dinner split. Times are "HH:MM" 24h; close may be null ("late"/
    open-ended).

    A DAY MAY ALSO BE `null`, AND THAT IS NOT `[]` (ADR 0105). `[]` is the venue
    saying it is closed that day; `null` is the venue not saying. Abrakebabra
    publishes Sun-Tue, Thu, Fri and Sat and no Wednesday line at all, so before
    this the record had to claim a Wednesday it did not know or throw away the
    six days it did. The seven keys are STILL all required: an explicit `null`
    records that we asked and were not told, where a missing key is
    indistinguishable from a typo. (site/js/hours.js reads a missing key the same
    safe way anyway — strict validator, tolerant engine.)

    A close BEFORE its open means THE NEXT DAY (ADR 0094, owner-ruled
    2026-09-07): `["16:30", "03:00"]` is a Friday night ending Saturday morning.
    This reverses ADR 0006's third rejected alternative, which forbade the wrap
    here on the premise that "the dataset's only late-night venues use null
    anyway" — Dragonfly falsified that premise on 2026-09-07. A close EQUAL to
    its open is still refused as ambiguous. Used for both the top-level venue
    and each branch of a multi-location venue."""
    if hours is None:
        return
    if not isinstance(hours, dict):
        err(rid, f"{where}: hours must be null or an object keyed mon..sun")
        return
    if set(hours) != set(DAYS):
        err(rid, f"{where}: hours must have exactly the 7 day keys {DAYS}, got {sorted(hours)}")
        return
    if all(hours[day] is None for day in DAYS):
        err(rid, f"{where}: hours says nothing about any of the seven days — "
                 f"write hours: null instead")
        return
    for day, intervals in hours.items():
        # `null` = the venue never published this day (ADR 0105). Nothing more to
        # check: there are no times to parse and no windows to clash.
        if intervals is None:
            continue
        if not isinstance(intervals, list):
            err(rid, f"{where}: hours[{day}] must be a list of intervals, or null "
                     f"(null = the venue publishes nothing for that day; [] = closed)")
            continue
        for iv in intervals:
            if not (isinstance(iv, list) and len(iv) == 2):
                err(rid, f"{where}: hours[{day}] interval must be [open, close], got {iv!r}")
                continue
            o, c = iv
            if not (isinstance(o, str) and TIME_RE.match(o)):
                err(rid, f"{where}: hours[{day}] open {o!r} must be 'HH:MM'")
            if c is not None and not (isinstance(c, str) and TIME_RE.match(c)):
                err(rid, f"{where}: hours[{day}] close {c!r} must be 'HH:MM' or null")
            check_close_against_open(rid, o, c, where, "hours", day)
        # Two windows that overlap are two readings of the same day that
        # disagree, and hours.js resolves "open now" by taking the FIRST match —
        # so the second window silently decides nothing while looking like data.
        clash = overlapping(intervals)
        if clash:
            err(rid, f"{where}: hours[{day}] {clash[0]!r} and {clash[1]!r} "
                     f"overlap — one day, one set of windows")


def slug(s):
    """The dish/section slug — a Python mirror of `slug` in site/js/slug.js.

    Written twice on purpose and kept identical by hand: the browser's copy is
    an ES module and this tooling is stdlib-only Python (ADR 0001). If the two
    ever disagree the validator blesses an id the app cannot resolve, which is
    the silent failure the dish-id work exists to end."""
    return re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", s.lower()))


def dish_id(item):
    """A dish's resolved id: `dishId` where the data gives one, `slug(name)`
    otherwise — the mirror of `dishId()` in site/js/dish-id.js (ADR 0051).

    The fallback stays even though the field is now REQUIRED in the data (see
    the gate in check_restaurant), because this resolver runs on a record that
    has already failed that gate: a dish missing its id must still be findable,
    or one missing field would suppress every other complaint about the row."""
    v = item.get("dishId")
    if isinstance(v, str) and v:
        return v
    n = item.get("name")
    return slug(n) if isinstance(n, str) else ""


def _former_ids(item):
    """A dish's `formerIds` as a list, tolerating the malformed shapes the
    caller has already errored on — so one bad field can't crash the resolver
    and hide every other complaint in the record."""
    v = item.get("formerIds")
    return [x for x in v if isinstance(x, str)] if isinstance(v, list) else []


def find_dish(dishes, ref):
    """Resolve `ref` against `[(section_name, item)]`, mirroring `findDish()` in
    site/js/dish-id.js: id, then slug(ref) as an id, then exact name, then a
    former id. Returns `(tier, matches)` for the FIRST tier that matched.

    ⚠️ `findDish` grew a FIFTH tier on 2026-09-08 — the dish's own name slugged
    — and this function deliberately does NOT mirror it (roadmap `490/100`,
    defect 5). That tier is off by default there and switched on by exactly one
    caller, the one resolving a `#dish-…` LINK. This file asks the other
    question: does this pick, this pairing, this reference name a dish the
    record actually declares? Mirroring the link tier here would let a pick
    written as a stale slug validate against a dish whose id has since moved,
    which is the ADR 0051 collision the gate exists to catch.

    The browser takes the first match and moves on, as it always did. Here the
    whole tier comes back, because ambiguity is exactly what this file is for:
    a pick that matches two dishes must be refused at the gate rather than
    silently resolving to whichever row happens to come first."""
    as_slug = slug(ref)
    tiers = (
        ("dishId", lambda i: dish_id(i) == ref),
        ("slug", lambda i: dish_id(i) == as_slug),
        ("name", lambda i: i.get("name") == ref),
        ("formerId", lambda i: ref in _former_ids(i) or as_slug in _former_ids(i)),
    )
    for tier, match in tiers:
        hits = [(s, i) for s, i in dishes if match(i)]
        if hits:
            return tier, hits
    return None, []


def stale_reference(ref, tier, item):
    """Why `ref` RESOLVED to `item` without naming it — or None when it names it.

    `find_dish` answers "does this reference reach a dish?", and two of its
    tiers can answer yes about a dish the reference was never written for
    (roadmap 28s): the `slug` tier, where "Chicken kebab" slugs to a
    `chicken-kebab` id that a merge has kept on a base dish now DISPLAYED as
    "Kebab"; and the `formerId` tier, where the reference names an id that has
    been retired onto another dish. Both resolve silently to a dish nobody
    curated, so the gate reads a merge as a clean pass. A warning, not an
    error: resolving IS what those tiers are for, and the answer may well be
    right — it is the silence that is wrong. Written as the dish id, a
    reference is deliberate and says nothing here."""
    name = item.get("name")
    if tier == "slug" and isinstance(name, str) and slug(name) != slug(ref):
        return (f"{ref!r} reaches {name!r} only through its dish id — the name it was "
                f"written against is gone; confirm it still means this dish, or write it "
                f"as {dish_id(item)!r}")
    if tier == "formerId":
        return (f"{ref!r} reaches {name!r} only through a RETIRED id in its formerIds — "
                f"write it as {dish_id(item)!r}")
    return None


def _no_constants(token):
    """Refuse JSON's three non-standard number tokens.

    Python's `json` accepts `NaN`, `Infinity` and `-Infinity` by default; the
    JSON spec does not have them and **`JSON.parse` in the browser throws on
    sight**. So a venue file carrying one validates clean here and then fails to
    load in the app entirely — not a wrong price, a missing restaurant. That is
    the opposite of what a data gate is for, and it is why this is a parse-time
    refusal rather than a value check: by the time a value check sees `nan` the
    file has already been declared parseable."""
    raise ValueError(f"{token} is not valid JSON — JSON.parse() in the browser "
                     f"refuses it and the whole record would fail to load")


def finite(v):
    """True when `v` is a real number the app can render. Bools are numbers to
    Python and are never a value here, so they are excluded at the same gate."""
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


_unreadable = set()


def load_record(path):
    """Parse one venue file, or return None having already errored.

    Every sweep below goes through this rather than a bare `json.loads`. A file
    the parser refuses used to reach the later sweeps anyway and raise there,
    and a validator that raises prints NOTHING — not the fault it found, and not
    the seventy findings it had already gathered about the other 54 files. The
    exit code still says 1, so it looks like the gate worked.

    Reported ONCE per file however many sweeps ask for it: five identical lines
    saying the same file will not parse reads as five faults."""
    try:
        return json.loads(path.read_text(encoding="utf-8"),
                          parse_constant=_no_constants)
    except json.JSONDecodeError as e:
        problem = f"invalid JSON: {e}"
    except ValueError as e:  # _no_constants; JSONDecodeError is caught above
        problem = f"invalid JSON: {e}"
    except OSError as e:
        problem = f"cannot be read: {e}"
    if path not in _unreadable:
        _unreadable.add(path)
        err(path.stem, problem)
    return None


def check_restaurant(path):
    rid = path.stem
    data = load_record(path)
    if data is None:
        return None
    if not isinstance(data, dict):
        err(rid, f"the record must be a JSON object, got {type(data).__name__}")
        return None

    # id matches filename
    if data.get("id") != rid:
        err(rid, f"id {data.get('id')!r} does not match filename")
    if not ID_RE.match(rid):
        err(rid, "filename is not kebab-case")

    # kind: "venue" (default) or "recipes" (the cook-at-home collection).
    # Recipes have no address/phone/service, so their contact fields relax.
    kind = data.get("kind", "venue")
    if kind not in KINDS:
        err(rid, f"kind {kind!r} not in {sorted(KINDS)}")
    is_recipes = kind == "recipes"

    check_keys(rid, data, VENUE_KEYS, "card")

    # A venue may carry a `locations` array (multiple branches sharing one
    # name/menu/cuisine — see ADR 0011). When present, per-branch fields
    # (address/lat/lng/phone/hours) live on each branch, so the top-level
    # `address` is no longer required.
    locations = data.get("locations")
    is_multi = locations is not None

    # required string fields. name always; the location fields only make
    # sense for a real venue; a multi-location venue keeps its address per branch.
    if is_recipes:
        required_strings = ("name",)
    elif is_multi:
        required_strings = ("name", "area", "city")
    else:
        required_strings = ("name", "area", "city", "address")
    for field in required_strings:
        if not isinstance(data.get(field), str) or not data.get(field).strip():
            err(rid, f"{field} must be a non-empty string")
    # when present on a recipe collection, location fields may be null but
    # must still be strings if given.
    if is_recipes:
        for field in ("area", "city", "address"):
            v = data.get(field)
            if v is not None and not isinstance(v, str):
                err(rid, f"{field} must be a string or null")

    # cuisine — 1..n strings (ARCHITECTURE's "Data model"). An empty list is not
    # "no cuisine recorded", it is a venue that vanishes from the cuisine facet
    # and from every cuisine filter while still looking complete: the record has
    # the field, so nothing reads as missing. If a cuisine genuinely is not
    # known, that is a `needs`-shaped gap, not an empty array.
    cuisine = data.get("cuisine")
    if not isinstance(cuisine, list) or not all(isinstance(c, str) for c in cuisine):
        err(rid, "cuisine must be a list of strings")
    elif not cuisine:
        err(rid, "cuisine must name at least one cuisine — an empty list drops "
                 "the venue out of the cuisine facet and says nothing")
    elif any(not c.strip() for c in cuisine):
        err(rid, "cuisine entries must be non-empty strings")

    # orderMode — a non-empty subset of ORDER_MODES for venues; recipes carry
    # none (they're neither dine-in nor takeaway), so an empty list is fine.
    # Called `services` until 2026-10-02 (roadmap 010); a venue file still
    # spelling it that way fails here (no orderMode) and as an unknown key.
    order_mode = data.get("orderMode")
    if not isinstance(order_mode, list):
        err(rid, "orderMode must be a list")
    elif not order_mode and not is_recipes:
        err(rid, "orderMode must be a non-empty list")
    else:
        for s in order_mode:
            if s not in ORDER_MODES:
                err(rid, f"unknown order mode {s!r} (allowed: {sorted(ORDER_MODES)})")

    # phone / website: string or null
    for field in ("phone", "website"):
        v = data.get(field)
        if v is not None and not isinstance(v, str):
            err(rid, f"{field} must be a string or null")

    # locations / lat / lng / hours: either a single top-level location, or a
    # `locations` array of branches (ADR 0011). Coordinates are optional
    # (a new stub may land before it's geocoded) — that's only a warning — but
    # when given must be real numbers in range, both-or-neither. Hours likewise
    # validate per branch. When `locations` is set, the per-branch fields must
    # NOT also sit at the top level (they'd be ambiguous).
    if is_multi:
        if not isinstance(locations, list) or not locations:
            err(rid, "locations must be a non-empty list when present")
            locations = []
        for field in ("address", "lat", "lng", "phone", "hours"):
            if data.get(field) is not None:
                err(rid, f"{field} must live on each branch, not top-level, when 'locations' is set")
        seen_labels = set()
        seen_branch_ids = {}
        for i, b in enumerate(locations):
            where = f"locations[{i}]"
            if not isinstance(b, dict):
                err(rid, f"{where} must be an object")
                continue
            check_keys(rid, b, BRANCH_KEYS, where)
            check_branch_id(rid, b, where, seen_branch_ids)
            addr = b.get("address")
            anywhere = is_anywhere(addr)
            if anywhere:
                # Only Cook at Home is everywhere (ADR 0155). A place you can
                # travel to always has a where, and "anywhere" on a restaurant
                # would read as "we have no address" in a voice that hides it.
                if not is_recipes:
                    err(rid, f"{where}: address {{\"anywhere\": true}} is only for a recipe "
                             "collection's public branch — a venue you travel to has an address")
                # A coordinate puts the branch at ONE point, and a distance
                # measured from that point would be a number about nowhere. A
                # phone at "anywhere" rings nobody — and a home number is
                # personal data, which the public payload never carries.
                for field in ("lat", "lng", "phone"):
                    if b.get(field) is not None:
                        err(rid, f"{where}: a branch that is anywhere cannot also have {field} "
                                 "— it matches every place, so it has no point of its own (ADR 0155)")
            elif isinstance(addr, dict):
                err(rid, f"{where}: address {addr!r} is not the wildcard — the one address that "
                         'is not a string is exactly {"anywhere": true} (ADR 0155)')
            elif looks_like_anywhere(addr):
                err(rid, f"{where}: address {addr!r} reads as \"anywhere\" but is a string, so it "
                         'would render as a street and become a maps search — spell the wildcard '
                         '{"anywhere": true} (ADR 0155)')
            elif not (isinstance(addr, str) and addr.strip()):
                err(rid, f"{where}: address must be a non-empty string")
            elif is_recipes:
                # The hard rule (CLAUDE.md): no home address of a person,
                # anywhere. A recipe collection's branches are houses, and a
                # shipped one is precached onto every phone. The owner's ruling
                # puts a house's real address on the reader's own device
                # (470/050, the private branches), never in this payload.
                err(rid, f"{where}: a recipe collection's shipped branch must be "
                         '{"anywhere": true} — a house\'s address lives on the reader\'s '
                         "device, never in the public data (ADR 0155)")
            label = b.get("label")
            if label is not None and not (isinstance(label, str) and label.strip()):
                err(rid, f"{where}: label must be a non-empty string or null")
            elif isinstance(label, str):
                if label in seen_labels:
                    err(rid, f"{where}: duplicate branch label {label!r}")
                seen_labels.add(label)
            phone = b.get("phone")
            if phone is not None and not isinstance(phone, str):
                err(rid, f"{where}: phone must be a string or null")
            if not check_coords(rid, b, where) and not anywhere:
                warn(rid, f"{where}: no coordinates (lat/lng) — maps opens by address only")
            check_hours(rid, b.get("hours"), where)
            # Provenance is per-branch (see check_details_verification). Checked
            # inside this loop rather than beside the venue's, because a branch
            # is where the address, phone and hours actually live.
            check_details_verification(rid, b, where, branch=True)
    else:
        if not check_coords(rid, data, "card") and not is_recipes:
            warn(rid, "no coordinates (lat/lng) set — maps opens by address only")
        check_hours(rid, data.get("hours"), "card")

    # timezone / currency: where the venue IS, as the two facts the app cannot
    # guess (ADR 0043). Both optional — absent means the collection's home,
    # New Zealand, which is what every record held when this landed. A venue
    # elsewhere MUST state them, because the failure mode is not a blank but a
    # confident wrong answer: a London venue with no `timezone` renders its
    # open/closed status against Wellington's clock and says nothing about it.
    # Hemisphere is deliberately absent: it is derived from `lat`.
    for field, where in [("timezone", "card")] + [
        ("timezone", f"locations[{i}]") for i in range(len(locations or []))
    ]:
        obj = data if where == "card" else locations[int(where[10:-1])]
        if not isinstance(obj, dict):
            continue
        tz = obj.get(field)
        if tz is None:
            continue
        if not isinstance(tz, str) or not tz.strip():
            err(rid, f"{where}: timezone must be a non-empty string or absent")
        elif not valid_timezone(tz):
            err(rid, f"{where}: timezone {tz!r} is not an IANA zone this machine knows")

    # currency is REQUIRED (ADR 0045). Every stored price must state what
    # currency it is in, or it cannot be converted into the one the reader asked
    # for — and, worse, a price of unknown currency looks exactly like a price
    # of the right one. A recipe collection has no prices, so it is exempt.
    currency = data.get("currency")
    if is_recipes:
        if currency is not None and not (isinstance(currency, str) and CURRENCY_RE.match(currency)):
            err(rid, "currency must be a 3-letter ISO 4217 code or absent on a recipe collection")
    elif not isinstance(currency, str) or not CURRENCY_RE.match(currency):
        err(rid, f"currency is required and must be a 3-letter ISO 4217 code (got {currency!r})")
    elif currency not in FX_RATES:
        # Not an error — the venue and its prices are correct, and they render
        # in its own currency. But nobody can convert them, so a reader who
        # asked for another currency silently gets this one. Say so.
        err(
            rid,
            f"currency {currency!r} has no rate in site/data/fx.json — prices could not be "
            "converted. Add it to WANTED in tools/fetch_fx.py and rerun.",
        )

    # formerIds: ids this record used to have (ADR 0011 branches arriving late,
    # a name corrected). They are not decoration — site/js/renames.js resolves an
    # old link BEFORE any fetch, so the two must agree or a shared link 404s
    # while the record cheerfully claims the id is handled.
    former = data.get("formerIds")
    if former is not None:
        if not isinstance(former, list) or not all(isinstance(x, str) and x.strip() for x in former):
            err(rid, "formerIds must be a list of non-empty strings")
        else:
            for old in former:
                if old == rid:
                    err(rid, f"formerIds lists its own current id {old!r}")
                elif RENAMED.get(old) != rid:
                    err(
                        rid,
                        f"formerIds has {old!r} but site/js/renames.js maps it to "
                        f"{RENAMED.get(old)!r} — an old link would 404",
                    )

    # language: the BCP-47 tag the record's canonical name/desc/section strings
    # are written in (ADR 0044). Absent = the collection's own, en-NZ.
    lang = data.get("language")
    if lang is not None and not (isinstance(lang, str) and BCP47_RE.match(lang)):
        err(rid, f"language must be a BCP-47 tag like 'th' or 'zh-Hant' (got {lang!r})")

    # image / alt: optional self-hosted card photo; alt required when set.
    check_image(rid, data, "card image")

    # ordering: optional list of {platform, url[, kind]}
    ordering = data.get("ordering")
    if ordering is not None:
        if not isinstance(ordering, list):
            err(rid, "ordering must be a list")
        else:
            for o in ordering:
                if (
                    not isinstance(o, dict)
                    or not isinstance(o.get("platform"), str)
                    or not isinstance(o.get("url"), str)
                    or not o["url"].startswith("http")
                ):
                    err(rid, f"ordering entry malformed: {o!r}")
    check_bookings(rid, data)

    # status
    status = data.get("status")
    if status not in STATUSES:
        err(rid, f"status {status!r} not in {sorted(STATUSES)}")

    # verified + verifiedBy: when this menu was read, and how (ADR 0031).
    check_verification(rid, data, status)

    # Curated price override (see site/js/price.js). Both optional; when set
    # they win over the median derived from the menu prices.
    price_band = data.get("priceBand")
    if price_band is not None and price_band not in PRICE_BANDS:
        err(rid, f"priceBand {price_band!r} not in {sorted(PRICE_BANDS)}")
    price_pp = data.get("pricePerPerson")
    if price_pp is not None and not (finite(price_pp) and price_pp > 0):
        err(rid, f"pricePerPerson must be a positive number, got {price_pp!r}")

    # vibe: a closed vocabulary since ROADMAP 37k (owner-ruled 2026-08-16), read
    # from site/js/vibes.js above. It was free text for a year and grew FIVE
    # strings for one idea ("quick", "quick-eats", "quick-lunch", "grab-and-go",
    # "counter-order") — no filter can aggregate those, which is the whole point
    # of closing it.
    vibe = data.get("vibe")
    if vibe is not None:
        if not isinstance(vibe, list):
            err(rid, f"vibe must be a list, got {vibe!r}")
        else:
            seen = set()
            for v in vibe:
                if not isinstance(v, str):
                    err(rid, f"vibe entry must be a string, got {v!r}")
                elif v in VIBES:
                    if v in seen:
                        err(rid, f"vibe {v!r} listed twice")
                    seen.add(v)
                elif v in FORMER_VIBES:
                    became = FORMER_VIBES[v]
                    err(rid, (
                        f"vibe {v!r} was renamed to {became!r} — use that"
                        if became is not None else
                        f"vibe {v!r} was dropped deliberately (it duplicated a cuisine "
                        f"value the venue already carries) — remove it"
                    ) + " (site/js/vibes.js)")
                else:
                    err(rid, f"vibe {v!r} not in the vocabulary in site/js/vibes.js: {sorted(VIBES)}")

    # Optional curated household rating for the venue (see site/js/ratings.js).
    check_rating(rid, data, "card")

    # The venue's dated lifecycle, and the contact fields that change over time.
    venue_state = check_lifecycle(rid, data)
    check_branch_lifecycles(rid, data, venue_state)
    for field in ("address", "phone"):
        for v in check_temporal(rid, data, field, "card"):
            if v is not None and not isinstance(v, str):
                err(rid, f"{field} must be a string or null, got {v!r}")
    for i, branch in enumerate(data.get("locations") or []):
        if not isinstance(branch, dict):
            continue
        for field in ("address", "phone"):
            for v in check_temporal(rid, branch, field, f"locations[{i}]"):
                # The wildcard is the one non-string address, and the branch
                # loop above has already judged it (and any near-miss of it).
                if field == "address" and isinstance(v, dict):
                    continue
                if v is not None and not isinstance(v, str):
                    err(rid, f"locations[{i}]: {field} must be a string or null, got {v!r}")

    # Add-on groups: defined once for the venue, referenced by id from a section
    # or a dish (ADR 0048). The definitions are checked first; the references
    # are collected as the menu is read and resolved once it has been.
    add_on_defs = check_add_on_groups(rid, data)
    check_default_cues(rid, add_on_defs)
    add_on_refs = []

    # The doors this venue sells through, declared once for the whole record.
    declared_channels = check_price_channels(rid, data)

    # menu + collect item names for picks check
    item_names = set()
    pairings = []  # (dish_name, ref) — validated after all names are known
    dishes = []  # (section_name, item) — every dish, in file order, for find_dish
    dish_ids = {}  # resolved id -> (section_name, dish_name); uniqueness is a gate
    former_claims = {}  # former dish id -> [(section_name, dish_name)] claiming it
    menu = data.get("menu")
    if not isinstance(menu, list):
        err(rid, "menu must be a list")
        menu = []
    check_section_ids(rid, menu)
    check_menus(rid, data, menu, is_recipes)
    # The hours a section's serving window is sanity-checked against, and the
    # ones a null `served` open ("from opening") resolves to in the app: the
    # venue's own, or — for a venue that keeps its hours per branch, as
    # sprig-and-fern-tawa does — the primary branch's, which is what
    # `venueHours` in site/js/locations.js falls back to with no viewer origin.
    section_hours = data.get("hours")
    if not isinstance(section_hours, dict):
        for b in data.get("locations") or []:
            if isinstance(b, dict) and isinstance(b.get("hours"), dict):
                section_hours = b["hours"]
                break
    for section in menu:
        if not isinstance(section, dict):
            err(rid, f"menu section malformed: {section!r}")
            continue
        if not isinstance(section.get("section"), str):
            err(rid, "menu section missing 'section' name")
        check_keys(rid, section, SECTION_KEYS, f"section {section.get('section')!r}")
        # A whole section may be seasonal — the winter menu (ADR 0023).
        check_available(rid, section, f"section {section.get('section')!r}")
        check_served(rid, section, section_hours, f"section {section.get('section')!r}")
        check_section_note(rid, section)
        check_translations(rid, section, f"section {section.get('section')!r}", {"section"})
        add_on_refs += collect_add_on_refs(rid, section, f"section {section.get('section')!r}")
        check_add_ons_only(rid, section, add_on_defs)
        sec_name = section.get("section")
        for item in section.get("items", []):
            if not isinstance(item, dict):
                err(rid, f"section {sec_name!r}: menu item malformed: {item!r}")
                continue
            name = item.get("name")
            if not isinstance(name, str) or not name.strip():
                err(rid, "menu item missing a name")
            else:
                item_names.add(name)
            check_keys(rid, item, ITEM_KEYS, f"item {name!r}")
            dishes.append((sec_name, item))
            check_translations(rid, item, f"item {name!r}", {"name", "desc"})
            add_on_refs += collect_add_on_refs(rid, item, f"item {name!r}")
            check_selects_on_dish(rid, section, item, add_on_defs)
            check_item_prices(rid, item, f"item {name!r}", declared_channels)
            # price may be a plain number/null, or a dated series (ADR 0023).
            # Every value in the series is type-checked exactly as a flat price
            # always was: gaining a time dimension must not weaken the schema.
            for price in check_temporal(rid, item, "price", f"item {name!r}"):
                if price is not None and not isinstance(price, (int, float)):
                    err(rid, f"price for {name!r} must be a number or null (not a string)")
                if isinstance(price, bool):
                    err(rid, f"price for {name!r} must not be a boolean")
                # Sign, not just type. `pricePerPerson` above has always been
                # sign-checked and this one never was, so a negative price
                # validated clean and would render as "-$5.00". The bound is
                # >= 0, not > 0: a genuinely free item is a real thing a menu
                # can say, and refusing to express it would push it to null,
                # which already means "no price recorded" — a different fact.
                elif isinstance(price, (int, float)) and price < 0:
                    err(rid, f"price for {name!r} must not be negative, got {price!r}")
                # `1e400` is spec-legal JSON that both Python and JSON.parse
                # widen to infinity, so the NaN/Infinity token gate above never
                # sees it. It would render as "$Infinity" and sort to the end of
                # every price list. The add-on price check has always been
                # finite-checked and this one never was.
                elif isinstance(price, (int, float)) and not math.isfinite(price):
                    err(rid, f"price for {name!r} must be a finite number, got {price!r}")
            check_available(rid, item, f"item {name!r}")
            # `served` is a SECTION field only, for now. No dish in the corpus
            # is served on a different timetable from its section, and this repo
            # distrusts an unexercised field: one added here would ship in every
            # phone's precache (ADR 0047) with no screen reading it and no check
            # proving it works. Lift the restriction when a real menu needs it.
            if "served" in item:
                err(rid, f"item {name!r}: served is a section field, not a dish field — "
                         "no menu in the corpus needs a per-dish window yet")
            check_revisions(rid, item, f"item {name!r}")
            check_needs(rid, item, f"item {name!r}")
            check_dish_rules(rid, item, name, is_recipes)
            check_dish_measure(rid, item, name, is_recipes)
            check_vessels(rid, item, name)
            # code: optional venue order-number (a string, kept out of name).
            code = item.get("code")
            if code is not None and not (isinstance(code, str) and code.strip()):
                err(rid, f"code for {name!r} must be a non-empty string or absent")

            # dishId: the dish's identity, and REQUIRED (owner ruling,
            # 2026-08-16: "we MUST ENSURE things like ratings and favourites are
            # never lost in future thus immutable ID's"). ADR 0051 landed it as
            # optional, defaulting to `slug(name)` — and a default computed from
            # the display name is not an immutable id, it is the rename bug one
            # level up: rename the dish and every heart, rating, shared link and
            # order line pointing at it silently detaches. Storing the id is what
            # makes it immutable, and it is stored so a transcriber SEES it on
            # the line under the name they are about to change. Do not relax this
            # back to optional; seed the field instead (tools/seed_dish_ids.py).
            #
            # It must also BE a slug, not merely resolve to one, because an
            # anchor, a stored heart and an order line all carry it verbatim —
            # `"Gold Card"` in the data would build `#dish-Gold Card`.
            did = item.get("dishId")
            if did is None:
                # The message names the exact id to write, because a validator
                # that only says what is wrong makes the reader re-derive the
                # answer — and re-deriving it by hand is how a wrong one gets in.
                want = slug(name) if isinstance(name, str) else ""
                err(
                    rid,
                    f'dish {name!r} has no "dishId" — add "dishId": "{want}" '
                    "(run tools/seed_dish_ids.py)",
                )
            elif not (isinstance(did, str) and did.strip()):
                err(rid, f"dishId for {name!r} must be a non-empty string")
            elif not ID_RE.match(did):
                suggestion = slug(did) or (slug(name) if isinstance(name, str) else "")
                err(
                    rid,
                    f"dishId {did!r} on {name!r} is not in slug form (lower-case, "
                    f"digits, single hyphens) — write {suggestion!r}",
                )

            # Two dishes resolving to one id is the bug this whole field exists to
            # fix: one anchor reachable, one heart shared, one price charged twice.
            # Now that every row states its id, seeding a repeated name produces
            # the collision here rather than silently downstream — which is the
            # point: `seed_dish_ids.py` writes what the dish already resolved to,
            # so a clash it creates is a clash that was already live.
            resolved = dish_id(item)
            if resolved:
                if resolved in dish_ids:
                    prev_section, prev_name = dish_ids[resolved]
                    err(
                        rid,
                        f"two dishes resolve to the same id {resolved!r} "
                        f"({prev_section!r} and {sec_name!r}) — give the second an "
                        'explicit "dishId"',
                    )
                else:
                    dish_ids[resolved] = (sec_name, name)

            # formerIds on a dish: ids it used to answer to, so an old shared link
            # or a heart stored on a family phone still resolves (ADR 0051). Named
            # for the venue-level field it mirrors, and validated the same way —
            # a former id nothing checks is a promise nobody keeps.
            former_dish = item.get("formerIds")
            if former_dish is not None:
                if not isinstance(former_dish, list) or not all(
                    isinstance(x, str) and x.strip() for x in former_dish
                ):
                    err(rid, f"formerIds for {name!r} must be a list of non-empty strings")
                else:
                    for old in former_dish:
                        if not ID_RE.match(old):
                            err(
                                rid,
                                f"formerIds entry {old!r} on {name!r} is not in slug "
                                f"form — write {slug(old)!r}",
                            )
                        former_claims.setdefault(old, []).append((sec_name, name))
            tags = item.get("tags", [])
            if not isinstance(tags, list):
                err(rid, f"tags for {name!r} must be a list")
            else:
                for t in tags:
                    if t not in TAGS:
                        err(rid, f"unknown tag {t!r} on {name!r}")
                    elif t in OPTION_ONLY_TAGS:
                        err(
                            rid,
                            f"{t!r} on {name!r}: that tag belongs to an ADD-ON OPTION, "
                            "not a dish (ADR 0092). One screen renders it — the "
                            "picker's warning line — and menu.js `tagChip` has no "
                            "label for it, so on a dish it would paint a raw "
                            f"{t!r} chip",
                        )
            check_trace(rid, item, repr(name))

            # Recipe-only item fields (all optional). Validated whenever
            # present so a stray field on a venue item is also caught.
            steps = item.get("steps")
            if steps is not None and (
                not isinstance(steps, list) or not all(isinstance(x, str) for x in steps)
            ):
                err(rid, f"steps for {name!r} must be a list of strings or absent")
            ingredient_parts = check_ingredients(rid, name, item.get("ingredients"))
            check_ingredient_claims(
                rid, name, tags if isinstance(tags, list) else [], ingredient_parts
            )
            serves = item.get("serves")
            if serves is not None and (not isinstance(serves, int) or isinstance(serves, bool)):
                err(rid, f"serves for {name!r} must be an integer or absent")
            time = item.get("time")
            if time is not None and not isinstance(time, str):
                err(rid, f"time for {name!r} must be a string or absent")
            # What the recipe MAKES, in the recipe's own words ("12 waffles") -
            # not how many people it serves (17a, owner 2026-08-16: show both,
            # labelled). Free text on purpose: a yield is a count and a thing.
            yielded = item.get("yield")
            if yielded is not None and (
                not isinstance(yielded, str) or not yielded.strip() or len(yielded) > 80
            ):
                err(rid, f"yield for {name!r} must be a non-empty string of at most 80 characters or absent")
            # The recipe page's stats panel (ADR 0125). Minutes as integers so
            # the page formats them and nothing parses prose; difficulty from a
            # closed scale so four recipes cannot invent five words for "easy".
            for key in ("prepMinutes", "cookMinutes"):
                v = item.get(key)
                if v is not None and (
                    not isinstance(v, int) or isinstance(v, bool) or v < 0
                ):
                    err(rid, f"{key} for {name!r} must be a whole number of minutes or absent")
            diff = item.get("difficulty")
            if diff is not None and diff not in DIFFICULTY:
                err(rid, f"difficulty {diff!r} on {name!r} is not one of {sorted(DIFFICULTY)}")
            # Which of those numbers are OURS. The owner's ruling (2026-08-16)
            # lets a recipe carry an estimate only if it is labelled as one, and
            # this list is the label — so it may only name a field that is
            # actually present, or the page would mark a value that isn't there
            # and leave the real estimate bare.
            est = item.get("estimated")
            if est is not None:
                if not isinstance(est, list) or not est or not all(
                    isinstance(x, str) for x in est
                ):
                    err(rid, f"estimated for {name!r} must be a non-empty list of field names or absent")
                else:
                    for f in est:
                        if f not in ESTIMABLE:
                            err(rid, f"estimated on {name!r} names {f!r}, which is not one of {sorted(ESTIMABLE)}")
                        elif item.get(f) is None:
                            err(rid, f"estimated on {name!r} names {f!r}, which the dish does not carry")
                    if len(set(est)) != len(est):
                        err(rid, f"estimated on {name!r} names a field twice")
            # Where the recipe came from (37e). ONE string, holding the credit as
            # it should read — "Adapted from the Edmonds cookbook" — not a
            # {source, relation} pair. A pair would make the app supply the
            # framing, and the app cannot know whether a recipe was adapted,
            # taken whole, or merely inspired by its source; guessing that on the
            # reader's behalf is how a credit becomes wrong.
            attribution = item.get("attribution")
            if attribution is not None and (
                not isinstance(attribution, str) or not attribution.strip()
            ):
                err(rid, f"attribution for {name!r} must be a non-empty string or absent")

            # The credit's link to the recipe as its source published it online
            # (owner, 2026-09-28). It links the credit, so it cannot exist
            # without one, and it leaves the app, so it is https or nothing.
            attribution_url = item.get("attributionUrl")
            if attribution_url is not None:
                if not attribution:
                    err(rid, f"attributionUrl for {name!r} needs an attribution to link")
                if not isinstance(attribution_url, str) or not re.match(
                    r"https://[^\s/]+\.[^\s]+$", attribution_url
                ):
                    err(rid, f"attributionUrl for {name!r} must be an https:// URL")

            # Why each allergen tag is there — the tag tips (roadmap 350/020).
            # Written by `tag_allergens.py --explain --apply`, never by hand, and
            # a note can only explain a tag the dish actually carries: a note
            # for an absent tag would be a tip on a chip that does not exist.
            tag_notes = item.get("tagNotes")
            if tag_notes is not None:
                if not isinstance(tag_notes, dict) or not tag_notes:
                    err(rid, f"tagNotes for {name!r} must be a non-empty object or absent")
                else:
                    for t, why in tag_notes.items():
                        if t not in (item.get("tags") or []) or not t.startswith("contains-"):
                            err(rid, f"tagNotes for {name!r} explain {t!r}, which is not one of its allergen tags")
                        if not isinstance(why, str) or not why.strip():
                            err(rid, f"tagNotes[{t!r}] for {name!r} must be a non-empty sentence")

            # Dish photo (optional, self-hosted); alt required when set.
            check_image(rid, item, f"item {name!r}")

            # Optional curated household rating for this dish (1..3).
            check_rating(rid, item, f"item {name!r}")

            # Pairings: collect now, resolve after all names are known.
            gw = item.get("goesWith")
            if gw is not None and (
                not isinstance(gw, list) or not all(isinstance(x, str) for x in gw)
            ):
                err(rid, f"goesWith for {name!r} must be a list of strings or absent")
            elif gw:
                pairings.extend((name, ref) for ref in gw)

    # A former dish id must not be a live one. findDish tries live ids first, so
    # the old link would keep reaching the live dish and the claim would sit in
    # the data looking honoured — and two dishes claiming one former id is the
    # same failure with no right answer at all.
    for old, claimants in former_claims.items():
        if old in dish_ids:
            live_section, live_name = dish_ids[old]
            claim_section, claim_name = claimants[0]
            err(
                rid,
                f"formerIds on {claim_name!r} ({claim_section!r}) claims {old!r}, "
                f"which is the live id of {live_name!r} ({live_section!r}) — the live "
                "dish wins and the old link never arrives",
            )
        if len(claimants) > 1:
            where = " and ".join(f"{n!r} ({s!r})" for s, n in claimants)
            err(rid, f"two dishes claim the former id {old!r}: {where} — only one can answer to it")

    # status/menu consistency
    if status == "stub" and menu:
        warn(rid, "status is 'stub' but a menu is present")
    if status in ("menu-complete", "verified") and not menu:
        err(rid, f"status is '{status}' but menu is empty")

    # picks must resolve to exactly one dish. They are written as names, and a
    # name is not unique within a venue — so matching them against a set of names
    # meant a pick on a duplicated dish resolved to whichever row came first, and
    # said nothing. Resolution goes through find_dish (ADR 0051) so a pick may
    # also name a dish id, which is the only way to point at the second row.
    picks = data.get("picks", [])
    if not isinstance(picks, list):
        err(rid, "picks must be a list")
    else:
        for p in picks:
            if not isinstance(p, str):
                err(rid, f"pick {p!r} must be a string")
                continue
            tier, hits = find_dish(dishes, p)
            # A pick that names a dish id is unambiguous by construction — the
            # uniqueness gate above already refused two dishes sharing one. Every
            # other form is a NAME, and a name shared by two rows resolves to
            # whichever comes first while saying nothing, which is the bug.
            # Note it stays an error even when resolution succeeded: the first
            # row does answer, but nobody can tell whether that is the row meant.
            by_name = [(s, i) for s, i in dishes if i.get("name") == p]
            if not hits:
                err(rid, f"pick {p!r} does not match any menu item name")
            elif tier != "dishId" and len(by_name) > 1:
                where = ", ".join(repr(s) for s, _ in by_name)
                ids = ", ".join(repr(dish_id(i)) for _, i in by_name)
                err(
                    rid,
                    f"pick {p!r} matches {len(by_name)} dishes ({where}) — name the "
                    f"one you mean by its dish id ({ids})",
                )
            elif len(hits) == 1:
                stale = stale_reference(p, tier, hits[0][1])
                if stale:
                    warn(rid, f"pick {stale}")
    if status in ("menu-complete", "verified") and not picks:
        warn(rid, "no picks set yet")

    # goesWith pairings must resolve — same-record dish name or id, or "id#Dish".
    # Same-record refs go through find_dish so a pairing can point at a
    # disambiguated row by its id; a cross-record ref still resolves by name,
    # because ALL_NAMES is the pre-pass and the other record's ids are not read
    # here. Ambiguity is not an error for a pairing: it renders a suggestion,
    # not a price, so the first match is a harmless answer where a pick's is not.
    for dish, ref in pairings:
        if "#" in ref:
            ref_id, _, ref_name = ref.partition("#")
            if ref_id not in ALL_NAMES:
                err(rid, f"goesWith {ref!r} on {dish!r}: unknown restaurant id {ref_id!r}")
            elif ref_name not in ALL_NAMES[ref_id]:
                err(rid, f"goesWith {ref!r} on {dish!r}: no dish {ref_name!r} in {ref_id}")
        else:
            tier, hits = find_dish(dishes, ref)
            if not hits:
                err(rid, f"goesWith {ref!r} on {dish!r} does not match a dish in this menu")
            else:
                stale = stale_reference(ref, tier, hits[0][1])
                if stale:
                    warn(rid, f"goesWith on {dish!r}: {stale}")

    # Both directions of the add-on reference, because both are silent failures.
    # A dangling id renders nothing — groupsFor() drops it rather than throwing,
    # so the extras the venue actually sells are simply never offered. And a
    # group nobody names is precached payload no screen can reach (ADR 0047),
    # downloaded by every phone to sit there unused.
    check_replaces_stated(rid, data, add_on_defs)
    referenced = set()
    for gid, where in add_on_refs:
        if gid in add_on_defs:
            referenced.add(gid)
        else:
            err(rid, f"{where}: addOns names {gid!r}, which is not defined in addOnGroups")
    for gid in add_on_defs:
        if gid not in referenced:
            warn(rid, f"add-on group {gid!r} is defined but no section or dish names it — nothing can offer it")

    return rid


def check_version_bump():
    """Best-effort reminder (never fails the build): if menu data changed in the
    working tree but site/data/catalogue.json didn't, the generator was almost
    certainly not re-run — and a venue whose new fingerprint no manifest
    carries is never fetched by an installed phone (roadmap 510/030; this
    warned about DATA_VERSION before that constant was retired). Deliberately
    shallow: `node tools/gen_summaries.mjs --check` is the real gate, and CI
    runs it. Silently skips when git isn't available or this isn't a checkout,
    so the validator still runs standalone."""
    try:
        out = subprocess.run(
            ["git", "-C", str(ROOT), "status", "--porcelain"],
            capture_output=True, text=True, timeout=5,
        )
    except (OSError, subprocess.SubprocessError):
        return
    if out.returncode != 0:
        return
    paths = set()
    for line in out.stdout.splitlines():
        if not line:
            continue
        path = line[3:]  # strip the 2 status chars + space
        if " -> " in path:  # rename: "old -> new"
            path = path.split(" -> ", 1)[1]
        paths.add(path)
    catalogue = "site/data/catalogue.json"
    data_dirty = any(p.startswith("site/data/") and p != catalogue for p in paths)
    if data_dirty and catalogue not in paths:
        warnings.append(
            "[fingerprint] site/data changed but site/data/catalogue.json did not — "
            "run `node tools/gen_summaries.mjs` so installed phones fetch the change"
        )


def check_allergen_tags():
    """Warn about allergen tags a new menu should have picked up (ADR 0024).

    A warning, not an error: the tiers and the vocabulary are a judgement the
    ADR records, and a venue's own correction must always be able to win. But
    the gap this closes was created by hand-tagging record by record, so a
    transcription that reintroduces it should say so on the way past.

    🛑 THE `SECTION` TIER IS SKIPPED, AND THE ADVICE IS WHY. Every warning here
    ends "run tools/tag_allergens.py", and for a SECTION finding that sentence
    is FALSE: ADR 0123 makes the tagger read a section's heading and refuse to
    write from it, because a heading is frequently a disjunction naming the
    union beneath it ("Beer & Cider" is not a claim that the cider is barley).
    Passing them through added 69 warnings to this gate the day the tier landed
    — 69 rows pointed at a tool that will never act on them, on a list whose
    whole value is that a reader works through it. A warning nobody can act on
    is how a warning list stops being read. The SECTION findings have their own
    home: `tag_allergens.py` prints the count on every run and the list under
    `--tier SECTION`.
    """
    try:
        sys.path.insert(0, str(Path(__file__).parent))
        from tag_allergens import audit
    except ImportError:  # tool removed or renamed — not worth failing validation
        return
    for path in sorted((DATA / "restaurants").glob("*.json")):
        record = load_record(path)
        if not isinstance(record, dict):
            continue
        for item, tag, tier, why in audit(record):
            if tier == "SECTION":
                continue  # read, reported, never written — see the docstring
            warn(record.get("id", path.stem), f"{item['name']}: missing {tag} ({tier} — {why}) — run tools/tag_allergens.py")


def check_section_note_pointers():
    """Every entry in tools/section-note-pointers.json still names a real venue,
    a real section and that section's CURRENT note (roadmap 080/280).

    An ERROR, unlike the warnings beside it, because of what a stale entry does:
    a flag that outlives the note it was made for makes the tagger skip a note
    that now DESCRIBES its dishes, and a skipped note is a missed allergen —
    the one direction the tagger's one-way rule does not make safe. A config
    that cannot be read at all is an error for the same reason: falling back to
    "no pointers" would quietly bring the over-warning back.
    """
    try:
        sys.path.insert(0, str(Path(__file__).parent))
        import tag_allergens as ta
    except ImportError:  # tool removed or renamed — not worth failing validation
        return
    rid = ta.POINTERS_FILE.name
    try:
        pointer_map = ta.load_pointers()
    except ValueError as exc:
        err(rid, str(exc))
        return
    records = [r for r in (load_record(p) for p in sorted((DATA / "restaurants").glob("*.json")))
               if isinstance(r, dict)]
    for problem in ta.pointer_problems(records, pointer_map):
        err(rid, f"stale entry — {problem}")


def check_add_on_option_tags():
    """Warn where an add-on option's own name says what it contains and the tag
    is missing (ADR 0092, ADR 0095, ROADMAP 14h and Theme 5 item 060).

    Same shape and same reasoning as `check_allergen_tags` above: a warning
    rather than an error, because a venue's own correction must be able to win,
    but the gap this closes was made by hand-tagging one venue at a time, so a
    new menu that reintroduces it says so on the way past.

    ⚠️ This docstring said "it can only ever ask for `has-meat`/`has-fish`" until
    2026-09-07, and that had been false since ADR 0095 added `contains-fish` the
    same week. It now asks for ANY allergen an option's name implies, because
    `tag_addon_options.py` runs `tag_allergens.py`'s dish rules over option
    names — the owner's ruling that an add-on carries its own allergen tags the
    same way a dish does.

    What has NOT changed is the direction. Everything it can ask for is a
    POSITIVE fact off the option's name. Nothing here will ever ask for `v`,
    `vg`, `gf` or `df` on an option; that would be asserting an absence, which
    is the one thing the corpus may not do (ADR 0025) — and a venue's own
    "no added gluten" is refused for exactly that reason rather than promoted.
    """
    try:
        sys.path.insert(0, str(Path(__file__).parent))
        from tag_addon_options import audit as audit_options
    except ImportError:  # tool removed or renamed — not worth failing validation
        return
    for path in sorted((DATA / "restaurants").glob("*.json")):
        record = load_record(path)
        if not isinstance(record, dict):
            continue
        for group, option, tag, why in audit_options(record):
            warn(
                record.get("id", path.stem),
                f"add-on {option.get('name')!r} in group {group.get('id')!r}: missing "
                f"{tag} ({why}) — run tools/tag_addon_options.py",
            )


def check_twin_allergens():
    """Warn when two rows share a name in one venue but disagree about allergens.

    Found by measurement on 2026-08-16, not by reasoning. Sprig & Fern lists
    seven dishes twice — a full-price row and a "Gold Card portion." row — and
    every Gold Card row had FEWER `contains-*` tags than its twin. One shipped
    with `tags: []` on a crumbed, mozzarella-topped chicken parmigiana whose
    $32 twin carried both gluten and dairy.

    Nothing was wrong with the inference. `tag_allergens.py` reads a row's name
    and desc, and these rows have a stub desc with no ingredients in it, so
    there was nothing to match. The gap is invisible per-row and obvious across
    the pair, which is exactly what this check is for.

    A WARNING, not an error: a kids' version really is different food — Sprig &
    Fern's kids cheeseburger has different toppings and different sides — so a
    genuine divergence must stay expressible. It is the *silence* that needs
    saying out loud.
    """
    for path in sorted((DATA / "restaurants").glob("*.json")):
        record = load_record(path)
        if not isinstance(record, dict):
            continue
        rid = record.get("id", path.stem)
        by_name = {}
        for section in record.get("menu", []):
            if not isinstance(section, dict):
                continue
            for item in section.get("items", []):
                if isinstance(item.get("name"), str):
                    tags = {t for t in (item.get("tags") or []) if str(t).startswith("contains-")}
                    by_name.setdefault(item["name"], []).append((section.get("section"), tags))
        for name, rows in by_name.items():
            if len(rows) < 2:
                continue
            union = set().union(*(t for _, t in rows))
            for where, tags in rows:
                missing = sorted(union - tags)
                if missing:
                    warn(
                        rid,
                        f"{name!r} in {where!r} lacks {', '.join(missing)}, which "
                        f"another row of the same name carries — same food, or a "
                        f"stub description the allergen sweep could not read?",
                    )

        # THE SECOND JOIN (roadmap 28s, ADR 0130): a dish against its own
        # variants. The join above keys on a DUPLICATE NAME, and merging a
        # ladder into one dish with a `selects` group is precisely the operation
        # that removes duplicate names — so without this, the day a merge
        # reduced a Gold Card row's allergens to its sibling's, the sweep would
        # go QUIETER, reading as a cleaner corpus at the exact moment the fault
        # it exists for had been applied. The variants of one dish are the
        # pair now: each variant is the dish's allergens ∪ its option's, and a
        # variant lacking what another variant carries is the same question
        # the twin join asks. A warning for the same reason: a protein really is
        # different food (halloumi is dairy, chicken is not), so a divergence
        # must stay expressible — it is the silence that needs saying.
        defs = {g.get("id"): g for g in (record.get("addOnGroups") or []) if isinstance(g, dict)}
        for section in record.get("menu", []):
            if not isinstance(section, dict):
                continue
            for item in section.get("items", []):
                if not isinstance(item, dict):
                    continue
                base = {t for t in (item.get("tags") or []) if str(t).startswith("contains-")}
                for g in groups_for(defs, section, item):
                    if not is_selects(g):
                        continue
                    variants = [
                        (o.get("name") or o.get("id"),
                         base | {t for t in (o.get("tags") or []) if str(t).startswith("contains-")})
                        for o in (g.get("options") or []) if isinstance(o, dict)
                    ]
                    if len(variants) < 2:
                        continue
                    union = set().union(*(t for _, t in variants))
                    for label, tags in variants:
                        missing = sorted(union - tags)
                        if missing:
                            others = [l for l, t in variants if set(missing) & t]
                            warn(
                                rid,
                                f"{item.get('name')!r} as {label!r} (selects group "
                                f"{g.get('id')!r}) lacks {', '.join(missing)}, which its "
                                f"variant {others[0]!r} carries — different food, or an "
                                f"allergen lost when the rows were merged?",
                            )


def check_self_contradicting_claims():
    """A dish that CLAIMS a diet and is TAGGED with what contradicts it — `gf`
    beside `contains-gluten`, `vg` beside `contains-dairy` — is two statements
    about one plate that cannot both be true. The reader sees the GF chip and
    the "Contains gluten" warning side by side, and the Gluten free FILTER
    (which reads the claim, not the warning) still passes the dish.

    Found by the 2026-08-17 cold review: Rock Yard's Vietnamese Salad, tagged
    `gf` from the venue's own label and `contains-gluten` by the sweep. The
    warning is present, so the direction of the fault is the safe one — which
    is why this is a WARNING and not an error: the tool cannot know which
    side is true (the venue's claim or the inference), only that somebody has
    to decide. `CONTRADICTS` is read out of site/js/addons.js, so the pairs
    here are the pairs the add-on picker already uses. An `-option` claim is
    deliberately NOT checked: `gf-option` beside `contains-gluten` is the
    ordinary shape of "as written it has gluten, ask and they make it
    without" — 100+ rows say exactly that and every one is right."""
    if not CONTRADICTS:
        return  # check_contradiction_tables() reports the missing table
    for path in sorted((DATA / "restaurants").glob("*.json")):
        record = load_record(path)
        if not isinstance(record, dict):
            continue
        rid = record.get("id", path.stem)
        for section in record.get("menu", []):
            if not isinstance(section, dict):
                continue
            for item in section.get("items", []):
                if not isinstance(item, dict):
                    continue
                tags = [str(t) for t in (item.get("tags") or [])]
                for tag in tags:
                    if tag.endswith("-option"):
                        continue
                    for hit in CONTRADICTS.get(tag, []):
                        if hit in tags:
                            warn(
                                rid,
                                f"{item.get('name')!r} claims {tag} and is tagged {hit} — "
                                f"one of them is wrong; the filter believes the claim, "
                                f"the reader sees both",
                            )


def check_contradiction_tables():
    """`CONTRADICTS` (site/js/addons.js) and `CONTRADICTED_BY`
    (tools/tag_allergens.py) are the same food fact written both ways round, so
    invert either and you must get the other.

    They are used for opposite jobs and that is why they were written twice:
    the Python one stops an inferred allergen overriding curation WITHIN one
    dish; the JS one explains why a dietary claim died when a DIFFERENT item was
    added to the plate. Drift between them is a safety bug that nothing else
    would notice — the two would keep working, and quietly disagree about
    whether a dish is still vegan."""
    if not CONTRADICTS:
        err("addons", "could not read CONTRADICTS out of site/js/addons.js — the "
                      "drift check between it and tag_allergens.CONTRADICTED_BY cannot run")
        return
    try:
        sys.path.insert(0, str(Path(__file__).parent))
        from tag_allergens import CONTRADICTED_BY
    except ImportError:
        err("addons", "could not import CONTRADICTED_BY from tools/tag_allergens.py — "
                      "the drift check against site/js/addons.js cannot run")
        return
    inverted = {}
    for diet, allergens in CONTRADICTS.items():
        for allergen in allergens:
            inverted.setdefault(allergen, set()).add(diet)
    for allergen in sorted(set(inverted) | set(CONTRADICTED_BY)):
        got = inverted.get(allergen, set())
        want = set(CONTRADICTED_BY.get(allergen, set()))
        if got != want:
            err(
                "addons",
                f"contradiction tables have drifted for {allergen}: CONTRADICTS in "
                f"site/js/addons.js inverts to {sorted(got)}, but CONTRADICTED_BY in "
                f"tools/tag_allergens.py says {sorted(want)} — same food fact, two answers",
            )


def check_prose_addons():
    """Warn where a priced extra is still a SENTENCE, not an `addOnGroups` entry.

    ADR 0048 gave a dish real add-ons; "Add bacon +$7" in a `desc` is the same
    offer in a form no screen can price, count or check for peanuts. Restricted
    to `find_addons.py`'s `addon-priced` class — the one class where the text
    carries an explicit `+$N` (or an "Add …" that leads its clause and names a
    price) and no group already covers the dish. The other ten classes it
    reports route to other themes entirely and would be noise here.

    A WARNING, never an error, and for the same reason the tool has no
    `--apply`: converting one of these is a judgement per row — which group,
    what `max`, whose allergens — and a hard failure would block every
    legitimate commit until a person had made every one of those calls.
    """
    try:
        sys.path.insert(0, str(Path(__file__).parent))
        from find_addons import priced_addon_prose
    except ImportError:  # tool removed or renamed — not worth failing validation
        return
    for path in sorted((DATA / "restaurants").glob("*.json")):
        record = load_record(path)
        if not isinstance(record, dict):
            continue
        for dish, clause in priced_addon_prose(record):
            warn(record.get("id", path.stem),
                 f"{dish}: a priced extra is still prose — “{clause}” — see "
                 f"tools/find_addons.py (ADR 0048)")



# --- a retired dish id must be ANSWERED FOR (roadmap 28l, ADR 0153) ----------
#
# A dish id is what a heart, a rating, a shared link and an order line hold on a
# phone this repo cannot reach (ADR 0051). Every check above reads ONE tree, so
# none of them can see an id that has GONE: `seed_dish_ids.py --check` reports a
# missing id, never a vanished one, and the two `formerIds` rules above refuse a
# claim that is wrong but never ask whether a retired id was claimed AT ALL. An
# unclaimed one is a heart dropped silently on every phone that held it — and
# roadmap 28o is about to retire hundreds in one pass.
#
# So this compares against a git ref (HEAD by default: for a person about to
# commit, the working tree IS the change; CI passes the state before the push,
# because a clean checkout compared with itself can only agree). Every id a
# venue answered to there — live or former — must still be answered for here,
# in one of the three homes the data model has:
#   • a live dish's `formerIds` — it became part of another dish (a ladder
#     merge, a corrected id); hearts follow it there (site/js/dish-id.js);
#   • data/history/dishes/ — the shop stopped selling it (ADR 0047), and the
#     heart truthfully reads "No longer on the menu";
#   • data/withdrawn/ — Faves stopped showing it, by policy.
# Which of the last two a merged-away row ALSO belongs in is an open question
# with the owner (roadmap 28l item 4); a `formerIds` claim alone answers this
# check, because it is the claim that keeps the heart.

def _git(*args):
    """stdout of a git command run against ROOT's own repository, or None.

    ROOT's own: `git -C` walks UP to the nearest repository, so a copy of the
    tree in a temporary directory that happens to sit inside some other
    checkout would read THAT repo's history and compare against a stranger's
    corpus. The toplevel must be ROOT or the answer is "no baseline"."""
    try:
        top = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "--show-toplevel"],
                             capture_output=True, text=True, timeout=15)
        if top.returncode != 0 or Path(top.stdout.strip()).resolve() != ROOT.resolve():
            return None
        out = subprocess.run(["git", "-C", str(ROOT), *args],
                             capture_output=True, text=True, timeout=60)
    except (OSError, subprocess.SubprocessError):
        return None
    return out.stdout if out.returncode == 0 else None


def _answered_ids(doc):
    """Every dish id a venue answers to, live or former, with the dish name."""
    out = {}
    for section in (doc.get("menu") or []) if isinstance(doc, dict) else []:
        for item in (section.get("items") or []) if isinstance(section, dict) else []:
            if not isinstance(item, dict):
                continue
            name = item.get("name")
            did = item.get("dishId")
            if isinstance(did, str) and did:
                out.setdefault(did, name)
            former = item.get("formerIds")
            for old in former if isinstance(former, list) else []:
                if isinstance(old, str) and old:
                    out.setdefault(old, name)
    return out


def _recorded_ids(store, names):
    """Dish ids recorded in data/<store>/<venue>.json under any of `names` (the
    venue's id and its former ids) — a departed row's key and item, a withdrawn
    row's item."""
    out = set()
    for vid in names:
        f = ROOT / "data" / store / f"{vid}.json"
        try:
            rows = json.loads(f.read_text(encoding="utf-8")).get("rows") or []
        except (OSError, ValueError, AttributeError):
            continue
        for row in rows:
            if not isinstance(row, dict):
                continue
            for holder in (row.get("key"), row.get("item")):
                if isinstance(holder, dict) and isinstance(holder.get("dishId"), str):
                    out.add(holder["dishId"])
    return out


def check_retired_dish_ids(against):
    """Errors for every dish id live (or claimed) at `against` that nothing in
    the tree answers to now. Returns the scope line to print — always, pass or
    fail, so "0 compared" can never read as "clean" (ADR 0072)."""
    if _git("rev-parse", "--verify", "--quiet", f"{against}^{{commit}}") is None:
        return (f"retired dish ids: NOT CHECKED — {against!r} is not a commit in "
                f"this tree's own git repository, so there is nothing to compare with")
    changed = _git("diff", "--name-only", against, "--", "site/data/restaurants/")
    if changed is None:
        return f"retired dish ids: NOT CHECKED — git could not diff against {against}"
    paths = [l for l in changed.splitlines() if l.endswith(".json")]

    current = {}
    for path in sorted(RESTAURANTS.glob("*.json")):
        try:
            doc = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue  # check_restaurant reports it
        if isinstance(doc, dict):
            current[path.stem] = doc

    def successor(vid):
        """The venue that answers to `vid` now: the same file, or the record
        whose venue-level `formerIds` carries it (a corrected venue id)."""
        if vid in current:
            return vid, current[vid]
        for cid, doc in current.items():
            if vid in (doc.get("formerIds") or []):
                return cid, doc
        return None, None

    retired = claimed = departed = withdrawn = gone_venues = 0
    for rel in paths:
        vid = Path(rel).stem
        before = _git("show", f"{against}:{rel}")
        if before is None:
            continue  # a venue added since — nothing could have been retired
        try:
            old_doc = json.loads(before)
        except ValueError:
            continue
        cid, doc = successor(vid)
        if doc is None:
            gone_venues += 1
            continue  # a whole venue removed is not a dish retired; not this check's
        live, claims = set(), set()
        for section in doc.get("menu") or []:
            for item in (section.get("items") or []) if isinstance(section, dict) else []:
                if not isinstance(item, dict):
                    continue
                if isinstance(item.get("dishId"), str):
                    live.add(item["dishId"])
                if isinstance(item.get("formerIds"), list):
                    claims.update(x for x in item["formerIds"] if isinstance(x, str))
        names = [cid] + [x for x in (doc.get("formerIds") or []) if isinstance(x, str)]
        gone_rows = _recorded_ids("history/dishes", names)
        pulled_rows = _recorded_ids("withdrawn", names)
        for old, name in sorted(_answered_ids(old_doc).items()):
            if old in live:
                continue
            retired += 1
            if old in claims:
                claimed += 1
            elif old in gone_rows:
                departed += 1
            elif old in pulled_rows:
                withdrawn += 1
            else:
                err(cid, f"dish id {old!r} ({name!r}) was answered to at {against} and "
                         f"nothing answers to it now — put it in the formerIds of the "
                         f"dish it became, or record the dish as departed "
                         f"(data/history/dishes/) or withdrawn (data/withdrawn/). "
                         f"Otherwise every heart, rating and link on it is dropped "
                         f"in silence (roadmap 28l)")
    unaccounted = retired - claimed - departed - withdrawn
    return (f"retired dish ids: {len(paths)} venue file(s) changed since {against} · "
            f"{retired} id(s) answered to there are not live ids now — {claimed} "
            f"claimed in formerIds, {departed} "
            f"departed, {withdrawn} withdrawn, {unaccounted} answered for by nothing"
            + (f" · {gone_venues} venue file(s) gone entirely, not checked here"
               if gone_venues else ""))


def main(argv=None):
    import argparse
    ap = argparse.ArgumentParser(description="Validate site/data against the schema.")
    ap.add_argument("--against", metavar="REF", default="HEAD",
                    help="git ref the retired-dish-id check compares with (default "
                         "HEAD — right before a commit). A clean CI checkout must "
                         "pass the state BEFORE the push, or the check compares the "
                         "tree with itself and can never fire.")
    args = ap.parse_args(argv)
    if not RESTAURANTS.is_dir():
        print(f"error: {RESTAURANTS} not found", file=sys.stderr)
        return 1

    index = json.loads((DATA / "index.json").read_text(encoding="utf-8"))
    if not isinstance(index, list):
        err("index", "index.json must be an array of ids")
        index = []

    files = sorted(RESTAURANTS.glob("*.json"))
    file_ids = {p.stem for p in files}

    for rid in index:
        if rid not in file_ids:
            err("index", f"id {rid!r} in index.json has no matching file")
    for fid in file_ids:
        if fid not in index:
            warn("index", f"file {fid}.json is not listed in index.json")

    # Pre-pass: collect every dish name per id so cross-record `goesWith`
    # references can be resolved during the checks below. Deliberately SILENT
    # about a file it cannot parse — check_restaurant reads the same file a few
    # lines down and says so there. Reporting it here as well would print the
    # same fault twice and imply two.
    for path in files:
        try:
            d = json.loads(path.read_text(encoding="utf-8"),
                           parse_constant=_no_constants)
        except (ValueError, OSError):  # JSONDecodeError is a ValueError
            continue
        if not isinstance(d, dict):
            continue
        names = set()
        for section in d.get("menu", []) or []:
            for item in (section.get("items", []) if isinstance(section, dict) else []):
                n = item.get("name") if isinstance(item, dict) else None
                if isinstance(n, str):
                    names.add(n)
        ALL_NAMES[path.stem] = names

    for path in files:
        check_restaurant(path)
    check_orphan_default_cues(file_ids)
    check_orphan_bookings(file_ids)

    check_version_bump()
    check_allergen_tags()
    check_section_note_pointers()
    check_add_on_option_tags()
    check_twin_allergens()
    check_self_contradicting_claims()
    check_contradiction_tables()
    check_prose_addons()
    retired_scope = check_retired_dish_ids(args.against)

    for w in warnings:
        print(f"warning: {w}")
    for e in errors:
        print(f"ERROR:   {e}")

    n = len(files)
    # The population, before the verdict and whether it passed or failed.
    print(f"  {retired_scope}")
    if errors:
        print(f"\n{len(errors)} error(s) across {n} restaurant file(s). FAILED.")
        return 1
    print(f"\nAll {n} restaurant file(s) valid ({len(warnings)} warning(s)).")
    return 0


if __name__ == "__main__":
    # Which tree did this actually read? ROOT — resolved from this file — and
    # never the working directory, which can have drifted out from under it
    # (ADR 0113, roadmap 340/260). Prints as the run's last line, on every
    # exit path including a refusal.
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from lib.tree import announce
    announce(ROOT)
    sys.exit(main())
