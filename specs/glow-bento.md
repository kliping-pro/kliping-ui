# glow-bento — feature bento with live artwork, edge light and a click wave

Origin: Kliping (clean-room). Written from the site owner's one-line behavior
description; no third-party source was opened.

## Behavior

- A bento grid of feature cards (some span two columns or two rows).
- Each card carries a small **live artwork** drawn with tokens (CSS/SVG):
  looping, subtle, never essential to understand the card.
- The card **edge lights up** in the accent color where the cursor is, and a
  faint glow follows the cursor inside the card.
- **Click wave**: pressing a card sends a ring expanding from the press point,
  fading out (≈600 ms). Cards are links; the wave plays while navigation starts.
- `prefers-reduced-motion: reduce`: artworks are still, no wave.
- Phone: one column, artworks kept, edge light only on press.

## Tokens

`--primary` for light and wave, `--muted`/`--border` for artwork. No raw colors.
