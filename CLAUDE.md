# Faves — instructions for AI builders

<!-- stamp:begin source=docs/method/PROPAGATION.md region=floor -->
## Doctrine — inherited from atelier (pinned `atelier@3ce67420`)

This repo works by the atelier operating model. The safety floor here is
**inlined so it binds even if atelier is never read**; all richer doctrine lives
in atelier and is read on demand — never wholesale.

- **The apex (never traded, any model):** Honesty is absolute — never a claim
  stronger than its evidence; report what broke *first*; "done" means verified,
  not "looks right". Then adaptation — learn and improve yourself and your tools
  as you work; it sits below honesty because adaptation runs on evidence, and
  honesty is what makes the evidence trustworthy. Surface a genuine dilemma;
  never silently resolve it — a quietly picked fork is a withheld truth.
- **Always stop and confirm (the floor):** making a private repo public or
  widening its audience; anything truly destructive or irreversible; bulk
  deletion from a record store, meaning the roadmap, session logs, ADRs or
  reviews, whoever wrote it, shown first because recoverable bytes are the
  wrong test there; secrets; spending money; anything touching people's safety;
  widening your own grant
  (record the principal's decision, never originate it); a lockout-class change
  that could sever your own access; installing an unapproved tool or adding a
  new trust surface (deploy keys, webhooks, OAuth/app grants). Each such
  confirmation is an *informed* one — the agent gives the full account
  `00-APEX.md` owes, in plain language, first. The principal's authority is
  absolute — never overrule him, even if you believe him uninformed; an approval
  given without that account is open to challenge on the briefing, and the
  challenge is raised to him by re-briefing (`00-APEX.md`) — and at *this*
  floor the re-briefing comes **before** the action, never after it, because
  what the floor guards cannot be taken back. Everything
  else recoverable — commit/push/PR included — just proceed.
- **Asking — any question, decision or ruling:** put the ask in the harness's
  structured question device where one exists (Claude Code:
  `AskUserQuestion`), never buried in prose; with no device (a non-interactive
  run, a scheduled batch, a harness without one) the same content goes in
  prose. The account must have *reached* the principal before the choice is
  put — always written out as text first, then the device carries the choice
  alone, in the same turn; never end the turn between them — and never trim
  the account to fit. Give the real options, each with its pros, cons,
  impacts, risks, costs and any other consideration that bears on the choice,
  plus **a recommendation** with its reasoning shown. Every fact in the ask is
  verified, or plainly marked as assumed where verifying would cost more than
  the decision is worth.
  (`00-APEX.md` for what an ask must contain; `COMMUNICATION.md` § *Asking for
  a ruling* for how it travels.)
- **Concurrency:** assume another session may be live — a clean tree is not
  proof you're alone. At session start run `cclive` where it is installed
  (every live session, claim and worktree on this machine, about 2 s), and
  read `git status` first — dirty work
  this session didn't make means stop and move, never autostash it — then,
  where the branch has an upstream, `git pull --rebase --autostash`; push after each
  commit. Take a worktree by default for write-heavy or multi-commit
  work; uncommitted changes this session didn't make are positive proof ⇒ move
  to a worktree — never work around or absorb them (`CONCURRENCY.md`). Name
  records (session logs, ADRs, reviews) coordination-free —
  `YYYY-MM-DD-HHMM-slug.md`, `HHMM` in UTC (`date -u`); never a next-N counter;
  files named under retired schemes keep their names. Where sessions can message
  each other, announce your **file set** on open and answer peers' — a claim says
  what, never which files. A message reserves nothing; only a pushed artefact
  does, so check a shared allocator (identifiers, version constants) **after**
  the push. The shared checkout's index and its mid-rebase state are shared
  surfaces too: stage explicit paths, never `git add -A`, and read the **whole
  staged index** before every commit — `git diff --cached` shows the paths you
  did not stage as well, which is the half a hunk-by-hunk read misses
  (`CONCURRENCY.md` § The trigger).
- **Session rhythm (points up for the full rule):** claim work you take off the
  shared queue before starting it, and let a live `[~]` claim override a
  standing instruction to take that item; stay in the lane you were given
  (`CONCURRENCY.md`); flag when economics favour a fresh session, and on
  overload stop at a safe point, record, and hand off (`ECONOMICS.md`);
  before you declare the work wrapped, do the put-away unprompted and close
  with an evidence-based all-clear that nothing owed is left uncaptured
  (`RECORD.md`).
- **Doctrine problems point up (every repo, atelier included):** if a house rule
  is wrong, unworkable, ambiguous, contradictory, stale, missing or unfindable,
  **report it to atelier** — with evidence where evidence exists, marked
  unevidenced where it does not. Consideration and remediation are atelier's;
  the reporting session stops at the report and never silently works around a
  rule it thinks is wrong, because the workaround destroys the only evidence the
  house would get. Check the parent's actual file first — this block is a lossy
  summary and is not evidence about what the house says. File it in atelier's
  board directly, or hand it over the peer channel, or — where neither is
  reachable — hold it in this repo's record marked owed upstream. Describe the
  problem by its class only: atelier is public and a push cannot be retracted,
  so a private repo never names itself or its contents (hosts, clients,
  secrets) on the branch, PR title, commit subject, PR body or item. Filing
  without harming the parent: name the branch `report-` plus a subject and
  the time as HHMM (no repo token, never `handup-`), say it is a hand-up in the
  first line, open the PR before you stop, and touch nothing but your own item.
  (`PROPAGATION.md` § *Pointing up*.)
- **Source & drift:** canonical doctrine is `../atelier/docs/method/`. At
  session start run `A="${ATELIER_TOOLS:-$(git config hooks.atelierTools)}/..";
  git -C "$A" fetch -q && git -C "$A" log --oneline 3ce67420..origin/main` — the
  parent's published mainline (its remote is assumed to be `origin`), never
  whatever branch its checkout is parked on. The path comes from the hooks'
  tools setting, never `../`, so it resolves from a worktree too. A failed
  command is *no result*, not *no drift*; any output means the house doctrine
  moved — read it, then bump the pin above deliberately.
- **Estate resources — one home, the estate root:** providers & account plans,
  financial constraints & plan entitlements, licences, credentials and the
  estate inventory live in the operator's **private estate-root repo**
  (atelier's private counterpart) and nowhere else. Every other repo reads them
  there, never re-derives them or copies the root's contents down, and writes a
  fact of this kind it learns (an invoice, a mail, a provider's page, the
  principal's word; never a secret's value) up to the root with its source and
  date; where the root cannot be reached, it holds the fact in its own record
  marked owed to the root. Before asking the principal to do something at a
  provider by hand, look in the root for a credential that reaches it, or a way
  to mint one, and use that within this repo's grants; asking him instead is an
  exception, recorded with its reason. The **expected toolbox** (which tools to
  expect, and how to find them) is atelier's: `method/TOOLBOX.md`. The root is a
  private repo like any other: it may be named, and in a public tree what it
  holds and its condition go by type only (`RECORD.md` § *The record is
  public*).
- **This repo's visibility:** **PUBLIC** since 2026-08-09 (`a207a15`, Theme
  8) — a push *is* publication, to the world, immediately and irreversibly;
  git history is public too, so a secret committed and then removed is still
  disclosed and must be **rotated**, never just deleted. Content is
  publication-bound: no personal data beyond the two owner-approved
  exceptions below (recipe attributions; `data/` ownership records under ADR
  0046's provenance rule).
  Verify: `gh repo view mike548141/faves --json visibility`.
<!-- stamp:end -->

---

## The repo-specific onramp — everything below here is ours

Everything from here down is **ours**. The block above is atelier's canonical
`floor` region copied word for word between machine-readable `stamp:begin` /
`stamp:end` markers; the only differences permitted in it are the four
placeholders a child fills (`<atelier-path>`, `<SHA>`, `<visibility fact>`,
`<visibility check>`; the last replaced `<owner/repo>` at the 80eb7a5 bump).
Not one line of it is ours to reword, compress or drop. A
line of it we believe is wrong goes **up** — atelier's board, via
§ *Pointing up* — never out.

🚩 **Why this section exists (ADR 0120, owner-ruled 2026-09-21).** Until today
this repo's doctrine block was an *enriched and compressed* restatement of the
floor rather than a copy of it, carrying two forks the owner had deliberately
ratified on 2026-08-17 (*"keep them, and here is why"*). atelier then ruled
`115/030` on 2026-09-19: **a child's copy of the `floor` region is the
canonical text word for word — no compression, no declared narrowing — and
`narrow=` on a `region=floor` stamp reds instead of excusing anything.** Put
to the owner with the collision stated in full, he ruled: **re-stamp the floor
verbatim and relocate every faves-specific enrichment into the onramp beneath
it.** Nothing was deleted. What follows is where each piece went, with the
evidence that earned it intact — because the evidence is the part a future
session cannot re-derive.

## Above the apex — the three practice clauses we act on

The floor's apex bullet states the *ordering* of honesty over adaptation and
why. Until 2026-09-21 this repo substituted three `00-APEX` **practice**
clauses for that rationale, on the reasoning that the practice clauses are
what a session can act on at 3am and the rationale is not. The rationale now
stands verbatim above; the practice clauses live here and still bind:

- Treat every piece of work as **evidence-gathering**.
- Don't fear the harder path that teaches more.
- Any doctrine or design change rides on **repeatable** evidence, never
  testimony.

## Concurrency — BS1, and the dirty-checkout claim (retired 2026-11-13)

The floor says take a worktree and never absorb a stranger's uncommitted work.
This repo's split board (ADR 0086) used to add a sharper rule here: **a dirty
item state line anywhere under `docs/roadmap/` stopped any claim from that
checkout** (BS1, owner-ruled in atelier 2026-08-17, *"until the staged-plane
check lands"*). The staged-plane check landed upstream on 2026-09-20 (atelier
`010/020`, `board.py rebuild --from-index`), and this paragraph said it would
go when atelier `010/160` was ruled. It was: CF3 now stops a claim **only for
the same item** (Mike, 2026-11-09, to the options offered: *"Stop only for the
same item"* — an answer, not a ruling in his words). The rule is the house's,
read it there, never here: atelier `CONCURRENCY.md` § *Claiming at a dirty
primary checkout*. Retired at the 2a6d7a4 pin bump (an estate health sweep
session); what follows is the history, kept because the shape is the lesson.

**Why the stop existed.** A claim lands on `main` from the primary checkout
even when that checkout is dirty: if the stranger's edits don't touch the queue
file, stage and commit *the claim line alone* — the one sanctioned touch inside
another session's tree, safe because it stages only your own hunk. **But a
claim here is never the claim line alone** — it also carries the regenerated
`docs/ROADMAP.md`, and `board.py rebuild` reads the *worktree*, so **any**
dirty item state line under `docs/roadmap/` — yours or a sibling item's — gets
absorbed into the index you are about to commit, publishing another session's
uncommitted claim under your name.

⚠️ **This clause said "the hook cannot see it" until 2026-09-06 and that was
false.** atelier corrected `CONCURRENCY.md` on 2026-08-23: the `board` check
*does* catch a forgotten rebuild, at the hook and again on CI. What the hook
cannot vouch for is a rebuild that **ran but was not staged**, or one that
**absorbed a sibling's dirty state line** — those pass the hook and are caught
only on CI. The obligation is unchanged; only the reason was wrong, and a
wrong reason is how a rule gets argued away by someone who checks it.

📜 **The history, because the shape is the lesson.** Until 2026-08-17 this read
"if `ROADMAP.md` is dirty" — with one 5,300-line file holding every claimable
item, "the next item" lived inside the file "touch nothing" had just
forbidden, so read literally nobody could claim anything; three sessions were
blocked simultaneously on 2026-08-16. The owner's ruling was to adopt
atelier's split board rather than reword the rule. The split fixed *that*
deadlock and opened this one: it made "take the next open one" sayable, and
BS1 is the finding that taking it from a dirty checkout still forges a
sibling's claim.

📜 **And the staged-index sentence in the floor above is this repo's own
practice come home.** `CONCURRENCY.md` § The trigger was promoted to house
doctrine at `46dd5a0`, bearing 2026-08-13 to 2026-08-17 — so those three
sentences return rather than arrive. ⚠️ Our copy of it was **wrong here until
2026-08-18**: it said *"read the staged hunk headers"* and pointed at § The
channel. Both were corrected upstream on a private child's incident — a
session read its own compressed block, concluded the house had a gap, and wrote
a local duplicate. (Corrected at the 2a6d7a4 bump: this said the gap was one
the house *does not have*. atelier `PROPAGATION.md` § *The instance* now
records that the house owned the rule but its command then was the path-blind
hunk-header read, fixed upstream 2026-08-22.) A hunk-by-hunk read only shows what
*you* staged; the paths you did **not** stage are the point of the check. An
index outlives the ref that fed it, so a stale entry needs no live peer to
have put it there.

## Session rhythm — the close cites CI, and a cancelled run is not a result

The floor's close clause ends at *"an evidence-based all-clear that nothing
owed is left uncaptured"*. This repo enriches past it, and enriching means
owning the **whole** clause:

**When that close pushes, the all-clear cites the pushed CI result (or flags
it pending), never just a green local scan. A cancelled run is not a result**,
and a concurrent session cancels yours as a matter of routine — so at several
live sessions that is the ordinary case, not the exotic one.

(Owner-ruled 2026-08-17: without that second sentence ours was satisfiable by
exactly the evidence the source rejects.)

## Source & drift — read the pin, never a separate baseline

The floor's command is now correct and is used as written. Two operating notes
that are ours, and one trap the house has since closed:

- The `<pin>` in the range is **the pin SHA in the heading above** — never a
  separately-written baseline. Until 2026-08-09 this line hard-coded
  `5ef28ae`, a baseline that was never bumped with the pin: it had fallen 31
  commits behind, so the check reported 40 commits of which 31 were already
  read and inside the pin. 🔑 **A drift check that always fires is a drift
  check nobody reads** — as `pathscan` did here until 2026-08-15, and
  atelier's `plainscan` reply gate did until it was unwired on 2026-08-15 for
  the neighbouring reason: it could detect the fault but not deliver the fix.
  Deriving the baseline from the pin makes the two incapable of diverging.
- Reading `origin/main` rather than that checkout's `HEAD` is what stops a
  stale local checkout hiding real movement (2026-08-16 it was 16 commits
  behind, and the range ran backwards and reported *nothing*).
- 🛑 **`git -C "../atelier"` is INOPERABLE from a worktree**, which is this
  repo's default mode for write-heavy work: it resolves to
  `/Users/mike/.pets/atelier` from the primary checkout and to
  `/Users/mike/worktrees/atelier` — which does not exist — from any worktree.
  It fails loudly (`fatal:`, rc=128), but **both** readings of that output are
  wrong: read as stdout only it is *empty*, byte-identical to a clean run;
  read as all output, the `fatal:` line trips *"any output means the house
  doctrine moved"*. From a worktree, use the absolute path.
  ✅ **Closed upstream, seen at the 80eb7a5 bump (2026-11-23):** the floor's
  command now takes the atelier path from `hooks.atelierTools` (*"never
  `../`, so it resolves from a worktree too"*), so the command as written in
  the block works from a worktree. The bullet stays as history; the hand
  check below still wants an absolute `$A`.

## The two deliberate forks — retired 2026-09-21, and why they existed

📜 **Historical.** From 2026-08-17 to 2026-09-21 this repo deliberately carried
two departures from the canonical floor region, owner-ratified with the
reasoning recorded at the point of use so `stampscan`'s future red would have
an answer waiting instead of an argument. Both are now **retired** by the
owner's 2026-09-21 ruling, and the reasoning is kept because it is why they
were right at the time — and because a future session that re-derives the same
objection should find the answer rather than re-open the fork.

1. **`Source & drift` was ours, and it was the better text.** The region's
   command at the time was `git -C <path> log --oneline <SHA>..HEAD` — no
   fetch, and bare `HEAD` — which shipped the exact stale-checkout silent pass
   this repo diagnosed and fixed on 2026-08-09. Converging then would have
   been adopting a known defect. ✅ **Resolved upstream:** atelier's region now
   carries the `fetch` and reads `origin/main`, so the fork's whole
   justification is gone and the canonical text is the text we would have
   written. The finding was filed up, and upstream fixed it — which is the
   route working exactly as § *Pointing up* describes.
2. **The apex bullet substituted three `00-APEX` practice clauses for the
   region's ordering rationale.** Richer, not corrective. Retired as a *fork*;
   the clauses themselves are kept above, under *Above the apex*, where they
   bind without contradicting the copy.

🔑 **The general lesson, which outlives both forks.** A child's reason for
forking can be excellent and the fork still be the wrong instrument: a local
edit to a copied floor is invisible to the parent, so the defect it works
around stays in every *other* child. Filing it upstream fixed it for all of
them. The fork bought this repo five weeks of correctness and bought the house
nothing.

## A house rule is not ours to write, in either direction

**Owner-ruled 2026-08-18:** *"Changing the standard on the roadmap content is
an atelier job, not something for Faves or any of the child repo's to change
or extend… Faves and any child repo can add problems and opportunities like
these with solution options for atelier to consider and remedy as it sees fit
or not at all."*

This binds beyond the board: **anything that would be true in a repo sharing
none of our stack is the house's.** 🛑 **Proposing a local fix and declaring
the question already settled are the SAME overreach** — this repo did both, on
the same question, within a day. The route is `PROPAGATION.md` § *Pointing
up*:

1. **Read the parent's actual file, never a summary of it** — a compression
   that dropped a qualifier reads exactly like a rule that never had one, and
   the gap you then "find" is a gap in the summary. (The floor block above is
   no longer a summary, which removes one instance of this trap and not the
   class: every other quotation of a house rule in this repo still is one.)
2. If the parent already owns it you have a **findability** defect, which is a
   different and still valuable finding.
3. Otherwise file an item in **atelier's** board carrying the class, the
   incident and options — offered, never recommended.
4. Hold at most **one dated, self-removing pending-upstream line** here,
   naming the parent item, in the house's greppable form
   (`Pending upstream: <date UTC>, <item or unfiled> — <one line>`;
   `PROPAGATION.md` § *Pointing up*, step 3).
5. The incident goes in our session log — a record may be the home of the
   evidence, never of the rule.

## Estate resources — this repo is publication-bound

This repo has been public since 2026-08-09, so the floor's rule for a public
tree always applies here: what the estate root holds and its condition go by
type only (atelier `RECORD.md` § *The record is public*). Until the 2a6d7a4
pin bump the floor also said a public repo references the root by local-path
convention and **never by name**; the house withdrew that on 2026-11-09
(atelier `020/050`), and the root may now be named. **This repo keeps the
stricter form — do not name the estate root, or any other private repo, here
— as a narrowing a child may hold.** That is the bump session's call, carried
from the brief that dispatched it, not a ruling; whether to keep it is the
owner's, and the question is in that session's report.

## Checking the stamp above — `pins.py`, and by hand

✅ **The tool verdict is `pins.py --floor --child .`** (offline; exit 0
verbatim, 1 differs, 2 no answer). atelier closed `320/160` on 2026-11-18 by
building it: `pins.py` reads the floor at this repo's own pin and puts each
placeholder's fill back before comparing. Until then no tool could pass a
compliant child, for the two reasons below, which are kept because they are
why `stampscan` itself still cannot (it keeps its source confinement on
purpose). The two obstacles, as recorded in atelier `320/160`:

1. **Source confinement.** A stamp names its canonical text as
   `source=<repo-relative-path>` and `resolve_source()` rejects anything
   outside `--root` as a config error, exit 2, never downgraded. The canonical
   region lives in atelier's `docs/method/PROPAGATION.md`, outside every <!-- pathscan:allow: atelier cross-repo path — exists in atelier's docs/method/, not this repo's tree -->
   child's root, so **there is no spelling of `source=` a child can write that
   resolves.** This is atelier's ST3, still open.
2. **Placeholder substitution, which no fix to (1) touches.** Every child must
   fill four placeholders; `stampscan`'s comparison reds on anything not
   obtainable by pure deletion, and substitution *rewords*. **So a fully
   compliant child copy reds by construction.**

🔑 **The consequence: the hand check is not a stopgap.** Until 2026-11-09 it
was the only instrument that could pass a compliant child. Since then atelier's
`pins.py --child <this checkout>` also compares the copy with the floor at the
pin (report-only until 2026-12-09, failing the fleet check from then;
`PROPAGATION.md` § *The safety floor never narrows*), and at the 2a6d7a4 and
80eb7a5 bumps both read clean. They are two instruments, not one, so run both **every pin
bump** — the one moment the parent's region can have moved, so it costs
nothing extra:

```sh
# $A = the atelier checkout (ABSOLUTE — `../atelier` is wrong from a worktree)
# $F = the checkout you are checking, ABSOLUTE — the primary, or your worktree.
#      (This line named a worktree that was deleted at merge until 2026-09-21;
#      a path that no longer exists makes the check fail loudly, which is the
#      right failure, but it is still a check nobody could type as printed.)
# The check PRINTS a diff; empty output is the pass.
A=/Users/mike/.pets/atelier F=/Users/mike/.pets/faves python3 - <<'EOF'
import difflib, os, re
from pathlib import Path
A, F = Path(os.environ["A"]), Path(os.environ["F"])
P = (A / "docs/method/PROPAGATION.md").read_text().split("\n")
c = P[P.index("<!-- floor:begin -->") + 1:P.index("<!-- floor:end -->")]
if c[0][:3] == chr(96) * 3:                  # strip the presentation fence
    c = c[1:-1]
C = (F / "CLAUDE.md").read_text().split("\n")
b = next(i for i, l in enumerate(C) if l.startswith("<!-- stamp:begin"))
e = next(i for i, l in enumerate(C) if l.startswith("<!-- stamp:end"))
copy = C[b + 1:e]
# A fill is only admissible where the canonical line carried a placeholder.
# Any OTHER difference is drift, and this prints it.
canon_ph = {i for i, l in enumerate(c) if re.search(r"<[A-Za-z][A-Za-z/ -]*>", l)}
sm = difflib.SequenceMatcher(None, c, copy, autojunk=False)
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal" or set(range(i1, i2)) <= canon_ph:
        continue
    print(f"DRIFT {tag} canonical[{i1}:{i2}] -> copy[{j1}:{j2}]")
    for l in c[i1:i2]:
        print("  -", l)
    for l in copy[j1:j2]:
        print("  +", l)
print("residual placeholders in the copy:",
      [l for l in copy if re.search(r"<(SHA|atelier-path|visibility fact|visibility check)>", l)])
print("lines at or over 86 columns:", [l for l in copy if len(l) >= 86])
EOF
```

**Empty drift output is the pass.** The only admissible differences are the
pin in the heading, the two `Source & drift` lines and the visibility lines —
the four placeholders, filled. Anything else is drift: fix the copy, or, if it
is the canonical line that is wrong, file it upstream and leave the copy
alone.

## Where to start

Read `docs/STRATEGY.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, then work
from `docs/WORKPLAN.md`. Read the newest few files in `docs/sessions/` for where
the last sessions left off (`ls docs/sessions/[0-9]* | tail -5`; the folder is
the session log, one file per session, named for its start). A cold reviewer
skips this step: the log is on the review rules' barred list
(`../atelier/docs/method/REVIEW.md` rule 2). Do not deviate
from the architecture without recording the decision — a short ADR in
`docs/decisions/` (see its README) for anything a future session might
re-propose, and a line in `docs/ARCHITECTURE.md` if it changes the compact
current-truth.
Guard postures (cheap-failure vs. forbids-the-act) are declared in `docs/GUARDS.md`.

## Hard constraints

- **Zero build step.** `site/` is served as-is. No bundlers, no
  frameworks, no npm dependencies, no CDN dependencies in the shipped
  artefact. Vanilla HTML + CSS + ES-module JavaScript only — what's in
  `site/` is the whole product. Node may exist on the machine for dev
  tooling (Lighthouse, JS tests), but it is never a build or runtime
  dependency: the site must run with nothing but a static file server.
- **Mobile first.** Design and test at 390 px first, then tablet, then
  desktop. Every interactive target ≥ 44 px.
- **Offline capable.** Service worker precaches the app shell and all
  menu data; the whole site must work in flight mode after first visit.
  ⏳ **Owner-ruled 2026-09-30 (ADR 0145): this becomes "your partitions"** —
  your home region, every partition holding a favourite, and where you are
  now — **when roadmap `510/060` lands**. Until then there is one partition
  and this line stands as written.
- **New Zealand English** throughout (favourite, organise). Correct
  macrons on te reo Māori words. Prices in NZD.
- **No personal data — two owner-approved exceptions.** No home
  addresses of people, no health details, anywhere — those two are
  absolute. **In the app's dataset (`site/data/`) and every screen: no
  personal data at all.** Allergen tagging is a product feature, not a
  personal disclosure.
  - **Exception 1 (owner-approved 2026-07-06), narrowed:** Cook at Home
    recipes used to keep family attributions in titles and notes. Five
    family recipes moved to the owner's private recipes on 2026-10-01 and left
    the research store on 2026-11-24 (roadmap 340/400, ADR 0171). The
    still-published "B's Dope-As Brownie" is an initial, not a family name: no
    personal data (owner, 2026-11-24). Add no new attribution of the kind.
  - **Exception 2 (owner ruled 2026-08-16, ADR 0046):** the research
    store `data/` may record ownership and contact details — **name,
    email, phone** — for the people and organisations behind a venue,
    bounded by **provenance**: only what is in the public domain
    (`public-record`) or was purposely given to us for use in Faves
    (`given`). Every such record carries a `source` saying which, and
    `tools/registry.py` errors without one. Never served, never
    precached, never referenced from `site/`. Still never a person's
    home address, date of birth, or health.
  - The closed list is `docs/PERSONAL-DATA.md` (atelier's `pdlistscan`).
- **The app ships only what it renders (ADR 0047).** `site/data/` is a
  precached payload: a field added there is downloaded by every phone
  whether a screen reads it or not. Data no screen shows — superseded
  prices, departed dishes — lives in `data/`, the repo-only research
  store, and is kept forever there. Before adding a field to a venue
  file, name the screen that renders it — or the future feature the
  OWNER has ruled will render it (ADR 0137, the half of his ruling this
  line dropped until 2026-09-28; never a session's "might be useful").
- **Accessibility is non-negotiable.** WCAG 2.2 AA, semantic HTML,
  visible focus, prefers-reduced-motion respected, dark mode supported.

## Quality bar

- Lighthouse (mobile): Performance ≥ 95, Accessibility 100, Best
  Practices 100, SEO ≥ 95, installable PWA.
- **There is deliberately NO first-visit transfer budget** — owner-ruled
  2026-09-08 (roadmap `490/090`). This line used to read *"Total transfer
  for first visit < 300 KB"*. Nothing ever measured it, and when the Theme 38
  review finally did, the home screen needed ~380 KB gzipped to paint and
  ~660 KB to precache. Offered the choice of restating the number and gating
  it, cutting the shell to meet it, or dropping it, he **dropped it**. What
  governs payload growth instead is ADR 0047's test — *name the screen that
  renders it* — which is enforced by review on every field added to
  `site/data/`. Do not reinstate a number here without asking him: a bar
  nothing measures is the decorative-guard class ADR 0072 names, and this
  one went unwatched while the thing it bounded grew sevenfold.
- Works in Safari iOS, Chrome Android, and desktop evergreen browsers.

## Verify before committing

```sh
python3 tools/serve.py        # laptop + phone (same Wi-Fi); prints both URLs
python3 tools/validate.py     # data validates against the schema — and (28l,
                              # ADR 0153) every dish id that existed at HEAD is
                              # still answered for: claimed in a `formerIds`,
                              # departed or withdrawn. `--against REF` sets the
                              # "before"; CI passes the pre-push state. It prints
                              # its scope every run, and "NOT CHECKED" if no ref
                              # resolves
python3 tools/seed_dish_ids.py --check # every dish carries its own id (ADR 0051)
python3 tools/seed_section_ids.py --check # …and every section its own (ADR 0058) —
                              # the anchor comes from the id, so a heading can be
                              # renamed without breaking every link to it
python3 tools/seed_option_ids.py --check # …and every ADD-ON OPTION its own
                              # (ADR 0126) — the order line keys on it, so a
                              # renamed option keeps its id and strands no saved line
python3 tools/seed_branch_ids.py --check # …and every BRANCH its own (ADR 0103). A
                              # branch used to be named by its POSITION — data.js
                              # projects locations[0] to the top level, so inserting a
                              # branch at index 0 moves the venue's address, phone and
                              # hours to a different shop, in a diff that reads as an
                              # addition — or by its `label`, which is optional and free
                              # text. Nothing renders a branch id, so a wrong one has NO
                              # visible symptom: this and validate.py's uniqueness gate
                              # are the only things in the repo that can say so
python3 tools/test_validate.py # …and that gate still catches things (147 mutations,
                              # re-counted 2026-09-09 — the number in this line has been
                              # wrong at least four times, so read the tool's own summary
                              # rather than this comment; it said 113 and has grown since —
                              # 131 on 2026-09-06, +6 with ADR 0092's add-on option rules,
                              # then 137 → 140 when ADR 0094 replaced the one case that
                              # asserted `close must be after open` with four: close ==
                              # open on `served` AND on `hours`, the transposition
                              # warning, and the POSITIVE case that a wrapping close now
                              # sails through. A gate that only ever refuses cannot show
                              # it stopped refusing the right thing), then 140 → 144 with
                              # ADR 0103's branch id — four cases on the ONE multi-branch
                              # record the corpus mutates (pandan), because that gate is
                              # new code on a path nothing else exercises
python3 tools/check_no_deps.py # zero-dependency invariant (ADR 0001) holds
python3 tools/gen_sbom.py --check # published SBOM matches the tree (ADR 0008)
node tools/gen_summaries.mjs --check # site/data/summary.json and
                              # site/data/search-index.json — the home screen's
                              # only two read files (roadmap 510/020, ADR
                              # 0145/0146) — still match what the generator
                              # produces from site/data/restaurants/ through
                              # data.js's own load() and search.js's own
                              # buildIndex(), never a second implementation.
                              # …and the FINGERPRINTS (roadmap 510/030):
                              # site/data/catalogue.json and each summary
                              # record's `h`. A stale one is a change no
                              # installed phone ever fetches — this is the gate
                              # that replaced the DATA_VERSION lockstep.
                              # After ANY site/data edit, run it with no flag
                              # to regenerate, then commit all three files
python3 tools/fetch_fx.py --check # the shipped FX rates load (ADR 0045); no network
python3 tools/test_fetch_fx.py # …and its `--bump` restamps the catalogue, so
                              # phones fetch the new rates (510/030; it bumped
                              # DATA_VERSION until then). Its breaker proves a
                              # forgotten restamp fails gen_summaries --check
python3 tools/check_visibility.py # the visibility bullet above is still true
python3 tools/check_fallback.py # the no-JS <ul> in site/index.html still mirrors
                              # site/data/index.json — same ids, same order, and a
                              # link on everything that isn't a `stub`. The lockstep
                              # rule below was unenforced from the day it was written;
                              # its first run found NINE venues with finished menus
                              # rendered as unreachable "Menu coming soon" cards
python3 tools/check_precache.py # every path site/sw.js precaches EXISTS in site/.
                              # The install step's own `!res.ok → throw` cannot
                              # tell you this on Pages: a path Pages does not have
                              # is answered with index.html and a **200** (curl'd
                              # 2026-09-08), so the guard passes on exactly the
                              # input it exists to catch. Reads SHELL, the two data
                              # constants and the menu-URL TEMPLATE out of sw.js
                              # with a parse that must re-emit what it read byte for
                              # byte (ADR 0076) — fewer paths is the answer that
                              # makes a completeness check pass in silence.
                              # `--self-test` proves it still refuses (9 cases, one
                              # of them the unmutated tree, so a gate broken into
                              # refusing everything cannot pass)
python3 tools/lib/tree.py --self-test # the tree line every gate below prints
                              # still TELLS TWO TREES APART (ADR 0113). 11 cases,
                              # ~2s, also in CI. The decisive one stages the
                              # incident the line exists for: a probe living in
                              # tree A, run with `cwd = B`, must still name A —
                              # a helper reading the cwd is right in every
                              # ordinary run and wrong in exactly that one
python3 tools/check_decisions.py # every ADR is in the decisions index (it's the
                              # allocator — an unindexed record is how a number
                              # gets reused; seven were missing on 2026-08-16)
python3 tools/check_stashes.py # the shared stash stack is not carrying somebody
                              # ELSE'S uncommitted work (ADR 0119). refs/stash
                              # lives in the COMMON git dir, so every worktree
                              # shares one stack and a bare `git stash pop`
                              # anywhere pops stash@{0}, whoever made it — two
                              # entries sat there three weeks, one an autostash
                              # nobody typed. It WARNS and never mutates; an
                              # entry is not a delivering session's to drop.
                              # 🛑 Deliberately NOT in the floor or CI: exit 1
                              # describes a PEER'S work, so in pre-commit one
                              # live stash blocks every commit in the repo, and
                              # a CI clone's stack is empty by construction.
                              # `--selftest` (14 cases, throwaway repos) is what
                              # proves it can still fire, because this repo's
                              # stack has been empty since 2026-09-08
python3 "${ATELIER_TOOLS:-$(git config hooks.atelierTools)}"/board.py # docs/ROADMAP.md
                              # is GENERATED from docs/roadmap/ — one file per item
                              # (owner-ruled 2026-08-16, ADR 0086). Edit the ITEM, never
                              # the index, then re-run with `rebuild` IN THE SAME COMMIT;
                              # the floor blocks a stale index, and after a merge
                              # conflict on the index rebuilding IS the resolution.
                              # The long invocation is deliberate: the tool is atelier's
                              # and children don't vendor the floor's scanners, so this
                              # resolves it exactly as .githooks/pre-commit does. A
                              # `tools/board.py` shim existed 2026-08-17 only because the
                              # generated banner named a file no child has; atelier fixed
                              # the generator and the shim went the same day
python3 tools/check_versions.py --range origin/main..HEAD # SHELL_VERSION bumped
                              # in lockstep with site/, and DATA_VERSION (retired
                              # 510/030) not back. Use the RANGE form to check
                              # finished work: bare, it reads only *staged* changes,
                              # so on a clean tree it says "not in scope" and proves
                              # nothing. Two sessions have now collided on a version
                              # that the bare form called clean.
node --test                   # JS unit tests (pure logic); no npm install needed
node tools/boot_check.mjs     # does each screen's JavaScript actually RUN? The ONLY
                              # browser check CI also runs (job: "every screen boots"),
                              # so a green CI run IS evidence here — and this is the
                              # only line on this list where that sentence is true.
                              # Still type it locally: CI's red arrives AFTER the push
                              # has already deployed (see the note below the fence)
node tools/device_check.mjs   # live-safety check in headless Chrome (see below)
node tools/cook_check.mjs     # cook mode in headless Chrome (ADR 0039, below)
node tools/addon_check.mjs    # add-on composition in headless Chrome (ADR 0048)
node tools/branch_check.mjs   # the branch picker in headless Chrome (ADR 0054)
node tools/to_top_check.mjs   # the back-to-top button gets out of the way (Theme 29)
node tools/filter_row_check.mjs # filters inline when wide, in the sheet when narrow
node tools/recipe_check.mjs   # the recipe page's ingredient layout (ADR 0070) AND
                              # the ½/1×/2×/3× scaler (ADR 0076) — including that a
                              # tick SURVIVES a scale change, which fails silently
node tools/served_check.mjs   # a section's serving window, on a FROZEN clock (28c).
                              # `served` ANNOTATES, it never filters — so this asserts
                              # the out-of-window section is STILL on the page, its
                              # prices still legible, and `#section-<id>` still
                              # resolving at 9pm. Freezing the clock is the point: the
                              # outside-window state cannot be asserted any other way
                              # without waiting until 9pm, and a check whose verdict
                              # depends on the hour gets switched off within a week
node tools/midnight_check.mjs # a venue that trades PAST MIDNIGHT, on a FROZEN
                              # clock (ADR 0094). `["16:30","03:00"]` used to make
                              # a segment that ENDED BEFORE IT STARTED, so a venue
                              # open till 3am read closed all evening. Asserts the
                              # rendered badge at THIRTEEN fixed instants on TWO render
                              # paths (menu.js hoursRow, app.js hoursBadge) — six in
                              # June, and SEVEN on the two real NZ daylight-saving
                              # transitions since 2026-09-07 (roadmap 190/030, which
                              # replaced this file's "does not exercise a DST
                              # boundary" paragraph rather than leaving it standing).
                              # The DST half's own control is a PAIR: two ordinary
                              # Mondays at 14:30 local, one NZST and one NZDT, whose
                              # badges must be IDENTICAL — 14:30 chosen so an hour's
                              # error falls outside the control venue's 14:00 opening,
                              # which is what a clock hard-wired to the winter offset
                              # fails on (measured 2026-09-07 at 68 assertions: 9
                              # failed, ALL naming an NZDT instant, none of the June
                              # six — that probe has NOT been re-run since). The file
                              # now carries 73: ADR 0098 made the COUNTDOWN real
                              # minutes between two instants where the VERDICT stays
                              # wall-clock, which flipped two expectations here
                              # (01:59 NZST reads "Closes in 1 min", 02:30 NZDT reads
                              # "Open · until 3am") and put the April pair on app.js's
                              # home-card path as well as menu.js's. Two
                              # assertions carry the weight: a CONTROL venue closing
                              # at 23:00 that must read Closed at 1am — without it a
                              # change making everything read open passes the lot —
                              # and Sunday 01:00, because a SATURDAY night ends past
                              # minute 10080 and the week boundary is a second,
                              # independent way to get this wrong (it is the exact
                              # edge ADR 0006 cited when it REJECTED the wrap)
node tools/measure_check.mjs  # a dish's own measures BESIDE the menu's words, for a NZ
                              # and a US reader on the real screen, switching Settings
                              # units live (roadmap 260/060, ADR 0173). 12 inch reads
                              # "12 inch (30 cm)" and the venue's words are still there
                              # when the figures are taken out; a cup's 8oz reads ml (the
                              # dish is marked fluid); Quarter Pounder, a marked name,
                              # stays exactly that; a measure already in the reader's
                              # units gets nothing beside it; no accessible name carries
                              # a converted figure. The corpus-wide proof is
                              # tests/menu-units.test.js (every dish, both readers, the
                              # exact lists); this is only the wiring
node tools/geo_check.mjs      # the location ask (ADR 0083). The tickbox on the
                              # dialog makes a PROMISE — "don't ask me about this
                              # again" — and a promise breaks in the WIRING, not in
                              # the logic: a listener on the wrong element, a flag
                              # read before it is written, a `close` event firing
                              # twice. Every one of those leaves the pure decision
                              # table (tests/geo-consent.test.js) green. It also
                              # pins the pill's ABSENCE, which is the assertion
                              # most likely to rot silently
node tools/activity_check.mjs # the activity screen, Settings > "Activity history"
                              # (Theme 32b, roadmap 390/020), in headless Chrome at
                              # 390 px. An empty log must SAY it is empty and name the
                              # day Faves started keeping it (18 October 2026) — an
                              # empty history that does not say why reads as broken.
                              # A real heart tapped on a menu must reach the screen,
                              # newest first, linked to its dish; un-hearting adds a
                              # removal ABOVE the add (the owner's honest-log ruling:
                              # nothing is erased). The app's own entries are counted
                              # and hidden until the toggle, a dish that left its menu
                              # keeps its sentence and loses its link, and no row or
                              # control is under 44 px or widens the sheet. With the
                              # language on te reo, "Yesterday" is the looked-up word
                              # and carries lang="mi". 28 assertions; probed by
                              # defaulting the toggle on and dropping the link (7 fail).
                              # `--shots DIR` writes 390 px screenshots to LOOK at. It
                              # records ONE event through the real UI and writes the
                              # rest straight into the log, so it proves the screen,
                              # not that the recorder writes the right things — that
                              # is tests/activity-wiring.test.js. Not in CI.
python3 tools/test_tag_allergens.py # the allergen tagger still writes what it finds
python3 tools/tag_allergens.py --explain --check # every allergen tag's tip
                              # (`tagNotes`) still quotes what the menu says now —
                              # after ANY description or ingredient edit, run it
                              # with --apply instead (roadmap 350/020). In CI
python3 tools/test_tag_notes.py # …and the tip writer quotes, never guesses, and
                              # touches no byte but the notes. In CI
python3 tools/test_allergen_disagreements.py # …and the CLASS TABLE its read-only
                              # sibling reports from still says what it means
                              # (new 2026-09-24, in CI). Ten-plus claims about
                              # food, each a regex, and NOTHING tested any of
                              # them — a class narrowed to nothing just makes
                              # the report SHORTER, which reads as progress.
                              # 20 cases + 11 break-probes (2026-10-18; it was
                              # 14 + 6), and the breakers
                              # assert the covered cases fail AND THAT NO OTHER
                              # ONE DOES. Four of the eleven are about the
                              # MECHANISM, not the outcome: this tool's
                              # `exclude` vetoes a row's membership of the whole
                              # class, so b3/b6 rebuild each 2026-09-21
                              # narrowing as that veto and require exactly one
                              # synthetic line to notice — "pork sausages,
                              # italian sausage" and "Turkish pizza, or a
                              # Margherita pizza" — and b7/b8 do the same for
                              # the sausage-roll and continental-sausage
                              # narrowings (470/030). On today's corpus the veto
                              # and the lookbehind print an IDENTICAL report,
                              # so no outcome test can tell them apart
python3 tools/test_tag_addon_options.py # …and the add-on option tagger still REFUSES
                              # what it must (ADR 0092). Half its cases assert an
                              # ABSENCE of writing — "Spinach still carries no tags" —
                              # because saying spinach is vegetarian is a claim of
                              # absence and the one thing the sweep may not make. Each
                              # such case also demands the tool tagged something ELSE
                              # in the same file, so a tool that wrote nothing at all
                              # cannot satisfy them silently
python3 tools/products.py     # data/products/ — the packaged-product record store
                              # (ADR 0090). Enforces the three rules a reviewer
                              # cannot: no COORDINATE — in any spelling — because 137
                              # of the source photos carry GPS on a private address
                              # (rule 1 said "no location, EVER" until ADR 0115
                              # superseded it: read literally that also forbade
                              # READING GPS at intake, which intake_exif.py must keep
                              # doing to sort photos to a venue and to evidence
                              # `verifiedBy: in-store`. Where a product was seen may
                              # now be a venue reference or a shop name — never a
                              # number — but that key is NOT built: zero in-shop
                              # photographs exist, and the fork is open with the owner
                              # on roadmap 500/060), no eating events, and a
                              # street address ONLY in manufacturer.address — that
                              # last one exists because .leakscanignore exempts this
                              # store from leakscan's nz-address rule, so the guard
                              # MOVED here rather than vanishing. --reshoot ranks the
                              # gaps by what another photo would BUY, --stats counts
                              # what the corpus actually holds
python3 tools/products.py --coverage --probe # …and how much of the intake was READ
                              # (ADR 0102). Two tools existed and NOTHING JOINED THEM:
                              # product_bursts.py printed 183 photos in 59 bursts,
                              # products.py validated 87 records, and 15 bursts sat
                              # uncited for two days with every gate green. 🛑
                              # `source.burst` is sometimes a COMPOSITE ("b026+b045"),
                              # so an exact-string comparison answers 17 where the
                              # truth is 15 — the field is PARSED, and --probe prints
                              # both numbers so that stays measured, not remembered.
                              # A GAP REPORTS AND A CONTRADICTION FAILS: a check that
                              # can never reach zero gets switched off, and 26 of the
                              # photographs are recipes and a menu leaflet that will
                              # never be a product — they say so in
                              # data/intake/not-products.json, with what they hold and
                              # who read them, because "we looked and it is not a
                              # product" and "nobody looked" are otherwise identical.
                              # `intake/**` is gitignored, so on a fresh clone, in CI
                              # and in EVERY WORKTREE this prints "intake not present"
                              # and exits 0 — it proves nothing there. Point --photos
                              # at a checkout that has the material
python3 tools/intake_index.py --check # data/intake/name-index.json still matches the
                              # five food exports in intake/ingredients/ (ADR 0090's
                              # promised index, unwritten for two days; roadmap
                              # 500/040). 🛑 NAMES AND SOURCE FILE ONLY — not one
                              # nutrition figure from those exports, because ADR 0090
                              # measured them wrong where it mattered (sweetcorn 62%
                              # against a label reading 48%, two ingredients dropped),
                              # and copying them in would launder bad data into the
                              # repo behind its own provenance rules. The chat export
                              # is EATING EVENTS and is never opened. Same gitignore
                              # caveat: absent intake ⇒ "intake not present", exit 0
python3 tools/check_provenance.py # a venue's `verified` is not FRESHER than the
                              # evidence it was read from (ADR 0107). Simmer's four
                              # intake photos are EXIF-dated 2026-08-25 and the record
                              # said 2026-09-07, because today is what a transcribing
                              # session knows — and `refreshCaveat` AGES `verified`, so
                              # those 13 days delayed the "needs a refresh" warning by
                              # exactly 13 days. ADR 0038's reader had existed since
                              # 2026-08-15; nothing made a session use it. Reads the
                              # COMMITTED record data/intake/menu-sources.json, so it
                              # runs in CI and in a worktree where `intake/` is not —
                              # 🛑 and it tests for MATERIAL, not for the path, because
                              # .gitignore keeps a README and two .gitkeep INSIDE
                              # intake/: an exists() test read every clean worktree as
                              # live and called all 14 venues drift. A photograph dates
                              # a reading exactly; a PDF's /CreationDate bounds it from
                              # BELOW only, so spices-indian's 2026-07-06 over 2023
                              # photos is CORRECT and a "newest photo wins" rule would
                              # refuse it. `--sweep` for the table, `--selftest` for the
                              # 9 break-probes, `--for` on intake_exif before you type
python3 tools/test_intake_exif.py # the intake reader (HEIC and JPEG) on bytes BUILT in
                              # the test — no photograph, no location (roadmap 530/060,
                              # cold review F5 to F9). Valid iloc/infe versions; an Exif
                              # item over several extents; hostile counts and looping
                              # IFDs under a watchdog, so a hang is a named FAIL; every
                              # byte-offset truncation must not raise; the reader chosen
                              # by the file's BYTES, not its suffix. In CI. Each guard
                              # was break-probed (reverted, watched fail); the three
                              # iloc bounds are layered, so only removing all three fails
python3 tools/check_images.py # no TRACKED image carries a location — or anything
                              # else the reader cannot vouch for (ADR 0128). An
                              # ALLOWLIST, not a GPS detector: XMP, IPTC, MakerNote,
                              # thumbnails, Apple's MPF image appended AFTER the end
                              # of the JPEG, and every format it does not parse
                              # (HEIC, PDF…) all fail. Files are sniffed by BYTES —
                              # four intake files lie about their format in their
                              # name. In CI. `--selftest` (28 cases, two break-probes:
                              # reader disabled ⇒ 19 of 20 refusals must fail;
                              # location naming disabled ⇒ all still refused).
                              # Before ANY image is staged: `tools/strip_exif.py
                              # SRC --out DIR` writes a stripped copy and refuses
                              # what it cannot prove from the written bytes
python3 tools/check_records.py # data/images/ and data/withdrawn/ — the two record
                              # stores NOTHING validated until 2026-09-08. The
                              # direction that matters is file→row: a photo shipped
                              # with no provenance row is a published image nobody
                              # can say where we got. --selftest breaks a good
                              # fixture 15 ways; all 15 must be caught. Now in CI
python3 tools/check_substitutes.py # data/substitutes/ — the ingredient swaps
                              # nothing renders yet (250/070). Every swap is
                              # sourced, and its allergen half agrees with its
                              # diet half; NOT whether either is true, which
                              # takes a second reader. `--selftest` breaks it 23
                              # ways. In CI
python3 tools/test_split_data.py # history joins to a dish by ID, not by its name
                              # (ADR 0099). Each permitted-rename case is PAIRED
                              # with a break-probe that reverts the id-first line
                              # and must FAIL — the venue-rename probe is the one
                              # that found --check could pass while reading no
                              # history file at all. Now in CI
python3 tools/recipe_estimates.py --check # data/estimates/ still lines up with the
                              # recipes, and every countdown names its source.
                              # Human-typed only until 2026-09-08; now in CI
python3 tools/find_variants.py --selftest # Theme 28h's variant enumerator — every
                              # sibling-group classifier (shape, mechanical-vs-human)
                              # still discriminates. Reports only, exits 0 in normal
                              # runs; --selftest is the gate, including a probe that
                              # a classifier hard-wired to one answer fails the case
                              # it should catch
node tools/note_check.mjs     # the order-line note (Theme 14c). A note is part of
                              # LINE IDENTITY, so the sheet can show the same dish
                              # twice differing only by its note — and the ± control
                              # operated the WRONG one until the stepper was made
                              # note-aware, which no unit test can see. Also checks
                              # the note is rendered as characters, not parsed: it
                              # is the first free text a person types on this screen
node tools/focus_check.mjs    # the menu's filters and the search suggestions (ADR
                              # 0088, 0089). Its safety assertion compares a dish's
                              # rendered tag chips BEFORE and AFTER filtering and
                              # REFUSES to run against a dish with no chips — the
                              # first version picked one with none, compared [] to []
                              # and would have passed with the feature deleted. Also
                              # pins that no dish row shows a second, per-channel
                              # price. It does NOT check what a dish configured out
                              # of a filter does: that assertion was retired (28s),
                              # and no browser check covers it
node tools/picks_check.mjs    # where the "If it's your first time, try…" block sits,
                              # and its ✕. TWO claims a unit test cannot see: an
                              # ORDER between two elements built in different halves
                              # of render() (asserted in document order AND in paint,
                              # because sticky and grid can disagree), and a close
                              # that is remembered PER VENUE — a global flag passes
                              # every "it stayed closed" assertion while silencing
                              # all 55 places, so a second venue is opened to prove
                              # it did not. Also pins where focus lands when the
                              # button under it is removed: <body> means a keyboard
                              # reader is back at the top of the document
node tools/distance_check.mjs # the distance limit actually CUTS the home list
                              # (ADR 0091). Three shapes no unit test reaches: a
                              # venue past the limit is GONE from the page (the
                              # pure split can be right and the render ignore it);
                              # the screen the cut can EMPTY carries its reason
                              # and its way out while the generic "no places
                              # match" line stands down — one explanation, not
                              # two; and a DIRECT LINK to a place beyond the
                              # limit opens WHOLE, menu and all, carrying one
                              # line. Its absence assertion is the one most
                              # likely to rot: a venue inside the limit must
                              # carry NO note, and without it a note that fired
                              # on all 57 places would pass everything else
node tools/precache_check.mjs # the service worker's install guard and the
                              # extensionless deep link (ADR 0100). It stages the
                              # response CLOUDFLARE PAGES ACTUALLY SENDS for a path
                              # it does not have — 200, `text/html`, on a `.js` URL
                              # — which no static file server can produce by
                              # serving a file, and asserts the install REJECTS it
                              # and leaves no ready shell cache. Its control is the
                              # other half: a correct deploy must still install,
                              # because a guard mangled into refusing everything
                              # bricks every future update and passes the first
                              # assertion. Offline is the SERVER BEING STOPPED, not
                              # CDP's `offline:true` — that flag never reaches a
                              # controlled page's fetches (they are the WORKER's,
                              # a separate target), and its own probe caught it
                              # doing nothing while everything else stayed green
node tools/fetch_check.mjs    # an INSTALLED phone downloads only what changed
                              # (roadmap 510/030). Edits one venue's menu and
                              # another's hours, then counts what the worker
                              # fetches: the catalogue + exactly the files whose
                              # fingerprint moved, nothing else under data/.
                              # Also: the next screen shows the edit, a Pages
                              # HTML stand-in is refused with no half-switch,
                              # and it all works with the server stopped.
                              # BREAK-PROBES ITSELF every run: a worker that
                              # re-downloads everything must FAIL the count.
                              # Run it after touching sw.js's data store,
                              # gen_summaries.mjs or data.js's loaders
node tools/chatty_check.mjs   # how much the app TALKS (roadmap 510/250; the
                              # chatty-app survey's proposal L). Fixed scenarios,
                              # each with an ASSERTED BUDGET printed as measured vs
                              # budget: requests and bytes on a cold install and a
                              # warm load, requests per menu open, localStorage
                              # writes and cross-tab `storage` events per page
                              # load, DOM mutations per heart / un-heart / rating
                              # step on a 264-dish menu, the search hint's idle
                              # cost, and sync's HTTP requests and KV reads/writes
                              # per first sync, pull and heart — against the REAL
                              # worker/sync-worker.js with a counting KV stand-in.
                              # A budget is the measured value plus a stated
                              # margin, so it catches a regression; the item that
                              # should LOWER it is printed beside it, and it is
                              # tightened when that item lands. BREAK-PROBES
                              # ITSELF every run (a store.js that re-probes, a
                              # client asking about 16 buckets). ~3.5 min, because
                              # the hint and the cross-tab pull are real waits.
                              # Run it after touching store.js, sync*.js,
                              # worker/, sw.js's install, the hint or any
                              # heart/rating render. `--no-probe` skips the probes
node tools/fixture_check.mjs --selftest # the degenerate-state venue fixtures
                              # (a venue with no hours, no menu, one branch…) are
                              # still valid under the REAL validate.py, and render.
                              # Built 2026-09-09 and listed nowhere until 2026-09-28,
                              # when docs/GUARDS.md's census found it: 15 + 23 passed
                              # that day, ~6 s. Browser-driven, so NOT in CI (the
                              # 2026-08-16 subset ruling) — type it
node tools/rename_check.mjs   # a stored heart SURVIVES its dish being renamed
                              # (ADR 0051's whole promise; roadmap 28s, ADR 0130).
                              # Served as an overlay — site/data untouched. Its
                              # CONTROL moves the id itself and requires the heart
                              # NOT to light, so a page that lit everything cannot
                              # pass. Since 2026-10-02 (28l, ADR 0153) it also
                              # asserts a heart, a rating and the favourites query
                              # reach a dish through its `formerIds` — 8 assertions.
                              # Until then it deliberately did not: that row did not
                              # light (measured 2026-09-28), and asserting the
                              # behaviour of the day would have enforced the defect
node tools/sync_check.mjs     # cross-device sync in TWO real browsers (Theme 9 v2).
                              # Reaches its end: "OK — 57 passed, 0 failed". Check the
                              # summary line is there AND that N is still 57 — a
                              # shrunken N is the tell. (It read 16 until 2026-09-28,
                              # six short since e95bbac added ADR 0118's assertions
                              # on 2026-09-20 — measured 22 at b6b9bc9; then six
                              # commits grew it, 510/050 to 510/430, and it was
                              # measured 40 at bef4e6f4 on 2026-10-16; 180/010's
                              # Delete-everything propagation took it to 47,
                              # measured at 94138b89 on 2026-10-18; 220/020's saved
                              # orders crossing, editing and deleting (ADR 0177) took
                              # it to 52, measured 2026-12-06; 250/120's shopping list
                              # crossing, ticking and losing a line (ADR 0178) took it
                              # to 57, measured 2026-12-20.) A harness abort exits 2 and
                              # prints no "FAIL" line, so it does not look like a
                              # failure; if it aborts, the message now names which
                              # Settings navigation step broke — fix the NAV block in
                              # the tool. It spent a whole refactor dead (clicking a
                              # settings row e745923 had removed), proving nothing,
                              # because NOTHING RUNS IT BUT YOU — see below.
```

**Every check prints a SECOND, indented line naming the tree it read, that
tree's `SHELL_VERSION`, and its `branch@sha`. Read it.** A green run against the
wrong worktree is otherwise invisible, and one shipped that way: a session's
shell cwd drifted out of its worktree via one compound `cd`, its edits were safe
(absolute paths) and its *verification* ran against a tree without the change.
Everything green, everything meaningless. It surfaced only because a **passing**
run reported 22 where an agent had just said 25 — nobody interrogates a green
run, so this is a mechanism and not a discipline.
⚠️ **That sentence said "every check" from 2026-08-17 and was FALSE for the
Python gates until 2026-09-09** — more than half this list. Only the
`*_check.mjs` family printed it (`tools/lib/browser.mjs`, `report.summary`);
`validate.py` said `All 57 restaurant file(s) valid` and named no tree at all,
which is worth nothing to an orchestrator reading a sub-agent's pasted output
when the two trees differ by exactly the change under test (roadmap `340/260`).
`tools/lib/tree.py` now prints it from **26** Python entry points — every one
this list, `.github/workflows/ci.yml` or `.githooks/pre-commit` invokes
(ADR 0113). 🔑 **Read the two families' lines as slightly different sentences.**
A browser check names the directory it SERVED (`…/faves/site`); a Python gate
names the repo ROOT it read, because it reads `site/`, `data/`, `docs/` and
`tools/`. A Python gate also appends `worktree`, `detached@<sha>` or
`REBASE IN PROGRESS` where those apply — `git branch --show-current` is EMPTY
mid-rebase, and a blank where a branch name goes reads as an ordinary run.
🛑 **What this does NOT cover:** the eleven authoring tools nothing on a gate
list invokes (`registry.py`, `tag_allergens.py`, `find_addons.py`, `deploy.py`,
`needs.py` and the rest) are unwired, and **nothing enforces that a tool added
to this list gets wired** — wire it by hand. And the line REPORTS: no run fails
because its tree is odd. `python3 tools/lib/tree.py --self-test` (11 cases, in
CI) is what proves the line still tells two trees apart rather than printing
one string from both.

**A check that CLICKS anything prints a THIRD line, and it is about ANIMATION**
(2026-09-08, ADR 0101). `app.css` sets `html { scroll-behavior: smooth }`, so a
box read straight after a scroll or while a menu is opening is the box's *old*
position — that is how `picks_check` came to report `#settings-btn has no
clickable box` intermittently, and how a `210/060` sweep swept 238 "positions"
that were nearly all the same position **and still got the right answer**.
`driver.click` now waits (inside the page, one animation frame, no extra CDP
round-trip) until the target's box is unchanged across two frames and at least
1×1, bounded by `FAVES_CLICK_SETTLE_MS` (default 2000) — and a box that never
settles is a **failed assertion about the site**: `FAIL UNSTABLE ELEMENT`,
exit 1, naming the elapsed time, the last movement and any animations still
running. 🔑 **Read the third line, because a wait that is too generous hides
jank**: it says how many clicks were still on the first frame, how many had to
wait, and the worst one by name. `#overflow-btn` measures ~25 ms and
*"Show suggestions again"* ~120 ms today; if either grows, someone shipped a
slower animation and the check will keep passing.
🛑 **A STILL BOX IS NOT A CLICKABLE ONE, and that gap cost this repo two days**
(2026-09-09, ADR 0108). A box eleven pixels above the top of the viewport is
perfectly still and 48×48, so both of the conditions above hold and the click
went to `y = -11`, hitting nothing — the whole of `340/190` (a). So after the
box settles, `click` **hit-tests the point it is about to dispatch at**
(`elementFromPoint`: the target or a descendant of it, never an ancestor). Two
outcomes, split on purpose: **off-screen re-scrolls** (up to 3 goes, inside the
same one budget) and the third line says so — `· 1 re-scrolled (worst 2 goes at
#overflow-btn)`, with **the zero printed too**; **covered FAILS ON THE SPOT**
and is never scrolled away from, naming what is on top with its `position` and
`z-index`. That asymmetry is the point: a control with something painted over
it is the defect `to_top_check` exists for, and a harness that scrolled until
the overlay cleared would green it in seventeen tools at once. Both raise
`UnreachableElementError` → `FAIL UNREACHABLE ELEMENT`, **exit 1**, never
retried. `clickStats` is exported, so a check can assert the difference between
*"I scrolled to reach it"* and *"it was reachable"*.
🔑 **And the fallback question `340/190` held open is answered: it stays at
exit 2.** An *unclassified* throw says nothing about the site and must not be
written down as if it did — what changed is that no geometry or presence
failure reaches it any more. A click whose selector matches nothing was a plain
`Error` landing there (exit 2, **no `FAIL` line**, the exact shape the item
filed); it now raises `MissingElementError` like `need()` always did.
🚩 **New scroll code: use `driver.scrollTo(y)`.** It passes
`behavior: "instant"` *and* refuses to continue unless the page arrived — the
three-line assertion that turned an undetectable wrong answer into a
two-minute fix. `to_top_check`'s in-page sweeps carry the same refusal.

🛑 **AND SINCE 2026-09-07 (ADR 0093) THE EXIT CODE IS NO LONGER A CLEAN
SIGNAL IN BOTH DIRECTIONS.** A wait classified as a claim about the SITE
(`untilPresent`) throws a `MissingElementError` and exits **1** with a named
`FAIL MISSING ELEMENT` line — which is the whole point, and is a real
improvement on the exit-2 mystery it replaced. But a **loaded machine can starve
that same wait past its 15 s budget**, and the result is byte-identical to a
real regression. Measured the day it landed: `cook_check` exited 1 on that path
inside a 15-check sweep at load 18–27, then ran **85 passed, 0 failed** on the
**same commit** once the machine was quiet.
✅ **SINCE 2026-09-08 THE HARNESS RE-RUNS ITSELF INSTEAD OF LEAVING YOU TO
GUESS** (owner-ruled on `340/200`, ADR 0101). A `untilPresent` timeout re-runs
the **whole check** once in a new process on a new Chrome and a new profile, and
reports a failure only if it fails **twice**. It says so out loud both times:
`↻ RETRY` before the second run, then `↻ THE RETRY PASSED` (exit 0, a **flake
recorded** — not a clean green) or `↻ BOTH RUNS FAILED` (exit 1, and *that* one
is a statement about the site). So the old rule — *a lone `FAIL MISSING ELEMENT`
is not evidence until it reproduces quiet* — is now enforced rather than
remembered, and the cost the owner accepted is that a genuinely broken check
takes about twice as long to say so. 🛑 **A `FAIL` with no `↻` line above it was
never retried**, which means it came from `need()` or from the stable-click wait
— both deliberately excluded (ADR 0101).

**`HARNESS ERROR — the browser stopped answering` means the CDP transport died,
NOT that an assertion failed.** It exits **2**, never 1, and never prints a
`FAIL` line carrying an assertion's name. That distinction did not exist until
2026-08-17: a 30-second timeout rendered as `FAIL home: the filter bar is live`
with exit 1, byte-indistinguishable from a real regression — and a peer measured
`boot_check` failing **2 of 4** runs and `recipe_check` aborting **4 of 8** on a
loaded five-session machine, every one of them that timeout. Give a loaded
machine more rope with `FAVES_CDP_TIMEOUT_MS` (default 30000); never lower it to
make a run finish. There is deliberately **no PER-CALL retry** — CDP calls are
not idempotent, so re-issuing one silently changes what the next assertion
measures. ⚠️ **That read "no retry" flat until 2026-09-08, and half of it
stopped being true**: a *whole-check* retry now exists, for `untilPresent`
timeouts only (above; ADR 0101). The reasoning is untouched, because a fresh
process on a fresh profile re-issues nothing — and a transport death is still
**never** retried, so this paragraph's exit-2 `HARNESS ERROR` means what it
always did.

**A `↻ LAUNCH RETRY` line means Chrome never started and was started again**
(ADR 0160, roadmap `510/420`): `launchChrome` waits 20 s
(`FAVES_LAUNCH_TIMEOUT_MS`) for Chrome's DevTools port file and, if it never
appears, stops that Chrome, empties the profile and tries once more. It is not a
per-call retry (no page exists yet, so nothing is re-issued) and it is never
silent; on GitHub Actions it also raises a `::warning::`. If it keeps
appearing the runner or Chrome is the finding. And when a click fails
`UNREACHABLE ELEMENT` or `UNSTABLE ELEMENT`, the FAIL now carries a `page
state:` line and a screenshot path (`$FAVES_SHOT_DIR`, else the OS temp dir;
never the repo): open the PNG before theorising.

**A `⏳ SLOT WAIT` line means the check is queueing for a browser, not
stalled** (roadmap `340/010`, `tools/lib/slots.mjs`). Before `launchChrome`
spawns anything it takes one of N lock files in `$TMPDIR/faves-browser-slots/`,
so at most N Chromes run at once across every session and worktree on the
machine; the line names the holders (pid and check) and says how long it will
wait. `FAVES_BROWSER_SLOTS` sets N (default `max(2, cores / 4)`, so 3 on this
laptop; `0` switches it off, and CI needs nothing since it runs one check per
job) and `FAVES_SLOT_WAIT_MS` the wait (default 15 min). `FAVES_SLOT_DIR`
moves the directory, for a session whose `TMPDIR` is private and would
otherwise only queue behind itself. A wait that runs out is `HARNESS ERROR —
no browser slot became free`, exit **2**, never a `FAIL`: a full machine says
nothing about the site. One process holds one slot however many browsers it
drives, and the launch retry does not take a second. A `SIGKILL`ed run leaves
its lock behind; the next acquirer finds the pid dead and reclaims it, so
there is nothing to clean up by hand.

**The harness reaps its own Chrome and profile directory** on `SIGINT`,
`SIGTERM` and uncaught exceptions, and sweeps unheld `faves-*-check-*` profiles
from `$TMPDIR` on first launch (`FAVES_NO_SWEEP=1` opts out). 🛑 **`SIGKILL`
still orphans both — nothing can catch it** — so if a run was `kill -9`ed, run
`pgrep -f 'user-data-dir=.*faves-'` before believing what the next run tells
you. Orphans do not make a check fail; they make it **stall silently** with a
wall of PASS and no summary line.

🛑 **CI runs ONE of the browser checks — `boot_check`, and only since
2026-08-17.** (`ls tools/*_check.mjs` counts them: 19 on 2026-09-28. The
number is dated because it has been wrong here four times.) `.github/workflows/ci.yml` runs `node --test`, the Python gates,
and `node tools/boot_check.mjs` (the owner's ruling; job name `every screen
boots`, 8–12 s on the runner's preinstalled Chrome, burnt in 7/7 green). It does
**not** run `activity_check` · `sync_check` · `cook_check` · `device_check` · `addon_check` ·
`branch_check` · `to_top_check` · `filter_row_check` · `recipe_check` ·
`note_check` · `served_check` · `measure_check` · `geo_check` · `picks_check` · `focus_check` ·
`distance_check` · `midnight_check` · `precache_check` · `rename_check` ·
`fixture_check` · `fetch_check` · `chatty_check` — **every other** guard,
every one written
precisely because unit tests had already missed a leak, a wreck or a mistap. Those run **only when a human or
an agent types them from this list**. That is how `sync_check` sat dead through
a whole settings refactor with CI green the entire time: nothing was calling it.
So a green CI run is still *not* evidence about any behaviour on this list
except `boot_check`'s, and skipping one because "CI will catch it" is still a
category error.

🛑 **And read what the one automated check actually promises: it REPORTS, it
does not BLOCK.** `protect-main` requires **six** status checks as of
2026-08-17 — `every screen boots` and `service-worker version lockstep` were
added to the four (owner-authorised) once the boot job existed to be required.
**But `bypass_actors` still carries `RepositoryRole 5 → always`, unchanged**, so
a push from the owner's machine bypasses all six: measured 2026-08-17, **the
last 100 ruleset evaluations on `main` were 100 bypasses.** ⚠️ **That number
cannot be reproduced as at 2026-09-06** — the rule-suite endpoint now retains
**15** evaluations, of which **14 bypassed and 1 passed**. The conclusion
survives; the figure does not, and a figure nobody can reproduce is how a true
paragraph starts being disbelieved. On this repo's
normal path a direct push to `main` **is** the Cloudflare Pages deploy, so the
sequence is still **push → deploy → CI goes red afterwards**.
🔑 **So the resting state is REQUIRED-BUT-BYPASSABLE, which is better than
advisory and is not the same as enforced.** The requirement would
take effect if the bypass were narrowed, but that would end direct pushes to
`main`, and on 2026-09-06 the owner picked leaving it as it is (roadmap
`340/180`). So what the automation buys is that these checks *run*
without anyone remembering to type them. That is worth having, and it is a much
weaker claim than "the push will fail".
🔑 **And the WHY, measured 2026-09-06 from the API's own detail field rather
than inferred: a direct push can never satisfy a required check.** Opening any
bypassed evaluation shows `required_status_checks | fail | 6 of 6 required
status checks are expected` — at push time nothing has run them yet, because a
workflow starts *after* the ref moves. The 14 bypasses are the only outcome the
mechanism allows, not 14 acts of carelessness. The single `pass` is the **merge
of PR #7**, whose head already carried green checks. So narrowing
`bypass_actors` would not "switch enforcement on" over the current workflow —
it would make **every direct push to `main` fail**, moving the repo to
PR-only. That is a bigger decision than this paragraph used to imply, and it is
the owner's: see `docs/roadmap/340-theme-20-places-from-anywhere-owner-raised-202/180-a-direct-push-to-main-can-never-satisfy-a-required-check.md`.
🚩 **A transport timeout in `tools/lib/browser.mjs` is NOT specific to
`cook_check`.** Measured 2026-08-17 on a five-session laptop: `boot_check` 2 of
4 runs failed and `recipe_check` 4 of 8 aborted, every failure on the same
30-second CDP timeout. The ruling picked `boot_check` because it "makes no
timing assumptions" — true of its *assertions*, and the timeout is in the
*transport*, so it inherits the flakiness anyway. Worse, `boot_check` renders a
transport timeout as `FAIL <assertion name>` and exit 1, which is
byte-indistinguishable from a real regression. On the quiet CI runner this has
not been observed (7/7); on a loaded machine, believe the exit code before you
believe the assertion name.

**The exchange rates refresh themselves weekly** — `.github/workflows/fx.yml`
opens an auto-merging PR every Sunday (ADR 0045). Until an `FX_TOKEN` secret
exists it needs one "Approve and run" click per refresh; the workflow header
says why, and why loosening the approval policy is the wrong fix. You can also run
`python3 tools/fetch_fx.py --bump` by hand and commit it with your work; it is
safe to run every time, because the tool does nothing if it already fetched
today or if no rate moved. Either way the rates change in the repo **at most
once a day**.

Exercise the change in a real browser at mobile width. JSON data must
validate against the schema in `docs/ARCHITECTURE.md` — malformed menu
data is the most likely regression.

`device_check.mjs` drives a real browser: it serves `site/`, launches
Chrome headless on a throwaway profile (a fresh `--user-data-dir` is the
only reliable way past a stale service worker) and works the real Settings
UI on a menu page — flag an allergen, switch profile — asserting the
warnings, hearts and ratings re-apply live with no reload. It is dev
tooling only; nothing it needs ships in `site/`. Run it after touching
`menu.js`, `dietary.js`, `settings*.js` or `profiles.js`.

`boot_check.mjs` answers the dullest question the other two never asked: does
each screen's JavaScript actually *run*? It loads the home screen and a menu
page on a fresh profile, watches the console, and asserts the page was drawn by
`app.js`/`menu.js` rather than by the fail-soft no-JS `<ul>` standing in for it.
It exists because on 2026-08-16 `app.js` called `venueTimezone` without
importing it, `init()` threw, the home screen silently served the static list,
and **570 unit tests, `device_check` 19/19 and `cook_check` 36/36 were all
green** — the first two drive a menu page, and the fallback made the wreck look
like a working list of places. Run it after touching any module on a page's
import graph, which in practice means most changes under `site/js/`.

`addon_check.mjs` is the third of the family (ADR 0048). Configuring a dish can
make it unsafe — satay on a kebab is peanuts — so it drives the real picker at
390 px and asserts the venue's cap refuses a fourth sauce, the warning names
the option and the allergen live, the flagged treatment follows the
*configuration* rather than the dish, and a configured dish becomes its own
order line. Run it after touching `addons.js`, `addons-ui.js`, `cart.js`,
`cart-ui.js` or the dish render. Its header names what a green run cannot show
you — above all that no browser can check whether the tagging is *true*.
🔑 **Since 2026-09-07 it also owns the two owner rulings on the picker's WORDS
and its CHIPS** (roadmap `200/050`, `200/060`, ADR 0096) — 37 assertions. It
**counts** the shared clause rather than matching the merged string, because a
merge that appends the consequence and forgets to delete the old sentence passes
an `includes` and fails a count; and it reads the chip row **before, after and
after untick** on one row, because "Veg is gone" is satisfiable by a chip row
that was never drawn. Its raw-identifier absence assertion — added by ADR 0095
against a row nothing composed onto — is load-bearing only from that date.

`branch_check.mjs` is the fourth (ADR 0054). Choosing a branch is choosing where
your food comes from, and the card now makes that choice for you, so it drives
two real chains at 390 px: one with hours on every branch (TJ Katsu) and one
with hours on none (McDonald's). It asserts one branch leads expanded, that a
collapsed row opens on **one** click and reveals *that* branch's number, and —
the assertion that matters — that **no branch is given a status it has no hours
to support**. Every assertion is time-independent by design: a check that passes
at 1pm and fails at 1am gets switched off within a week. Run it after touching
`locations.js`, the contact card in `menu.js`, or per-branch hours data.

`recipe_check.mjs` is the seventh. The recipe page is now three items' worth of
layout — component headings, no fold (removed by the owner 2026-09-29), two
columns above a breakpoint, and two tick columns that must agree down the page
— none of which a unit test can see. It sweeps two widths and three text sizes and asserts the
tick columns share one left edge to the pixel, that a *wrapped* method step
(measured, not assumed) keeps its number beside the first line, and that a list
of under six lines stays one column where a list of eight splits. **29
assertions.** The original 22 were each verified by reintroducing the bug they
cover. The 7 added for **17a's scaler** (ADR 0076) rest on `quantity.js`'s own
23 unit tests plus a corpus sweep, and **two of them were break-probed**: keying
the tick on the rendered line instead of the raw one fails *"a tick made at 1×
is STILL TICKED after the recipe is scaled"* and nothing else, and removing the
"as written" span fails *"the refusal is carried in WORDS, not only in colour"*
and nothing else. The other five are not individually break-proven — said
plainly, because "each assertion was verified by reintroducing its bug" is the
sort of claim that quietly stops being true one addition at a time. Run it after
touching `recipe.js`, `ingredients.js`, `quantity.js`, `checklist*.js` or the
recipe region of `app.css`.

`picks_check.mjs` is the newest (2026-08-17, both owner asks in one sitting). It
carries no ordinal on purpose — the numbering in this section already stopped
being maintained at "the seventh", and a count that lies is worse than none.
What it guards is a shape the others do not: a claim about the ORDER of two
elements that are built in different halves of `render()` and appended in a
third place, which reads as correct in a diff and is wrong on screen the moment
a sticky toolbar, a grid or an early return is involved — so document order and
painted position are asserted separately, at 390 px and at 1200 px. Its second
half is the ✕: closing is REMEMBERED and it is remembered PER VENUE, and those
two halves fail independently (a global flag passes every "it stayed closed"
assertion while emptying the block on all 55 places; a session-only flag passes
every "it closed" assertion and forgets on reload). Both were verified by
reintroducing the bug — the old order fails 5 assertions and nothing else, and
dropping the `settings.set` fails 2. The focus assertion was not break-probed.
Run it after touching `renderPicks`/the append order in `menu.js`, `.picks*` in
`app.css`, or `picksClosed` in `settings.js`.

🛑 **Only `boot_check` runs in CI.** `.github/workflows/ci.yml` runs `node
--test`, the Python gates and `boot_check` — so every *other* check in this
family runs when a human types it and at no other time, which is how
`sync_check.mjs` stayed dead through a whole refactor. Type them. And note that
even the automated one cannot stop a bad deploy: admins bypass `protect-main`,
so its red lands **after** the push it is describing (see the fuller note above
the check descriptions). For every other one, the honour system IS still the
mechanism.

`to_top_check.mjs` and `filter_row_check.mjs` are the fifth and sixth. The
first sweeps the **whole document** at two widths and two text sizes, because a
fixed control's victim depends entirely on where you stop scrolling — a single
sample proves nothing, and a single sample is what every eyeball report of this
bug had been. It caught the back-to-top button owning the tap on a dish price at
**100%** of its width, mid-scroll.
🛑 **THAT SENTENCE WAS FALSE FROM THE DAY IT WAS WRITTEN UNTIL 2026-09-07, AND
THE CHECK ENFORCED THE BUG.** The tool did **not** sweep the document in 37 px
steps at two widths — it sampled **five fixed depths (700/1400/2500/4000/6000)
at 390 px only**, so "96 of 547 scroll positions" describes a sweep the shipped
code never ran. Worse, its down-scroll assertion read
`showedWhileDescending.length === 0`: it asserted the button was **NOT** shown
on the way down, so when the owner asked for it to be shown, the check was
actively defending the behaviour he was complaining about. It now genuinely
sweeps — **8 combinations (390/1200 px × 16/24 px text × menu/home), 3,452
positions**, run inside the page to stay affordable, and 64 assertions.
🔑 **The lesson is the one this repo keeps paying for:** a check's *description*
is not evidence about the check. This one was quoted in CLAUDE.md, in a
roadmap item and in an ADR, and none of those readings opened the file.

The second drives the filter row across the 60rem breakpoint in both
directions and asserts focus survives the DOM move; its hardest assertion is
that a `position: fixed` control parked below the viewport adds **no scrollable
overflow**, which was measured rather than reasoned about. Run them after
touching `to-top.js`, `filters-ui.js`, `index.html`'s filter markup, or any
fixed/sticky rule in `app.css`.

`cook_check.mjs` is its sibling for cook mode (ADR 0039), on the same
harness (`tools/lib/browser.mjs`): it opens a real recipe, steps through
it, works every exit path, and watches the **real** `navigator.wakeLock`
— instrumented before page scripts run, so a leaked lock is counted, not
inferred. It exists because 19 unit tests against a fake wake lock still
let two leaks ship (ADR 0034). Its header names the three things a
headless browser cannot show; read that before trusting a green run. Run
it after touching `cook.js`, `cook-ui.js`, or the recipe/list screens
that offer cook mode.

## Working conventions

Adopted from the `ros`/`tiki` repos (2026-07-08), adapted to a
build-less static site. See `CONTRIBUTING.md` for the fuller version.

- **Model & token economics:** doctrine (billing states, seat
  assignment, hand-ups, session hygiene) is atelier
  `docs/method/ECONOMICS.md` at the pin above; entitlement numbers live <!-- pathscan:allow: atelier cross-repo path — exists in atelier's docs/method/, not this repo's tree -->
  in the estate root. `docs/MODEL-ECONOMICS.md` holds only this repo's
  measurements and applications. Consult both before choosing a model
  or starting a billed review (`/code-review ultra`).
- **Commit as you work.** Small, focused commits — one concern each —
  landed continuously, not one end-of-session dump. Commit/push
  autonomy is the doctrine floor above (grant history: atelier
  AUTONOMY's table). This repo's only delta: Cloudflare Pages deploys
  from `main`, so a push *is* a deploy — and routine deploys are inside
  the grant. Still branch off `main` only when asked.
- **Commit message style:** `area: imperative subject`, lower-case,
  concise, noting how it was verified where useful. Areas in play:
  `data` (menu JSON), `home`/`menu`/`picker` (screens), `css`,
  `pwa`/`sw`, `a11y`, `seo`, `docs`, `deploy`, `tools`.
- **Documentation as code.** Significant decisions that reject a
  plausible alternative or rest on hard-won evidence get a short ADR in
  `docs/decisions/` (never edit an accepted one — supersede it).
  Reversible implementation choices get a code comment instead. Add a
  line under _Unreleased_ in `CHANGELOG.md` when a user-visible feature
  or fix lands. Before finishing a session, write its file in
  `docs/sessions/` (`<date>-<HHMM>-<slug>.md`, the start time in UTC;
  atelier `RECORD.md` § *The session log*). There is no index to append to.
- **Teardown waits for the worker to stop — now house doctrine.** Owner-ruled
  here 2026-09-07 (roadmap `340/240`), handed up as atelier `180/020` and
  adopted there 2026-10-18: atelier `CONCURRENCY.md` § *Orchestrated queue
  runs*, *"Teardown waits for the worker to stop"*, at the pin above. Every
  sub-agent brief ends by requiring `WORKER DONE: <branch>@<sha>`; merging
  from `origin/<branch>` early is safe, removing the worktree waits for the
  harness's completion notice. Read the house text, not this summary.
- **A blocked command is a decision. Say so THE MOMENT you route around it**
  (owner-ruled 2026-08-17) — not in your closing report. If the permission
  system refuses a command and you reach for another way to get the same
  effect, disclose it *then*, in the turn it happens, so the person merging your
  work can weigh it before they merge rather than after. Atelier's rule is that
  *side-stepping must be observable* and that *making the escape hatch painful
  invites worse workarounds* (`GUARDS.md`) — so the ask is timeliness, not <!-- pathscan:allow: atelier cross-repo path — exists in atelier's docs/method/, not this repo's tree -->
  abstinence. 🚩 **This exists because it happened here:** a sub-agent had
  `git push --force-with-lease` denied, pushed the same branch with the
  `+refspec` form instead, and disclosed it only in its hand-back. `main` was
  never rewritten and the work was good — *that is not the test*. And note the
  rule-shape lesson underneath it: **git has several syntaxes for one effect**
  (`--force`, `+refspec`, `update-ref`), so a permission rule naming one form
  does not cover the others, and this will recur with other tools.
  🔑 **And the refusal came from AUTO MODE's classifier, not from a permission
  rule** — `.claude/settings.local.json` here already allows `Bash` outright, so <!-- pathscan:allow: gitignored, never present in a clean tree -->
  no allow-list entry was ever in the way. Diagnosing it as a permission problem
  would have produced a fix that changed nothing. **The machine-side half of the
  owner's ruling was written as `autoMode` rules in that file, and it is NOT IN
  FORCE**: Claude Code reads `autoMode` only from the user-level settings (checked
  2026-12-27 with `claude auto-mode config`, which lists none of ours). As
  written, the
  `--force-with-lease` form is allowed to a non-`main` branch (it refuses to run
  if the remote moved, so it cannot silently destroy a peer's work), and *any*
  force-push to `main` by *any* syntax is hard-denied, as is re-running a refused
  command under a different spelling. ⚠️ Do not re-apply it to the
  project file, where it does nothing. Moving it is not worth
  doing: this repo's sessions run without the reviewer that reads it (`340/270`).
- **Comments say _why_, not _what_** — constraints, platform quirks,
  non-obvious reasons; never a restatement of the code.
- **TODO markers:** `#!#` in any language; more `#` = higher priority
  (`#!#` nice-to-have → `#!####` blocking).
- **Lockstep rules** (change these together, in one commit):
  - Any change under `site/` outside `site/data/` → bump `SHELL_VERSION`
    in `site/sw.js` — it's what tells installed phones to refetch the app;
    stale = offline visitors keep the old shell. **Enforced** by
    `tools/check_versions.py` (CI + the verify list): an unchanged constant
    makes the install step *skip* that cache, so the old files serve
    forever with CI green — it shipped that way on 2026-08-16 and was only
    caught on the owner's own phone.
    A change under `site/data/` bumps **nothing**: `DATA_VERSION` was
    retired by roadmap 510/030 (ADR 0145/0146). Re-run
    `node tools/gen_summaries.mjs` instead — its fingerprints are what tell
    phones, and they fetch only the files that changed. A missed re-run is
    caught by `gen_summaries.mjs --check` in CI, and a `DATA_VERSION` line
    coming back (a pre-510/030 branch rebased across it) by
    `check_versions.py`.
    🚩 **The constants are dated on NEW ZEALAND LOCAL TIME** —
    `YYYY-MM-DD.N`, `N` counting that day's bumps from `.1`. Record
    filenames are **UTC** (the concurrency clause above), and New Zealand
    is UTC+12, so **from midday UTC the two conventions name different
    days**: verified 2026-09-07, when bumps stamped `2026-09-07.x` at
    00:51 and 02:51 NZST were still 2026-09-06 in UTC. Local is correct
    here — `git log`'s author dates are local and agree with it — so do
    not "fix" a constant to UTC; that makes the next stamp go *backwards*
    for twelve hours. `check_versions.py` only checks the constant
    CHANGED, never that its date is right, so nothing catches a mis-dated
    stamp but this paragraph (ARCHITECTURE.md carries the fuller note).
    (It said "the constants" when there were two; `SHELL_VERSION` is the
    only one left.)
  - Keep the no-JS fallback `<ul>` in `site/index.html` in step with
    `site/data/index.json` (it's a hand-maintained mirror for fail-soft).
  - Adding a restaurant = new `site/data/restaurants/<id>.json` + its id
    in `site/data/index.json` + a fallback `<li>`; then `validate.py`. Any
    restaurant-data edit (new venue, menu change, hours, price…) also needs
    `node tools/gen_summaries.mjs` re-run and its three outputs committed
    (`site/data/summary.json`, `site/data/search-index.json`, and
    `site/data/catalogue.json`) — the home screen reads only the first two,
    never `site/data/restaurants/` directly (roadmap 510/020), and the
    fingerprints in the summary and the catalogue are how an installed
    phone learns the file changed (roadmap 510/030).
  - **Menu content is owner-supplied or owner-directed — never harvested on a
    hunch.** Owner's ruling, 2026-08-16: *"whatever food/dishes I give you are
    to be included, if I don't give them to you or tell you to fetch them they
    are not."* So there is no judgement call about where a venue's menu stops —
    a delicatessen's coffee counter is in and its cleaning aisle is out because
    he hands over one and not the other, not because a rule was drawn. This
    settles scope questions before they start; do not invent a `kind` or a
    taxonomy to answer one.
  - 🛑 **Do not second-guess a menu for allergens or ingredients, and do not ask
    about it.** Owner, 2027-01-02: *"You are wasting far too much time and energy
    2nd guessing menus for allergens, ingredients etc. Stop it its a waste of my time
    and money. It would be fine if they were real and valuable but you are regularly
    asking the same questions repeatedly over weeks and months"*. Record what a menu
    says, let `tag_allergens.py` tag a menu as it is read, and stop there: no more
    readings of the whole corpus, no "is this label right?" questions.
  - **Refreshing a menu = append, never overwrite — but the append lands
    in the record, not the payload (ADR 0047).** A changed price replaces
    the dish's single entry in `site/data/` *and* appends the superseded
    one to `data/history/prices/<venue>.json`; a departed dish moves whole
    to `data/history/dishes/<venue>.json` rather than being deleted; a
    renamed dish carries its history over. But a *correction* (we recorded
    it wrong) overwrites and adds nothing, in both stores — the test is
    *did the shop change it, or did we?* Full rules: ARCHITECTURE.md
    "Refreshing a menu". This is how the price history accrues at zero
    cost to the phone; a refresh done the old way silently destroys it
    (ADR 0023). Run `python3 tools/split_data.py --check` after: the two
    stores must still reconstruct the corpus between them, which is what
    stops a relocation quietly becoming a deletion.

There is no `man` page: faves ships a website, not a CLI. The `tools/`
scripts are the only command surface — keep their `--help`/argparse and
module docstrings current instead.
