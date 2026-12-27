# widget-03 — Water

Original Kliping design (clean-room, `KLIPING-ROADMAP-CLEAN-ROOM.md`). A small tracker for
people who forget to drink while working.

## Purpose

Count glasses of water today and see them by hour. The goal is the user's own number —
no health or medical claims, no streaks, no guilt.

## Behaviour

- **+ Glass** adds one glass (default 250 ml) at the current time; **Undo** removes the
  last one added today.
- Daily goal (default 2000 ml) and glass size can be changed in a small settings row.
- Progress: "1,250 of 2,000 ml" and a bar; reaching the goal shows "Goal reached" —
  nothing more.
- **By hour**: a bar per hour from 06:00 to 23:00 with the number of glasses (glasses
  outside that range count in the first/last bar).
- Optional **gentle reminder** (off by default): when on, and no glass was added for
  the chosen interval (default 60 min), the card highlights itself and plays a soft
  chime once — only while the page is open.
- A new local day starts empty; settings stay.
- State saved in `localStorage` (default key `kliping:v1:water`); broken or blocked
  storage never throws.

## API (`WaterTracker.vue`)

| Prop | Type | Default | Description |
|---|---|---|---|
| `storageKey` | string | `kliping:v1:water` | Where the state is saved; empty string disables saving. |

| Emit | Payload | When |
|---|---|---|
| `goal` | — | Today's total reached the goal. |

## System notifications (added 2026-10-27)

- Off by default. A bell button turns them on; the browser's permission prompt appears
  only then, and only while the permission is still undecided.
- A due reminder raises one system notification **only when the page is hidden**; when it
  is visible, the chime and the card are enough. A newer notification replaces the
  older one (same tag).
- Blocked or unsupported (no Notification API, Chrome on Android without a service
  worker): nothing breaks, the live region says why. The choice is saved under
  `<storageKey>:notify` and only restored while the permission is still granted.

## Accessibility

- Total and goal as text; the hourly bars have a text alternative ("3 glasses at 10:00").
- Reminder highlight is not colour-only: the card shows "Time for a glass of water?".
- `prefers-reduced-motion`: no bar animation.

## Tests

Pure logic (`water.ts`): add/undo, day rollover, totals, hourly buckets, reminder due,
restore from broken storage.
