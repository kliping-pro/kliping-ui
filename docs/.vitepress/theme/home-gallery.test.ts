import { describe, expect, it } from 'vitest'
import { fillerBreakpoints, homePage, pageCount } from './home-gallery'

describe('home gallery pagination (UI-9.2)', () => {
  const items = Array.from({ length: 20 }, (_, i) => i)

  it('splits categories into pages of 8', () => {
    expect(pageCount(20, 8)).toBe(3)
    expect(pageCount(8, 8)).toBe(1)
    expect(pageCount(0, 8)).toBe(1)
    expect(homePage(items, 0, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    expect(homePage(items, 2, 8)).toEqual([16, 17, 18, 19])
  })

  it('clamps a page outside the range', () => {
    expect(homePage(items, 9, 8)).toEqual([16, 17, 18, 19])
    expect(homePage(items, -1, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  })
})

describe('home grid fillers', () => {
  it('completes the last row at four and at two columns', () => {
    expect(fillerBreakpoints(8)).toEqual([])
    expect(fillerBreakpoints(7)).toEqual(['sm'])
    expect(fillerBreakpoints(6)).toEqual(['lg', 'lg'])
    expect(fillerBreakpoints(5)).toEqual(['sm', 'lg', 'lg'])
    expect(fillerBreakpoints(4)).toEqual([])
    expect(fillerBreakpoints(0)).toEqual([])
  })

  it('never leaves a gap in the last row', () => {
    for (let n = 1; n <= 12; n++) {
      const f = fillerBreakpoints(n)
      expect((n + f.length) % 4).toBe(0)
      expect((n + f.filter(b => b === 'sm').length) % 2).toBe(0)
    }
  })
})
