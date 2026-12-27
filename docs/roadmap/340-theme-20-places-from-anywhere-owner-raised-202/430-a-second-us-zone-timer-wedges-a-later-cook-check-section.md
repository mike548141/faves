- [x] 🔎 **A second long timer rung in the US zone wedges a later cook_check
      section, cause unknown** `[S][tools]` — found 2026-12-05 by work run
      `1523cc47`'s worker building `260/070` (the timer notification now
      converts its units).

  The new assertion (a long timer in the `America/Chicago` zone, read back
  from the notification body) passed, but placed mid-run it left state that
  made a **later** section's `returnTo` time out, twice. It was placed
  **last** in `tools/cook_check.mjs`, where it passes; the file's comment says
  so. Nothing was deleted.

  Not known: whether this is harness state (time-zone emulation, notification
  permission, a service worker registered under the switched zone) or a real
  state leak in cook mode with two timers. A real leak would be a product
  defect no other check would see. To settle: move the assertion back to the
  middle under a fresh page and compare, and read what `returnTo` was waiting
  for when it timed out. Related: [`120`](120-cook-check-wedges-on-its-default-recipe.md).

  📌 **Diagnosed 2026-12-05 (work run `1523cc47`): the harness, not cook
  mode; half fixed at `9bc32074`.** On this macOS machine a REAL notification
  hides the whole headless Chrome window (every page, `about:blank` tabs
  included, read `hidden`), and a hidden page fires no animation frame, so
  the next `settle()` or click waits out the CDP timeout. A probe with no cook
  code at all (one `showNotification()` from a bare recipe page) hid the
  window 31.6 s after one notification and 9.9 to 15.9 s after two; with none
  it never hid in three runs of 40 to 60 s. Mid-run, the US block failed 6 of
  7 runs. Not a product defect: a phone or CI's Linux runner never sees it.

  ✅ **The fix:** `cook_check` records the US block's ring through a new
  `swSwallow` switch on its page wrapper rather than handing it to the
  browser, and asserts what cook mode ASKED the platform to show. The block
  sits beside the first long-timer scenario again, not last. Scenario (b)
  still raises one real notification on purpose, to prove the granted path.

  ⏳ **What is left:** that one real ring can still hide the window. Four
  runs of the fixed file: three passed 93/0, and one (the orchestrator's
  second, load 2.6) stopped with `HARNESS ERROR … Runtime.evaluate timed out
  after 60s` at the section after "a recipe with no method offers no Cook
  mode button", exit 2. Options: swallow (b) as well and prove the real
  path some other way; restore the window after (b) rings (if CDP can); or
  move (b) last. Why macOS hides the window was not found.

  ✅ **Done 2026-12-27 (work run `6440e5aa`): the one real ring goes last.**
  Scenario (b) is now recorded through `swSwallow` like the US block, so its
  assertions read what cook mode ASKED for. The ring that really reaches the
  operating system is section 18, the final one, with nothing after it that
  clicks or waits on a frame, and it asserts more than (b) did: that the platform
  **accepted** the notification, not only that it was called. A comment there says
  to add new sections above it.
  - Evidence: three full runs, 95 passed and 0 failed each, at load averages from
    about 20 to 180. Before, one run in four stopped with a harness error. Three
    runs make that unlikely, not impossible; the argument is that nothing before
    the last section can hide the window now.
  - Still not known: why macOS hides the window. It no longer matters here.
  - review: not warranted, test-harness ordering; a wrong one fails loudly.
