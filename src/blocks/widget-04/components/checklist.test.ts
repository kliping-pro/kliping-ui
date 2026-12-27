import { describe, expect, it } from 'vitest'
import { addItem, initialState, MAX_ITEMS, progress, removeItem, restore, toggle } from './checklist'

const at = (h: number, day = 23) => new Date(2026, 9, day, h).getTime()

describe('routine checklist', () => {
  it('ticks and unticks items and reports progress per list', () => {
    let s = initialState(at(7))
    expect(progress(s, 'morning')).toEqual({ done: 0, total: 4 })
    s = toggle(s, 'morning-1', at(7))
    s = toggle(s, 'morning-2', at(7))
    expect(progress(s, 'morning')).toEqual({ done: 2, total: 4 })
    s = toggle(s, 'morning-1', at(8))
    expect(progress(s, 'morning')).toEqual({ done: 1, total: 4 })
    expect(progress(s, 'evening')).toEqual({ done: 0, total: 4 })
  })

  it('adds trimmed items and refuses empty, duplicate, or too many', () => {
    let s = initialState(at(7))
    s = addItem(s, 'evening', '  Read   ten pages ', at(7))
    expect(s.items.evening.at(-1)!.label).toBe('Read ten pages')
    expect(addItem(s, 'evening', 'read TEN pages', at(8))).toBe(s)
    expect(addItem(s, 'evening', '   ', at(8))).toBe(s)
    for (let i = 0; i < 20; i++)
      s = addItem(s, 'morning', `Item ${i}`, at(7) + i)
    expect(s.items.morning).toHaveLength(MAX_ITEMS)
  })

  it('removes an item together with its tick', () => {
    let s = toggle(initialState(at(7)), 'morning-3', at(7))
    s = removeItem(s, 'morning', 'morning-3')
    expect(s.items.morning.map(i => i.id)).not.toContain('morning-3')
    expect(s.done).toEqual([])
  })

  it('clears ticks on a new day but keeps the items', () => {
    let s = addItem(toggle(initialState(at(7)), 'morning-1', at(7)), 'morning', 'Make the bed', at(7))
    s = restore(JSON.parse(JSON.stringify(s)), at(7, 24))
    expect(s.done).toEqual([])
    expect(s.items.morning.at(-1)!.label).toBe('Make the bed')
  })

  it('restores safely from broken storage', () => {
    expect(restore('nope', at(7))).toEqual(initialState(at(7)))
    const s = restore({ items: { morning: [{ id: 'evening-1', label: 'wrong list' }, { id: 'morning-9', label: 'ok' }], evening: 'bad' }, done: ['morning-9', 'ghost'] }, at(7))
    expect(s.items.morning).toEqual([{ id: 'morning-9', label: 'ok' }])
    expect(s.items.evening).toHaveLength(4)
    expect(s.done).toEqual(['morning-9'])
  })
})
