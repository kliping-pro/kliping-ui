# reveal — content that appears as it scrolls in

Origin: Kliping (clean-room). Written from the site owner's one-line behavior
description; no third-party source was opened.

## Behavior

- A wrapper whose content appears when it scrolls into view, once.
- Effects: `slide` (up 24px + fade), `blur` (blur 8px + fade), `tilt` (slight
  3D tilt back + fade), `wipe` (soft clip from the bottom).
- `stagger` (ms): direct children appear one after another.
- Content already in view on load is shown immediately — no flash, no hidden
  content for server render, search engines or users without JavaScript.
- `prefers-reduced-motion: reduce`: content is simply shown.
