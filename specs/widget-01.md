# widget-01 — Focus timer

Original Kliping design (clean-room, `KLIPING-ROADMAP-CLEAN-ROOM.md`). Written from the
needs of people who code for hours and wait on AI agents; no upstream source.

## Purpose

A small focus timer card: work in focus sessions, take short breaks between them. It is
a calm tool, not a productivity score.

## Behaviour

- Two phases: **Focus** (default 25 min) and **Break** (default 5 min). After every
  4th focus session the break is long (default 15 min).
- Controls: **Start**, **Pause**, **Resume**, **Reset** (back to a fresh focus session),
  **Skip** (end the current phase now).
- When a phase ends, the next one is prepared but **not started automatically**; the
  card shows what comes next and a soft chime plays (unless muted).
- During a break the card can show a suggestion slot (the site uses it to offer
  `widget-02` Move). Nothing is forced.
- Time is stored as an **end timestamp** (`endsAt`, epoch ms), never as a ticking
  counter, so closing and reopening the page shows the correct remaining time. While
  the page is closed nothing runs and no sound plays — the card says so in its docs.
- State is saved in `localStorage` under a configurable key (default
  `kliping:v1:focus-timer`). Storage that is blocked or broken never throws; the timer
  still works for the session.
- Only Start/Pause/Resume/Reset/Skip write to storage — not every second.

## Display

- Large `mm:ss` remaining time, a thin progress ring, the phase label, and
  "Session n of 4" (position in the current set of four).
- Mute toggle for the chime (saved with the state).
- All colours from theme tokens; works in light and dark mode.

## API (`FocusTimer.vue`)

| Prop | Type | Default | Description |
|---|---|---|---|
| `focusMinutes` | number | 25 | Length of a focus session. |
| `breakMinutes` | number | 5 | Length of a short break. |
| `longBreakMinutes` | number | 15 | Length of the break after every 4th session. |
| `storageKey` | string | `kliping:v1:focus-timer` | Where the state is saved; empty string disables saving. |

| Emit | Payload | When |
|---|---|---|
| `phaseEnd` | `{ phase: 'focus' \| 'break', next: 'focus' \| 'break' }` | A phase reached zero or was skipped. |

| Slot | Props | Use |
|---|---|---|
| `break` | — | Extra content shown during a break (e.g. a Move suggestion). |

## System notifications (added 2026-10-27)

- Off by default. A bell button turns them on; the browser's permission prompt appears
  only then, and only while the permission is still undecided.
- The end of a focus or break phase raises one system notification **only when the page is hidden**; when it
  is visible, the chime and the card are enough. A newer notification replaces the
  older one (same tag).
- Blocked or unsupported (no Notification API, Chrome on Android without a service
  worker): nothing breaks, the live region says why. The choice is saved under
  `<storageKey>:notify` and only restored while the permission is still granted.

## Accessibility

- The remaining time is in a `role="timer"` element; phase changes are announced
  through a polite live region ("Focus finished. Break is ready.").
- Buttons have visible text; the mute toggle is a `aria-pressed` button.
- `prefers-reduced-motion`: the ring does not animate between ticks.

## Tests

Timing logic lives in a pure module (`timer.ts`): start, pause, resume, skip,
completion, long break after the 4th session, restore from storage after "closing"
(time travel), broken storage.
