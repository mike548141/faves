#!/usr/bin/env python3
"""Validate `data/substitutes/generic.json`, the curated ingredient-substitute
table behind roadmap 250/070 (17f).

WHY THIS EXISTS. Nothing renders the table yet, so an edit that goes wrong has
no symptom, and the build that will read it offers a swap to somebody with an
allergy. The second reading (2026-12-27) found the failure this is built round:
an entry whose own safety note said "check the pack" while its machine-readable
half told a build the allergen was gone. The gluten-free flour blend was listed
as REMOVING gluten, and a slice of bread as dairy free beside a note that bread
often has milk in it. A person reads the note; a build reads the fields.

WHAT IT CHECKS
  • Shape: every key present, closed vocabularies, unique slug ids, a source
    for every claim, and every `ref` resolving.
  • Agreement: the allergen half and the diet half are two statements of one
    fact, so they must not contradict each other (the RULES below). This is
    the half that caught nothing until somebody read all 47.
  • Honesty: `status: none` offers no quantity; `sources-disagree` keeps the
    other figures.

WHAT IT CANNOT DO. It cannot tell whether a classification is TRUE. "Arrowroot
is gluten free" passes because the fields agree, not because anything here
knows what arrowroot is. A new entry still needs a second reader.

    python3 tools/check_substitutes.py             # validate the table
    python3 tools/check_substitutes.py --selftest  # break it one way at a time;
                                                   # every break must be caught
                                                   # by the rule it targets

Exit 0 = clean, 1 = at least one problem. Stdlib only, offline, writes nothing.
"""

import argparse
import copy
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.tree import announce  # noqa: E402
from validate import ALLERGEN_TAGS  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
TABLE = ROOT / "data" / "substitutes" / "generic.json"

KEYS = {
    "id", "ingredient", "substitute", "ratio", "alternativeRatios", "role",
    "worksFor", "failsFor", "changes", "allergenEffect", "dietEffect",
    "safety", "sources", "confidence", "notes",
}
EFFECT_KEYS = {"adds", "addsByVariant", "removes", "checkLabel"}
SOURCE_KEYS = {"url", "title", "publisher", "kind", "dated", "accessed"}
ROLES = {
    "acid", "aeration", "binder", "binder (weak)", "coating", "crunch", "fat",
    "flavour", "leavener", "leavener (weak)", "liquid", "moisture", "protein",
    "richness", "structure", "sweetener", "tenderiser", "texture", "thickener",
}
DIETS = ("v", "vg", "gf", "df")
VERDICTS = {"holds", "breaks", "check-label"}
STATUSES = {"stated", "sources-disagree", "none"}
CONFIDENCE = {"high", "medium", "low"}
SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
ISO_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

# Which diet claims a thing carrying this allergen can never make. Only what is
# true by definition: soy, nuts and sesame rule out none of the four.
RULES_OUT = {
    "contains-gluten": ("gf",),
    "contains-dairy": ("df", "vg"),
    "contains-egg": ("vg",),
    "contains-fish": ("v", "vg"),
    "contains-shellfish": ("v", "vg"),
    "contains-pork": ("v", "vg"),
}
# …and the one claim that IS the absence of this allergen, so removing the
# allergen is only sayable where the claim holds outright.
ABSENCE_CLAIM = {"contains-gluten": "gf", "contains-dairy": "df"}


def text(value):
    return isinstance(value, str) and bool(value.strip())


def texts(value):
    return isinstance(value, list) and bool(value) and all(text(x) for x in value)


