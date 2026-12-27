import { describe, expect, it } from 'vitest'
import { addGlass, dayOf, goalReached, hourly, initialState, reminderDue, restore, totalMl, undoGlass } from './water'

const at = (h: number, m = 0, day = 23) => new Date(2026, 9, day, h, m).getTime()

describe('water tracker', () => {
  it('adds and undoes glasses and totals them', () => {
    let s = initialState(at(8))
    s = addGlass(addGlass(s, at(9)), at(10))
    expect(totalMl(s)).toBe(500)
    s = undoGlass(s, at(10, 5))
    expect(totalMl(s)).toBe(250)
    expect(undoGlass(undoGlass(s, at(11)), at(11))).toMatchObject({ entries: [] })
  })

  it('reaches the goal at the configured amount', () => {
    let s = { ...initialState(at(8)), goalMl: 500 }
    s = addGlass(s, at(9))
    expect(goalReached(s)).toBe(false)
    s = addGlass(s, at(10))
    expect(goalReached(s)).toBe(true)
  })

  it('starts a new day empty but keeps the settings', () => {
    let s = { ...initialState(at(22)), goalMl: 3000 }
    s = addGlass(s, at(22))
    s = addGlass(s, at(7, 0, 24))
    expect(s.day).toBe(dayOf(at(7, 0, 24)))
    expect(s.entries).toHaveLength(1)
    expect(s.goalMl).toBe(3000)
  })

  it('buckets glasses by hour, clamping early and late ones to the edge bars', () => {
    let s = initialState(at(5))
    for (const t of [at(5, 30), at(10), at(10, 40), at(23, 50)])
      s = addGlass(s, t)
    const bars = hourly(s)
    expect(bars[0]).toEqual({ hour: 6, glasses: 1 })
    expect(bars.find(b => b.hour === 10)!.glasses).toBe(2)
    expect(bars.at(-1)).toEqual({ hour: 23, glasses: 1 })
  })

  it('reminds only when on and after the interval since the last glass or page open', () => {
    const s = { ...addGlass(initialState(at(8)), at(9)), remind: true, remindMinutes: 60 }
    expect(reminderDue(s, at(9, 59), at(8))).toBe(false)
    expect(reminderDue(s, at(10), at(8))).toBe(true)
    expect(reminderDue({ ...s, remind: false }, at(12), at(8))).toBe(false)
    // Halaman baru dibuka jam 11: hitungan mulai dari saat itu, bukan dari gelas jam 9.
    expect(reminderDue(s, at(11, 30), at(11))).toBe(false)
  })

  it('restores safely from broken storage', () => {
    expect(restore(null, at(8))).toEqual(initialState(at(8)))
    const s = restore({ day: 'x', entries: ['a', at(9)], goalMl: -5, glassMl: 99999, remind: 'yes', remindMinutes: 1 }, at(10))
    expect(s).toMatchObject({ entries: [at(9)], goalMl: 2000, glassMl: 250, remind: false, remindMinutes: 60 })
  })
})
