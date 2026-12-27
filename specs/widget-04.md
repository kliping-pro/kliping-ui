# widget-04 — Routine

Original Kliping design (clean-room). A daily checklist for small routines — morning and
evening — such as skincare, stretching, or switching screens off.

## Purpose

Tick off the same few things each day. Calm and personal: no scores, no streaks, no
health claims.

## Behaviour

- Two lists: **Morning** and **Evening** (tabs). Each item can be ticked for today.
- Progress per list: "3 of 5 done today".
- Items can be **added** (text, max 60 characters) and **removed**; at most 12 per list.
- Ticks reset at the start of a new local day; the items themselves stay.
- Default items:
  - Morning: Drink a glass of water · Wash your face · Sunscreen · Stretch for a minute
  - Evening: Screens off 30 minutes before bed · Wash your face · Moisturizer · Write
    down tomorrow's first task
- State saved in `localStorage` (default key `kliping:v1:routine`); broken or blocked
  storage never throws.

## API (`RoutineChecklist.vue`)

| Prop | Type | Default | Description |
|---|---|---|---|
| `storageKey` | string | `kliping:v1:routine` | Where the state is saved; empty string disables saving. |

| Emit | Payload | When |
|---|---|---|
| `complete` | `{ list: 'morning' \| 'evening' }` | Every item in a list is ticked. |

## Accessibility

- Items are real checkboxes with labels; remove buttons name their item.
- Tabs follow the tab pattern (`role="tablist"`, `aria-selected`).

## Tests

Pure logic (`checklist.ts`): toggle, add (trim, limit, duplicates), remove, day rollover
keeps items and clears ticks, restore from broken storage.