def check_effects(where, entry):
    """The allergen half against itself, and against the diet half."""
    out = []
    effect, diet = entry["allergenEffect"], entry["dietEffect"]
    if set(effect) != EFFECT_KEYS:
        return [f"{where}: allergenEffect must hold exactly {sorted(EFFECT_KEYS)}"]
    if set(diet) != set(DIETS) or not set(diet.values()) <= VERDICTS:
        return [f"{where}: dietEffect must give v, vg, gf and df, each one of "
                f"{sorted(VERDICTS)}"]
    adds, removes = set(effect["adds"]), set(effect["removes"])
    variants = effect["addsByVariant"]
    by_variant = {t for tags in variants.values() for t in tags}
    for name, tags in (("adds", adds), ("removes", removes),
                       ("addsByVariant", by_variant)):
        unknown = tags - ALLERGEN_TAGS
        if unknown:
            out.append(f"{where}: {name} holds {sorted(unknown)}, not in "
                       f"validate.py's allergen vocabulary")
    if not all(text(n) for n in effect["checkLabel"]):
        out.append(f"{where}: a checkLabel note is empty")
    both = removes & (adds | by_variant)
    if both:
        out.append(f"{where}: {sorted(both)} is both removed and added")
    for tag in sorted(adds):
        for claim in RULES_OUT.get(tag, ()):
            if diet[claim] != "breaks":
                out.append(f"{where}: adds {tag}, so {claim} must be 'breaks', "
                           f"not '{diet[claim]}'")
    for tag in sorted(by_variant):
        for claim in RULES_OUT.get(tag, ()):
            if diet[claim] == "holds":
                out.append(f"{where}: a variant adds {tag}, so {claim} cannot "
                           f"be 'holds'")
    for tag, claim in ABSENCE_CLAIM.items():
        if tag in removes and diet[claim] != "holds" and tag not in by_variant:
            # A variant may bring the same allergen back by name; anything else
            # short of 'holds' means the label decides, and then it is not removed.
            offered = {t for t in by_variant if claim in RULES_OUT.get(t, ())}
            if not offered:
                out.append(f"{where}: removes {tag} while {claim} is "
                           f"'{diet[claim]}'; what depends on the label is "
                           f"never in `removes`")
    if diet["vg"] == "holds" and "holds" != diet["v"]:
        out.append(f"{where}: vegan holds but vegetarian does not")
    if diet["vg"] == "holds" and diet["df"] != "holds":
        out.append(f"{where}: vegan holds but dairy free does not")
    if "check-label" in diet.values() and not effect["checkLabel"]:
        out.append(f"{where}: a diet says check-label and checkLabel does not "
                   f"say what to look for")
    return out


def check_ratio(where, entry, units, refs):
    out = []
    ratio, others = entry["ratio"], entry["alternativeRatios"]
    status = ratio.get("status")
    if status not in STATUSES:
        return [f"{where}: ratio.status '{status}' is not one of {sorted(STATUSES)}"]
    if not text(ratio.get("text")):
        out.append(f"{where}: ratio.text is empty")
    use = ratio.get("use") or []
    if status == "none" and (use or ratio.get("for")):
        out.append(f"{where}: status 'none' means no ratio is offered, but one is")
    if status != "none" and not (use and ratio.get("for")):
        out.append(f"{where}: status '{status}' needs both `for` and `use`")
    if status == "sources-disagree" and not others:
        out.append(f"{where}: sources disagree but no other figure is kept")
    if status == "stated" and others:
        out.append(f"{where}: other figures are kept but status is 'stated'")
    for part in [*use, *([ratio["for"]] if ratio.get("for") else [])]:
        qty = part.get("qty")
        if part.get("topUp"):
            continue
        if isinstance(qty, bool) or not isinstance(qty, (int, float)) or qty <= 0:
            out.append(f"{where}: a ratio part has no positive qty: {part}")
        if part.get("unit") not in units:
            out.append(f"{where}: unit '{part.get('unit')}' is not in `units`")
    for alt in others:
        if not text(alt.get("text")) or not alt.get("sources"):
            out.append(f"{where}: an alternative ratio lacks its text or sources")
        for ref in alt.get("sources") or []:
            if ref not in refs:
                out.append(f"{where}: alternative ratio cites unknown source '{ref}'")
    return out


