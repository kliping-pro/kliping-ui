// Logika murni timer fokus (specs/widget-01.md) — tanpa Vue, mudah diuji.
// Waktu disimpan sebagai `endsAt` (epoch ms), bukan hitungan yang berdetak:
// membuka halaman lagi menghitung sisa waktu dari jam sekarang.

export type FocusPhase = 'focus' | 'break'

export interface FocusDurations {
  focusMs: number
  breakMs: number
  longBreakMs: number
}

export interface FocusState {
  phase: FocusPhase
  /** Session number within the current set of four (1–4). */
  session: number
  /** Whether the current break is the long one after the 4th session. */
  long: boolean
  /** When the running phase ends (epoch ms); null when paused or not started. */
  endsAt: number | null
  /** Remaining time while paused or not started (ms). */
  remainingMs: number
  /** Whether the end-of-phase chime is muted. */
  muted: boolean
}

export const SESSIONS_PER_SET = 4

export function durationsFromMinutes(focus: number, shortBreak: number, longBreak: number): FocusDurations {
  const ms = (minutes: number) => Math.max(1, Math.round(minutes * 60_000))
  return { focusMs: ms(focus), breakMs: ms(shortBreak), longBreakMs: ms(longBreak) }
}

export function initialState(d: FocusDurations, muted = false): FocusState {
  return { phase: 'focus', session: 1, long: false, endsAt: null, remainingMs: d.focusMs, muted }
}

export const isRunning = (s: FocusState) => s.endsAt !== null

export function remaining(s: FocusState, now: number): number {
  return s.endsAt === null ? s.remainingMs : Math.max(0, s.endsAt - now)
}

/** Total length of the current phase, for the progress ring. */
export function phaseLength(s: FocusState, d: FocusDurations): number {
  return s.phase === 'focus' ? d.focusMs : s.long ? d.longBreakMs : d.breakMs
}

export function start(s: FocusState, now: number): FocusState {
  return isRunning(s) ? s : { ...s, endsAt: now + s.remainingMs }
}

export function pause(s: FocusState, now: number): FocusState {
  return isRunning(s) ? { ...s, remainingMs: remaining(s, now), endsAt: null } : s
}

export function reset(s: FocusState, d: FocusDurations): FocusState {
  return initialState(d, s.muted)
}

/** Ends the current phase and prepares the next one, not started. */
export function advance(s: FocusState, d: FocusDurations): FocusState {
  if (s.phase === 'focus') {
    const long = s.session >= SESSIONS_PER_SET
    return { ...s, phase: 'break', long, endsAt: null, remainingMs: long ? d.longBreakMs : d.breakMs }
  }
  return { ...s, phase: 'focus', session: s.long ? 1 : s.session + 1, long: false, endsAt: null, remainingMs: d.focusMs }
}

/** Checks the clock: a running phase that reached zero moves to the next phase. */
export function tick(s: FocusState, d: FocusDurations, now: number): { state: FocusState, ended: FocusPhase | null } {
  if (isRunning(s) && remaining(s, now) <= 0)
    return { state: advance(s, d), ended: s.phase }
  return { state: s, ended: null }
}

/** Reads saved state; anything invalid starts fresh instead of throwing. */
export function restore(raw: unknown, d: FocusDurations): FocusState {
  const r = raw as Partial<FocusState> | null
  const fresh = initialState(d, r?.muted === true)
  if (!r || typeof r !== 'object')
    return fresh
  const phaseOk = r.phase === 'focus' || r.phase === 'break'
  const sessionOk = Number.isInteger(r.session) && r.session! >= 1 && r.session! <= SESSIONS_PER_SET
  const endsOk = r.endsAt === null || (typeof r.endsAt === 'number' && Number.isFinite(r.endsAt))
  const remainingOk = typeof r.remainingMs === 'number' && Number.isFinite(r.remainingMs) && r.remainingMs >= 0
  if (!phaseOk || !sessionOk || !endsOk || !remainingOk)
    return fresh
  return { phase: r.phase!, session: r.session!, long: r.long === true, endsAt: r.endsAt ?? null, remainingMs: r.remainingMs!, muted: r.muted === true }
}

/** `mm:ss`, rounded up so the display never shows 00:00 before the end. */
export function formatTime(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}
