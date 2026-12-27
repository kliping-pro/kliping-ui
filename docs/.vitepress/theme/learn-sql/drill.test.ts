import { describe, expect, it } from 'vitest'
import { DRILL_PREDICT, DRILL_WRITE } from './drill'
import {
  addDays,
  buildChoices,
  buildSession,
  checkCloze,
  checkMustWords,
  checkRetype,
  choosable,
  choosePool,
  clozeTarget,
  grade,
  maskExample,
  modeStats,
  normalizeSql,
  progressKey,
  retypeable,
} from './drill-logic'
import { FLASHCARDS } from './flashcards'

let seed = 11
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

describe('spaced repetition', () => {
  it('moves a correct answer up one box and schedules it further away', () => {
    expect(grade(undefined, true, '2026-10-28')).toEqual({ box: 1, due: '2026-10-29' })
    expect(grade({ box: 1, due: '2026-10-28' }, true, '2026-10-28')).toEqual({ box: 2, due: '2026-10-31' })
    expect(grade({ box: 3, due: '2026-10-28' }, true, '2026-10-28')).toEqual({ box: 4, due: '2026-11-11' })
    expect(grade({ box: 5, due: '2026-10-28' }, true, '2026-10-28')).toEqual({ box: 5, due: '2026-11-27' })
  })

  it('sends a wrong answer back to box 1, due tomorrow', () => {
    expect(grade({ box: 4, due: '2026-10-28' }, false, '2026-10-28')).toEqual({ box: 1, due: '2026-10-29' })
  })

  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
  })

  it('puts due items first, oldest first, then new ones, never items not yet due', () => {
    const progress = {
      [progressKey('recall', 'a')]: { box: 2, due: '2026-10-20' },
      [progressKey('recall', 'b')]: { box: 1, due: '2026-10-28' },
      [progressKey('recall', 'c')]: { box: 3, due: '2026-11-05' },
    }
    const s = buildSession('recall', ['a', 'b', 'c', 'd', 'e'], progress, '2026-10-28', 10, random)
    expect(s.slice(0, 2)).toEqual(['a', 'b'])
    expect(s.slice(2).sort()).toEqual(['d', 'e'])
    expect(s).not.toContain('c')
    expect(buildSession('recall', ['a', 'b', 'd', 'e'], progress, '2026-10-28', 3, random)).toHaveLength(3)
  })

  it('counts due, new, learning and mastered items', () => {
    const progress = {
      [progressKey('spot', 'a')]: { box: 5, due: '2026-12-01' },
      [progressKey('spot', 'b')]: { box: 2, due: '2026-10-01' },
    }
    expect(modeStats('spot', ['a', 'b', 'c'], progress, '2026-10-28')).toEqual({ due: 1, fresh: 1, learning: 1, mastered: 1 })
  })
})

describe('answer checks', () => {
  it('ignores case, extra spaces, spaces inside brackets and a final semicolon', () => {
    expect(normalizeSql('select  name\nFROM employees ( x );')).toBe('SELECT NAME FROM EMPLOYEES (X)')
    expect(checkRetype('SELECT name FROM employees;', 'select name\n  from employees').ok).toBe(true)
  })

  it('keeps the case of text inside quotes and points at the first difference', () => {
    expect(checkRetype("WHERE city = 'Jakarta'", "where city = 'jakarta'").ok).toBe(false)
    const r = checkRetype('SELECT name FROM employees', 'SELECT nama FROM employees')
    expect(r.ok).toBe(false)
    expect(r.at).toBe(10)
  })

  it('accepts a cloze answer in any case and spacing', () => {
    expect(checkCloze('GROUP BY', ' group   by ')).toBe(true)
    expect(checkCloze('GROUP BY', 'ORDER BY')).toBe(false)
  })

  it('reports which required words appear', () => {
    expect(checkMustWords(['GROUP BY', 'COUNT(E.ID)'], 'select count( e.id ) from x group  by y')).toEqual([
      { word: 'GROUP BY', found: true },
      { word: 'COUNT(E.ID)', found: true },
    ])
    expect(checkMustWords(['HAVING'], 'select 1')[0].found).toBe(false)
  })

  it('builds four distinct choices that include the answer', () => {
    const c = buildChoices('a', ['a', 'b', 'c', 'd', 'e', 'b'], random)
    expect(c).toHaveLength(4)
    expect(new Set(c).size).toBe(4)
    expect(c).toContain('a')
  })
})

describe('drill material', () => {
  const cloze = FLASHCARDS.filter(c => clozeTarget(c))
  const choose = FLASHCARDS.filter(choosable)

  it('has enough cards for every card-based mode', () => {
    expect(FLASHCARDS.filter(retypeable).length).toBeGreaterThanOrEqual(80)
    expect(cloze.length).toBeGreaterThanOrEqual(120)
    expect(choose.length).toBeGreaterThanOrEqual(100)
  })

  it('blanks a keyword that is really in the example', () => {
    for (const c of cloze) {
      const target = clozeTarget(c)!
      const masked = maskExample(c, target)
      expect(masked, c.id).toContain('____')
      // Jawabannya tidak boleh tersisa di bagian lain contoh.
      expect(new RegExp(`(?<![A-Za-z_])${target.replace(/ /g, '\\s+')}(?![A-Za-z_])`, 'i').test(masked), c.id).toBe(false)
    }
  })

  it('has at least three distractors for every pick-the-tool card', () => {
    for (const c of choose)
      expect(new Set(choosePool(c, FLASHCARDS)).size, c.id).toBeGreaterThanOrEqual(3)
  })

  it('has exactly one correct option for every predict question', () => {
    expect(DRILL_PREDICT.length).toBeGreaterThanOrEqual(25)
    for (const q of DRILL_PREDICT) {
      expect(q.options.filter(o => o === q.answer), q.id).toHaveLength(1)
      expect(new Set(q.options).size, q.id).toBe(q.options.length)
    }
  })

  it('has a reference query that contains every required word of its task', () => {
    expect(DRILL_WRITE.length).toBeGreaterThanOrEqual(12)
    for (const t of DRILL_WRITE)
      expect(checkMustWords(t.must, t.key).every(w => w.found), t.id).toBe(true)
  })

  it('uses unique ids within each source', () => {
    expect(new Set(DRILL_PREDICT.map(q => q.id)).size).toBe(DRILL_PREDICT.length)
    expect(new Set(DRILL_WRITE.map(t => t.id)).size).toBe(DRILL_WRITE.length)
  })
})
