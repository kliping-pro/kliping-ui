// Logika murni pencatat air minum (specs/widget-03.md) — tanpa Vue, mudah diuji.

export interface WaterState {
  /** Local day the entries belong to, `YYYY-MM-DD`. */
  day: string
  /** When each glass was added today (epoch ms), oldest first. */
  entries: number[]
  /** Daily goal in millilitres. */
  goalMl: number
  /** Size of one glass in millilitres. */
  glassMl: number
  /** Whether the gentle reminder is on. */
  remind: boolean
  /** Minutes without a glass before the reminder shows. */
  remindMinutes: number
}

export const FIRST_HOUR = 6
export const LAST_HOUR = 23

/** Local calendar day of a timestamp, `YYYY-MM-DD`. */
export function dayOf(time: number): string {
  const d = new Date(time)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function initialState(now: number): WaterState {
  return { day: dayOf(now), entries: [], goalMl: 2000, glassMl: 250, remind: false, remindMinutes: 60 }
}

/** A new local day starts empty; settings stay. */
export function rollover(s: WaterState, now: number): WaterState {
  const today = dayOf(now)
  return s.day === today ? s : { ...s, day: today, entries: [] }
}

export function addGlass(s: WaterState, now: number): WaterState {
  const current = rollover(s, now)
  return { ...current, entries: [...current.entries, now] }
}

export function undoGlass(s: WaterState, now: number): WaterState {
  const current = rollover(s, now)
  return { ...current, entries: current.entries.slice(0, -1) }
}

export const totalMl = (s: WaterState) => s.entries.length * s.glassMl

export const goalReached = (s: WaterState) => totalMl(s) >= s.goalMl

/** Glasses per hour from FIRST_HOUR to LAST_HOUR; earlier/later glasses go to the edge bars. */
export function hourly(s: WaterState): { hour: number, glasses: number }[] {
  const bars = Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => ({ hour: FIRST_HOUR + i, glasses: 0 }))
  for (const time of s.entries) {
    const hour = Math.min(LAST_HOUR, Math.max(FIRST_HOUR, new Date(time).getHours()))
    bars[hour - FIRST_HOUR].glasses++
  }
  return bars
}

/**
 * Whether the gentle reminder is due: on, and no glass for `remindMinutes` —
 * counted from the last glass, or from `since` (when the page opened) if none yet today.
 */
export function reminderDue(s: WaterState, now: number, since: number): boolean {
  if (!s.remind)
    return false
  const last = s.entries.at(-1) ?? since
  return now - Math.max(last, since) >= s.remindMinutes * 60_000
}

const positive = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max

/** Reads saved state; anything invalid starts fresh instead of throwing. */
export function restore(raw: unknown, now: number): WaterState {
  const fresh = initialState(now)
  const r = raw as Partial<WaterState> | null
  if (!r || typeof r !== 'object')
    return fresh
  const state: WaterState = {
    day: typeof r.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.day) ? r.day : fresh.day,
    entries: Array.isArray(r.entries) ? r.entries.filter(t => positive(t, 0, Number.MAX_SAFE_INTEGER)).slice(-100) : [],
    goalMl: positive(r.goalMl, 250, 10_000) ? r.goalMl : fresh.goalMl,
    glassMl: positive(r.glassMl, 50, 1000) ? r.glassMl : fresh.glassMl,
    remind: r.remind === true,
    remindMinutes: positive(r.remindMinutes, 15, 240) ? r.remindMinutes : fresh.remindMinutes,
  }
  return rollover(state, now)
}
