# spotlight-grid — preview cards that regain color under the cursor

Origin: Kliping (clean-room). Written from the site owner's one-line behavior
description; no third-party source was opened.

## Behavior

- A grid of cards, each with a preview image shown in **grayscale** and
  slightly dimmed.
- A soft **circular spotlight** follows the cursor across the whole grid; inside
  it the images show their real colors. The spotlight can straddle two cards.
- The spotlight **trails** the cursor a little (damping) instead of snapping.
- The **border** of each card lights up in the accent color near the cursor.
- When the cursor leaves the grid, the colors **fade back** to gray (≈0.6 s).
- Devices without hover (touch): images stay in full color — there is no
  cursor to reveal them.
- `prefers-reduced-motion: reduce`: no trailing; the spotlight sits exactly
  under the cursor.
- Cards stay plain links; the effect is decoration (no extra focus stops).

## Props (site component)

`radius` (px, default 220), `softness` (0–1, default 0.6), `damping` (0–1,
default 0.45), `fadeOut` (s, default 0.6).

## Tokens

Border light `--primary`; no raw colors.
