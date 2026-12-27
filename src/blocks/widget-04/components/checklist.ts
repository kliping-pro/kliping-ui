// Logika murni daftar rutinitas harian (specs/widget-04.md) — tanpa Vue, mudah diuji.

export type RoutineList = 'morning' | 'evening'

export interface RoutineItem {
  /** Stable id of the item. */
  id: string
  /** Text shown next to the checkbox. */
  label: string
}

export interface RoutineState {
  /** Local day the ticks belong to, `YYYY-MM-DD`. */
  day: string
  items: Record<RoutineList, RoutineItem[]>
  /** Ids ticked today. */
  done: string[]
}

export const MAX_ITEMS = 12
export const MAX_LABEL = 60

export const DEFAULT_ITEMS: Record<RoutineList, string[]> = {
  morning: ['Drink a glass of water', 'Wash your face', 'Sunscreen', 'Stretch for a minute'],
  evening: ['Screens off 30 minutes before bed', 'Wash your face', 'Moisturizer', 'Write down tomorrow\'s first task'],
}

export function dayOf(time: number): string {
  const d = new Date(time)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const toItems = (list: RoutineList, labels: string[]) => labels.map((label, i) => ({ id: `${list}-${i + 1}`, label }))

export function initialState(now: number): RoutineState {
  return { day: dayOf(now), items: { morning: toItems('morning', DEFAULT_ITEMS.morning), evening: toItems('evening', DEFAULT_ITEMS.evening) }, done: [] }
}

/** A new local day clears the ticks; the items stay. */
export function rollover(s: RoutineState, now: number): RoutineState {
  const today = dayOf(now)
  return s.day === today ? s : { ...s, day: today, done: [] }
}

export function toggle(s: RoutineState, id: string, now: number): RoutineState {
  const current = rollover(s, now)
  return { ...current, done: current.done.includes(id) ? current.done.filter(d => d !== id) : [...current.done, id] }
}

/** Adds an item; returns the state unchanged when the label is empty, a duplicate, or the list is full. */
export function addItem(s: RoutineState, list: RoutineList, label: string, now: number): RoutineState {
  const text = label.trim().replace(/\s+/g, ' ').slice(0, MAX_LABEL)
  const items = s.items[list]
  if (!text || items.length >= MAX_ITEMS || items.some(i => i.label.toLowerCase() === text.toLowerCase()))
    return s
  return { ...s, items: { ...s.items, [list]: [...items, { id: `${list}-${now.toString(36)}`, label: text }] } }
}

export function removeItem(s: RoutineState, list: RoutineList, id: string): RoutineState {
  return { ...s, items: { ...s.items, [list]: s.items[list].filter(i => i.id !== id) }, done: s.done.filter(d => d !== id) }
}

export function progress(s: RoutineState, list: RoutineList): { done: number, total: number } {
  const items = s.items[list]
  return { done: items.filter(i => s.done.includes(i.id)).length, total: items.length }
}

function readItems(raw: unknown, list: RoutineList, fallback: RoutineItem[]): RoutineItem[] {
  if (!Array.isArray(raw))
    return fallback
  const seen = new Set<string>()
  return raw.filter((i): i is RoutineItem => {
    const ok = !!i && typeof i.id === 'string' && /^[\w-]{1,40}$/.test(i.id) && i.id.startsWith(list) && typeof i.label === 'string' && !!i.label.trim() && !seen.has(i.id)
    if (ok)
      seen.add(i.id)
    return ok
  }).slice(0, MAX_ITEMS).map(i => ({ id: i.id, label: i.label.trim().slice(0, MAX_LABEL) }))
}

/** Reads saved state; anything invalid falls back to defaults instead of throwing. */
export function restore(raw: unknown, now: number): RoutineState {
  const fresh = initialState(now)
  const r = raw as Partial<RoutineState> | null
  if (!r || typeof r !== 'object')
    return fresh
  const items = {
    morning: readItems(r.items?.morning, 'morning', fresh.items.morning),
    evening: readItems(r.items?.evening, 'evening', fresh.items.evening),
  }
  const ids = new Set([...items.morning, ...items.evening].map(i => i.id))
  const state: RoutineState = {
    day: typeof r.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.day) ? r.day : fresh.day,
    items,
    done: Array.isArray(r.done) ? [...new Set(r.done.filter((d): d is string => typeof d === 'string' && ids.has(d)))] : [],
  }
  return rollover(state, now)
}