def check(doc):
    """Every problem in the table, as one line each."""
    out = []
    sources, entries = doc.get("sources"), doc.get("entries")
    if not isinstance(sources, dict) or not sources:
        return ["no `sources`"]
    if not isinstance(entries, list) or not entries:
        return ["no `entries`: an empty table is a broken file, not a clean one"]
    for ref, src in sources.items():
        missing = SOURCE_KEYS - set(src)
        if missing:
            out.append(f"source {ref}: missing {sorted(missing)}")
        if not str(src.get("url", "")).startswith("https://"):
            out.append(f"source {ref}: url is not https")
        if not ISO_DATE.match(str(src.get("accessed"))):
            out.append(f"source {ref}: accessed is not an ISO date")
    seen, cited = set(), set()
    for i, entry in enumerate(entries):
        where = entry.get("id") or f"entry {i}"
        missing, extra = KEYS - set(entry), set(entry) - KEYS
        if missing or extra:
            out.append(f"{where}: keys missing {sorted(missing)}, unknown {sorted(extra)}")
            if missing:
                continue
        if not SLUG.match(entry["id"]):
            out.append(f"{where}: id is not a slug")
        if entry["id"] in seen:
            out.append(f"{where}: id used twice")
        seen.add(entry["id"])
        for key in ("ingredient", "substitute", "changes", "safety", "notes"):
            if not text(entry[key]):
                out.append(f"{where}: {key} is empty (write \"None.\" if so)")
        for key in ("worksFor", "failsFor"):
            if not texts(entry[key]):
                out.append(f"{where}: {key} must be a list of words, not empty")
        if not entry["role"] or not set(entry["role"]) <= ROLES:
            out.append(f"{where}: role {entry['role']} is empty or not in the vocabulary")
        if entry["confidence"] not in CONFIDENCE:
            out.append(f"{where}: confidence '{entry['confidence']}'")
        if not entry["sources"]:
            out.append(f"{where}: cites no source")
        for src in entry["sources"]:
            cited.add(src.get("ref"))
            if src.get("ref") not in sources:
                out.append(f"{where}: cites unknown source '{src.get('ref')}'")
            if not text(src.get("says")):
                out.append(f"{where}: source '{src.get('ref')}' has no `says`")
        out += check_ratio(where, entry, doc.get("units") or {}, sources)
        out += check_effects(where, entry)
    for ref in sorted(set(sources) - cited):
        out.append(f"source {ref}: cited by no entry")
    return out


# --- Self-test ------------------------------------------------------------

def entry_of(doc, ident):
    return next(e for e in doc["entries"] if e["id"] == ident)


def edit(ident, fn):
    return lambda doc: fn(entry_of(doc, ident))


def put(*path_and_value):
    *path, last, value = path_and_value

    def go(entry):
        for key in path:
            entry = entry[key]
        entry[last] = value
    return go


