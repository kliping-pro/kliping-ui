# Stat cards (`stat-01` … `stat-04`)

Original Kliping variants (clean-room). Written from what a dashboard needs, before any code.

## Purpose

A dashboard opens with a row of key numbers (KPIs) that a reader takes in within a
few seconds: what is the number, is it good, which way is it moving. These cards fill
the small (S, 3 columns) and medium (M, 4 columns) slots of the Block and Template
Builders, four in a row on wide screens.

## Shared rules

- One card per variant, `w-full`, built on the `card` component; it fills whatever
  width it gets and never sets a fixed width.
- Content order, top to bottom: label → value → context (trend, goal, or line).
- Value: large, `tabular-nums`, one line; the label is short and muted.
- Colours only from theme tokens. Rising is `text-primary`, falling is
  `text-destructive`; the direction is also given by an icon and by words, never by
  colour alone.
- Sample data is fictional and in English; numbers are formatted with
  `Intl.NumberFormat('en-US')`.
- No external chart library; a trend line is a small inline SVG.
- Accessible: the trend reads as text ("Up 12.5% from last month"); decorative icons
  and the sparkline are `aria-hidden`, the sparkline has a text summary.

## Variants

| Name | Shows | Context |
|---|---|---|
| `stat-01` | Revenue | change vs last month with an up/down icon, plus one muted sentence |
| `stat-02` | Active users | a token-coloured icon tile beside the label; small note under the value |
| `stat-03` | Monthly goal | progress bar (`progress` component) toward a goal, percent and remaining amount |
| `stat-04` | Orders | sparkline of the last 12 points drawn as an SVG polyline stretched to the card width, with a round dot on the last point |

## Builder metadata

`src/registry/builder-slots.json`: sizes `S` and `M`; group **Stats** in the library.
Template Builder Dashboard starters begin with a row of four stat cards (R6: KPI →
trends → detail → table). When the first row of a dashboard holds no stat card, the
builder offers **Start with KPIs**, which inserts such a row at the top.
