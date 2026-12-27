# save-toggle — the Save button that rings

Origin: Kliping (clean-room). Written from the site owner's one-line behavior
description; no third-party source was opened.

## Behavior

- A **pill** button (fully rounded) with the bookmark icon and a label.
- Pressing it to save **rings** the icon: a short bell-like swing (about
  600 ms) around the top of the icon.
- The label **crossfades** from "Save" to "Saved" (and back), and the pill
  **unfurls**: its width eases to fit the new label instead of jumping.
- Saved state: filled look (`secondary`), `aria-pressed="true"`. The title
  keeps saying what a press will do.
- The icon-only size keeps the ring and the state change, without a label.
- `prefers-reduced-motion: reduce`: no swing, no width animation; the label
  swaps instantly.

## Done when

Playwright: pressing Save sets `aria-pressed`, the label reads "Saved", the
icon carries the ring class during the swing; pressing again reverses it.