# (what is broken, how, the words the finding must contain). The first two are
# the defects the second reading found, put back exactly as they shipped.
CASES = [
    ("the blend that removes gluten and says check the pack",
     edit("plain-flour-to-gluten-free-blend",
          put("allergenEffect", "removes", ["contains-gluten"])),
     "never in `removes`"),
    ("a check-label verdict with nothing to look for",
     edit("dry-breadcrumbs-to-bread", put("allergenEffect", "checkLabel", [])),
     "what to look for"),
    ("adds dairy but claims dairy free",
     edit("egg-to-yoghurt", put("dietEffect", "df", "holds")), "df must be 'breaks'"),
    ("adds dairy but claims vegan",
     edit("egg-to-yoghurt", put("dietEffect", "vg", "check-label")),
     "vg must be 'breaks'"),
    ("adds gluten but claims gluten free",
     edit("cornflour-to-plain-flour", put("dietEffect", "gf", "holds")),
     "gf must be 'breaks'"),
    ("a variant adds gluten under a flat gluten-free claim",
     edit("milk-to-plant-milk", put("dietEffect", "gf", "holds")),
     "a variant adds contains-gluten"),
    ("one allergen both removed and added",
     edit("egg-to-yoghurt", put("allergenEffect", "removes", ["contains-dairy"])),
     "both removed and added"),
    ("an allergen tag nobody defined",
     edit("egg-to-silken-tofu", put("allergenEffect", "adds", ["contains-soya"])),
     "allergen vocabulary"),
    ("vegan without vegetarian",
     edit("egg-to-banana", put("dietEffect", "v", "check-label")),
     "vegan holds but vegetarian"),
    ("vegan without dairy free",
     edit("egg-to-banana", put("dietEffect", "df", "check-label")),
     "vegan holds but dairy free"),
    ("a diet verdict outside the three",
     edit("egg-to-banana", put("dietEffect", "gf", "yes")), "dietEffect must give"),
    ("no source at all", edit("egg-to-banana", put("sources", [])), "cites no source"),
    ("a source that does not resolve",
     edit("egg-to-banana", lambda e: e["sources"][0].update(ref="nowhere")),
     "unknown source 'nowhere'"),
    ("a ratio where no source gave one",
     edit("caster-to-granulated",
          put("ratio", "use", [{"item": "sugar", "qty": 1, "unit": "cup"}])),
     "no ratio is offered"),
    ("a disagreement whose other figures were dropped",
     edit("sugar-to-honey", put("alternativeRatios", [])), "no other figure"),
    ("a quantity of nothing",
     edit("egg-to-banana", lambda e: e["ratio"]["use"][0].update(qty=0)),
     "no positive qty"),
    ("a unit the file does not define",
     edit("egg-to-banana", lambda e: e["ratio"]["use"][0].update(unit="glug")),
     "unit 'glug'"),
    ("an id used twice", edit("egg-to-chia", put("id", "egg-to-flax")), "used twice"),
    ("an empty safety line", edit("egg-to-banana", put("safety", " ")),
     "safety is empty"),
    ("a key that is not in the schema", edit("egg-to-banana", put("nots", "x")),
     "unknown ['nots']"),
    ("a key gone missing", edit("egg-to-banana", lambda e: e.pop("safety")),
     "missing ['safety']"),
    ("a source nobody cites",
     lambda d: d["sources"].update(orphan=dict(next(iter(d["sources"].values())))),
     "cited by no entry"),
    ("an empty table", lambda d: d.update(entries=[]), "broken file"),
]


def selftest(doc):
    """Break the real table one way at a time. Each break must be caught by the
    rule it targets, and the unbroken table must be clean, so a gate that
    refuses everything cannot pass either."""
    failures = []
    if check(doc):
        failures.append("the unbroken table is not clean")
    for name, breaker, wants in CASES:
        broken = copy.deepcopy(doc)
        breaker(broken)
        if broken == doc:
            failures.append(f"{name}: the break changed nothing (setup, not a catch)")
        elif not any(wants in p for p in check(broken)):
            failures.append(f"{name}: NOT caught (wanted “{wants}”, got {check(broken)[:2]})")
    total = len(CASES) + 1
    for f in failures:
        print(f"  ✗ {f}")
    print(f"{'✗' if failures else '✓'} substitutes gate: "
          f"{total - len(failures)}/{total} cases behave")
    return 1 if failures else 0


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--selftest", action="store_true",
                    help="break the table one way at a time; every break must be caught")
    args = ap.parse_args(argv)
    doc = json.loads(TABLE.read_text())
    if args.selftest:
        return selftest(doc)
    problems = check(doc)
    print(f"  scope: {len(doc.get('entries') or [])} substitute(s), "
          f"{len(doc.get('sources') or {})} source(s)")
    if problems:
        print(f"✗ check_substitutes: {len(problems)} problem(s).")
        for p in problems:
            print(f"  {p}")
        return 1
    print("✓ check_substitutes clean: every entry is sourced, and its allergen "
          "and diet halves agree. Whether they are TRUE takes a second reader.")
    return 0


if __name__ == "__main__":
    announce(ROOT)
    sys.exit(main())
