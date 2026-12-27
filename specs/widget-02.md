# widget-02 — Move

Original Kliping design (clean-room). A short set of light movements to do while an AI
agent is writing code or during a focus break.

## Purpose

Get up for one to three minutes without equipment. Light and optional: no scores, no
streaks, no guilt, and **no health or medical claims**.

## Behaviour

- One routine at a time, chosen from a small list (default routine below). Each step
  has a name, a one-line instruction, and a duration in seconds.
- **Start** begins the first step with a countdown; when a step ends the next one starts
  automatically. **Pause/Resume**, **Skip step**, and **Stop** are always available.
- At the end: a short "Done" screen and **Start again**. Nothing is recorded.
- A visible note on the card: "Light movement only. Stop if anything hurts."
- No storage: closing the card ends the routine.

Default routine (about 2 minutes):

| Step | Seconds | Instruction |
|---|---|---|
| Shoulder rolls | 20 | Roll both shoulders slowly backwards, then forwards. |
| Neck turns | 20 | Turn your head gently left and right. Keep it slow. |
| Wrist circles | 20 | Circle both wrists, then shake out your hands. |
| Squats | 30 | Stand up and do slow squats at your own pace. |
| Wall push-ups | 30 | Hands on a wall, lean in and push back. |

## API (`MoveRoutine.vue`)

| Prop | Type | Default | Description |
|---|---|---|---|
| `steps` | `MoveStep[]` | default routine | Steps of the routine (`{ name, instruction, seconds }`). |

| Emit | Payload | When |
|---|---|---|
| `done` | — | The last step finished. |
| `stop` | — | The user stopped early. |

## Accessibility

- Current step name and countdown in a `role="timer"` region; step changes are
  announced politely.
- Progress shown as "Step n of m" text, not colour alone.
- `prefers-reduced-motion`: no progress bar animation.

## Tests

Pure stepping logic (`routine.ts`): start, tick through steps, skip, pause/resume,
done, stop.
