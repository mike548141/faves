- [ ] 🚩 **The machine-side half of the 2026-08-17 force-push ruling is not in
      force anywhere** `[XS][process]` — found 2026-09-08 (session faves-o1) as
      *"does not reach a worktree"*. The truth is wider.

  **Re-checked 2026-12-27 (work run `6440e5aa`):** the cause this item gave is
  out of date, and the fault is bigger.
  - **Worktrees are not the problem.** Claude Code's settings documentation says
    a session in a worktree uses the local settings file at the main checkout's
    root (since 2.1.211; this machine runs 2.1.332).
  - 🛑 **The `autoMode` rules are ignored in every checkout.** The documentation
    says the classifier *"doesn't read `autoMode` from project settings in
    `.claude/settings.json` or `.claude/settings.local.json`"*, and the second <!-- pathscan:allow: gitignored, never present in a clean tree -->
    is where `CLAUDE.md` says ours live. Checked as well as read: `claude
    auto-mode config`, run in the main checkout, lists none of our rules.
  - Plain `permissions` rules in that file do still apply, so force-pushing
    `main` in the common spellings is refused. The other spellings, and *"do not
    re-run a refused command in other words"*, have only `CLAUDE.md` behind them.

  **What he chose**, picks from options (2026-08-18 10:23 UTC, session
  `31411e59`): *"Allowlist force-push on session branches"* and *"Require
  disclosure at the moment, not the hand-back"*. Where the rules live was never
  put to him.

  🎯 **One question.** He chose that Claude may safely overwrite its own side
  branch after tidying it, never the live one, and must not retry a refused
  command in other words. Those rules sit in a file Claude Code ignores. Shall
  they move to his personal settings, where they take effect?
  - **Move both halves** (recommended), and check that nothing broader there
    stops the safe form he allowed. It then applies to every repo on the
    machine, so the wording has to suit them all.
  - **Move only the "never" half.** Tighter, but side-branch overwrites may
    stay blocked, which is what led to the August workaround.
  - **Leave it.** The rules exist as text in `CLAUDE.md` and nowhere else.

  It is his because it changes what Claude is allowed to do. Prove it afterwards
  with `claude auto-mode config`. The `CLAUDE.md` paragraph that says to
  re-apply the rules in the ignored file needs correcting either way.
