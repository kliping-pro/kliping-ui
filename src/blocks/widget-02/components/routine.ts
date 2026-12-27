// Logika murni rutinitas Move (specs/widget-02.md) — tanpa Vue, mudah diuji.

export interface MoveStep {
  /** Short name of the movement. */
  name: string
  /** One-line instruction shown under the name. */
  instruction: string
  /** How long the step lasts. */
  seconds: number
}

export type MoveStatus = 'idle' | 'running' | 'paused' | 'done'

export interface MoveState {
  status: MoveStatus
  index: number
  endsAt: number | null
  remainingMs: number
}

export const DEFAULT_STEPS: MoveStep[] = [
  { name: 'Shoulder rolls', instruction: 'Roll both shoulders slowly backwards, then forwards.', seconds: 20 },
  { name: 'Neck turns', instruction: 'Turn your head gently left and right. Keep it slow.', seconds: 20 },
  { name: 'Wrist circles', instruction: 'Circle both wrists, then shake out your hands.', seconds: 20 },
  { name: 'Squats', instruction: 'Stand up and do slow squats at your own pace.', seconds: 30 },
  { name: 'Wall push-ups', instruction: 'Hands on a wall, lean in and push back.', seconds: 30 },
]

export const idle = (): MoveState => ({ status: 'idle', index: 0, endsAt: null, remainingMs: 0 })

export const totalSeconds = (steps: readonly MoveStep[]) => steps.reduce((n, s) => n + s.seconds, 0)

export function stepRemaining(s: MoveState, now: number): number {
  return s.endsAt === null ? s.remainingMs : Math.max(0, s.endsAt - now)
}

function runStep(steps: readonly MoveStep[], index: number, now: number): MoveState {
  if (index >= steps.length)
    return { status: 'done', index: steps.length - 1, endsAt: null, remainingMs: 0 }
  const ms = steps[index].seconds * 1000
  return { status: 'running', index, endsAt: now + ms, remainingMs: ms }
}

export function startRoutine(steps: readonly MoveStep[], now: number): MoveState {
  return steps.length ? runStep(steps, 0, now) : { ...idle(), status: 'done' }
}

export function pauseRoutine(s: MoveState, now: number): MoveState {
  return s.status === 'running' ? { ...s, status: 'paused', remainingMs: stepRemaining(s, now), endsAt: null } : s
}

export function resumeRoutine(s: MoveState, now: number): MoveState {
  return s.status === 'paused' ? { ...s, status: 'running', endsAt: now + s.remainingMs } : s
}

export function skipStep(s: MoveState, steps: readonly MoveStep[], now: number): MoveState {
  return s.status === 'running' || s.status === 'paused' ? runStep(steps, s.index + 1, now) : s
}

/** Moves to the next step when the current one reached zero; returns whether the step changed. */
export function tickRoutine(s: MoveState, steps: readonly MoveStep[], now: number): { state: MoveState, changed: boolean } {
  if (s.status === 'running' && stepRemaining(s, now) <= 0)
    return { state: runStep(steps, s.index + 1, now), changed: true }
  return { state: s, changed: false }
}
