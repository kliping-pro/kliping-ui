# swipe-toast — toasts you swipe down, with a fuse for the time left

Origin: Kliping (clean-room). Written from the site owner's one-line behavior
description; no third-party source was opened. Applies to the site Toaster
(vue-sonner) through its own options and CSS — no fork of the library.

## Behavior

- A toast can be **swiped down** (pointer or touch) to dismiss it; other
  swipe directions do nothing.
- Each timed toast shows a **fuse**: a thin line along its bottom edge that
  shrinks from full width to nothing over the toast's lifetime.
- The fuse **pauses** whenever the toast timer pauses (stack hovered/expanded,
  focus inside, page hidden) and resumes from where it stopped.
- Toasts without a timer (loading, promise) show no fuse.
- `prefers-reduced-motion: reduce`: the fuse is hidden (time is not conveyed
  by motion only — the toast still closes on its own and can be closed by hand).

## Tokens

Fuse color `--primary`; height 2px; inset from the rounded corners.

## Done when

Playwright: a toast shows a fuse that is shorter after a second, pauses on
hover, and a downward drag dismisses it.
