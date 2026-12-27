import { describe, expect, it } from 'vitest'
import { asciiField, fillerBreakpoints, homePage, pageCount } from './home-gallery'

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

describe('home background pattern', () => {
  const blobs = [{ x: 0.9, y: 0.2, rx: 0.3, ry: 0.4, weight: 1 }, { x: 0.5, y: 0.5, rx: 0.2, ry: 0.3, weight: -1 }]

  it('is deterministic, so the server and the browser render the same text', () => {
    expect(asciiField(80, 20, blobs, 'KLIPING')).toEqual(asciiField(80, 20, blobs, 'KLIPING'))
    expect(asciiField(80, 20, blobs, 'KLIPING', 1)).not.toEqual(asciiField(80, 20, blobs, 'KLIPING', 2))
  })

  it('keeps both layers on the same grid', () => {
    const field = asciiField(80, 20, blobs, 'KLIPING')
    const marks = field.marks.split('\n')
    const letters = field.letters.split('\n')
    expect(marks).toHaveLength(20)
    expect(letters).toHaveLength(20)
    for (let r = 0; r < 20; r++) {
      for (let c = 0; c < 80; c++)
        expect(marks[r][c] === undefined || marks[r][c] === ' ' || letters[r][c] === undefined || letters[r][c] === ' ').toBe(true)
    }
  })

  it('spells the word by column in the dense patch and stays clear where the weight is negative', () => {
    const field = asciiField(80, 20, blobs, 'KLIPING')
    const letters = field.letters.split('\n')
    const used = letters.join('').replace(/ /g, '')
    expect(used.length).toBeGreaterThan(20)
    for (const row of letters) {
      ;[...row].forEach((ch, c) => ch !== ' ' && expect(ch).toBe('KLIPING'[c % 7]))
    }
    // Pusat petak negatif (tempat judul) kosong dari huruf.
    expect(letters[10]?.[40] ?? ' ').toBe(' ')
    expect(field.marks).not.toMatch(/[^ ·:+\n]/)
  })
})
