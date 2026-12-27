import { describe, expect, it } from 'vitest'
import { FLASHCARDS } from './flashcards'
import { countByGroup, EXPECTED_COUNTS, filterCards, GROUPS, shuffle } from './flashcards-logic'

const PAGES = ['select', 'where', 'group-by', 'join', 'subquery-cte', 'case-functions', 'window-functions', 'modifying-data', 'indexes-explain', 'ready-for-work', 'cheatsheet']

describe('learn SQL flashcards data', () => {
  it('has 146 syntax cards and 19 traps, per group as in the roadmap', () => {
    expect(countByGroup(FLASHCARDS)).toEqual(EXPECTED_COUNTS)
    expect(filterCards(FLASHCARDS, 'syntax')).toHaveLength(146)
    expect(filterCards(FLASHCARDS, 'traps')).toHaveLength(19)
  })

  it('uses unique ids', () => {
    expect(new Set(FLASHCARDS.map(c => c.id)).size).toBe(FLASHCARDS.length)
  })

  it('gives every card a front, an explanation, an example and its real result', () => {
    for (const c of FLASHCARDS) {
      expect(c.front.trim(), c.id).not.toBe('')
      expect(c.what.trim(), c.id).not.toBe('')
      expect(c.example.trim(), c.id).not.toBe('')
      expect(c.result.trim(), c.id).not.toBe('')
    }
  })

  it('gives every trap a fix and its result, and no fix crashes', () => {
    for (const c of filterCards(FLASHCARDS, 'traps')) {
      expect(c.fix, c.id).toBeTruthy()
      expect(c.fixResult, c.id).toBeTruthy()
      expect(c.fixResult, c.id).not.toMatch(/^ERROR:/m)
    }
  })

  it('tags every function card with a family, and only those', () => {
    for (const c of FLASHCARDS)
      expect(Boolean(c.family), c.id).toBe(c.group === 'functions')
  })

  it('links every card to a chapter of the course', () => {
    for (const c of FLASHCARDS) {
      const m = c.link.href.match(/^\/learn\/sql\/([a-z-]+)#(\S+)$/)
      expect(m, c.id).not.toBeNull()
      expect(PAGES, c.id).toContain(m![1])
      expect(c.link.label.trim(), c.id).not.toBe('')
    }
  })

  it('lists every group exactly once', () => {
    expect(GROUPS.map(g => g.id).sort()).toEqual(Object.keys(EXPECTED_COUNTS).sort())
  })
})

describe('shuffle', () => {
  it('keeps every item and does not change the input', () => {
    const input = [1, 2, 3, 4, 5]
    let seed = 7
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const out = shuffle(input, random)
    expect(out.slice().sort()).toEqual(input)
    expect(input).toEqual([1, 2, 3, 4, 5])
  })
})
