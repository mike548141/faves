- [~] 🔎 **A second long timer rung in the US zone wedges a later cook_check
      section, cause unknown** `[S][tools]` — found 2026-12-05 by work run
      `1523cc47`'s worker building `260/070` (the timer notification now
      converts its units).

  (claimed 2026-12-05-1604, session 1523cc47, worktree faves-qr-1523-wedge)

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
