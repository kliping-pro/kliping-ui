# branch-tree — sidebar tree with a trunk and a traced path

Origin: Kliping (clean-room). Written from the site owner's one-line behavior
description; no third-party source was opened.

## Problem

The documentation tree shows folders and pages. A plain list does not show
which folder a page belongs to once the reader scrolls, and the active page
is only marked by its own background.

## Behavior

- Every open folder grows a **trunk**: a thin vertical line under the folder
  icon column, running down past its pages.
- Each page **branches** off the trunk with a short line that bends into the
  page label. The last page ends the trunk at its branch (no tail below).
- The **path to the current page is traced**: the trunk segment from the folder
  down to the current page, and that page's branch, are drawn in the accent
  color. Other segments stay in the border color.
- When the current page changes, the traced path redraws from the top down,
  segment by segment (about 25 ms per row), so the eye follows the line to the
  new pick.
- `prefers-reduced-motion: reduce`: the path switches instantly.
- Lines are decoration only (`aria-hidden`); the tree keeps its treeview roles,
  keyboard and focus behavior.

## Tokens

Lines use `--border`; the traced path uses `--primary`. No raw colors.

## Done when

- Unit tests cover the per-row geometry (index, last, traced/current).
- Playwright: on `/components/button` the rows above Button inside Components
  are traced, rows below are not; light and dark screenshots.
