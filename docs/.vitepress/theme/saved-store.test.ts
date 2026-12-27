import { describe, expect, it } from 'vitest'
import { readArrival } from './origin'
import { PAGE_CANDIDATES, resolveItemPages } from './item-pages'
import { entryHref, groupByProject, MAX_ENTRIES, mergeLegacy, parseShareQuery, readStored, shareQuery, toEntry } from './saved-store'

const NOW = 1_700_000_000_000

describe('readStored', () => {
  it('reads valid entries and drops invalid ones, keeping the first of duplicates', () => {
    const text = JSON.stringify([
      { name: 'button', anchor: 'usage', project: ' Dashboard ', note: ' sidebar ', savedAt: 1 },
      { name: 'button', project: 'Other', savedAt: 2 },
      { name: '../etc', savedAt: 3 },
      { name: 'hero-01', anchor: 'bad anchor!', savedAt: 4 },
      42,
      null,
    ])
    expect(readStored(text, NOW)).toEqual([
      { name: 'button', anchor: 'usage', project: 'Dashboard', note: 'sidebar', savedAt: 1 },
      { name: 'hero-01', savedAt: 4 },
    ])
  })

  it('treats broken or missing storage as empty', () => {
    expect(readStored(null)).toEqual([])
    expect(readStored('{not json')).toEqual([])
    expect(readStored('{"name":"button"}')).toEqual([])
  })

  it('caps note and project length and the number of entries', () => {
    const entry = toEntry({ name: 'button', note: 'x'.repeat(500), project: 'p'.repeat(100), savedAt: 1 })!
    expect(entry.note).toHaveLength(140)
    expect(entry.project).toHaveLength(40)
    const many = JSON.stringify(Array.from({ length: MAX_ENTRIES + 20 }, (_, i) => `item-${i}`))
    expect(readStored(many, NOW)).toHaveLength(MAX_ENTRIES)
  })
})

describe('mergeLegacy', () => {
  it('moves the old "Start setup" names behind the current entries without duplicates', () => {
    const current = [{ name: 'button', savedAt: 1, project: 'A' }]
    expect(mergeLegacy(current, JSON.stringify(['button', 'hero-01', 'not valid name']), NOW)).toEqual([
      { name: 'button', savedAt: 1, project: 'A' },
      { name: 'hero-01', savedAt: NOW },
    ])
  })
})

describe('groupByProject', () => {
  it('groups by project alphabetically, ungrouped last, keeping entry order', () => {
    const groups = groupByProject([
      { name: 'a', savedAt: 1 },
      { name: 'b', savedAt: 2, project: 'Zeta' },
      { name: 'c', savedAt: 3, project: 'Alpha' },
      { name: 'd', savedAt: 4, project: 'Zeta' },
    ])
    expect(groups.map(g => [g.project, g.entries.map(e => e.name)])).toEqual([
      ['Alpha', ['c']],
      ['Zeta', ['b', 'd']],
      ['', ['a']],
    ])
  })
})

describe('share links', () => {
  it('round-trips names and project', () => {
    const query = shareQuery([{ name: 'button', savedAt: 1 }, { name: 'hero-01', savedAt: 2 }], 'Client A')
    expect(parseShareQuery(`?${query}`)).toEqual({ names: ['button', 'hero-01'], project: 'Client A' })
  })

  it('ignores invalid names and returns null without a list', () => {
    expect(parseShareQuery('?items=button,,<script>,button,hero-01')).toEqual({ names: ['button', 'hero-01'], project: '' })
    expect(parseShareQuery('?project=x')).toBeNull()
    expect(parseShareQuery('?items=%3Cscript%3E')).toBeNull()
  })
})

describe('entryHref', () => {
  it('marks the origin and keeps the saved section', () => {
    expect(entryHref('/blocks/docs/hero-01', { anchor: 'usage' }, 'Client A')).toBe('/blocks/docs/hero-01?from=saved&project=Client+A#usage')
    expect(entryHref('/components/button', {})).toBe('/components/button?from=saved')
  })
})

describe('readArrival', () => {
  it('accepts only known origins', () => {
    expect(readArrival('?from=saved&project=Client%20A')).toMatchObject({ from: 'saved', project: 'Client A' })
    expect(readArrival('?from=evil')).toMatchObject({ from: null, project: '' })
    expect(readArrival('')).toEqual({ from: null, project: '', section: '', item: '' })
  })
})

describe('resolveItemPages', () => {
  it('prefers the documentation page and returns null when there is none', () => {
    const existing = new Set(['/components/button', '/blocks/docs/hero-01', '/variants/docs/accordion-01', '/hooks/use-boolean'])
    expect(resolveItemPages(['button', 'hero-01', 'accordion-01', 'use-boolean', 'highlight-code'], p => existing.has(p))).toEqual({
      'button': '/components/button',
      'hero-01': '/blocks/docs/hero-01',
      'accordion-01': '/variants/docs/accordion-01',
      'use-boolean': '/hooks/use-boolean',
      'highlight-code': null,
    })
  })

  it('never points at a preview page (layout: false)', () => {
    expect(PAGE_CANDIDATES.some(c => /^\/(blocks|variants|charts)\/\{name\}$/.test(c))).toBe(false)
  })
})

describe('backLink', () => {
  it('returns to the same project in Saved and the same screen in Explore', async () => {
    const { backLink } = await import('./origin')
    expect(backLink(readArrival('?from=saved&project=Client%20A'))).toEqual({ label: 'Back to Saved · Client A', href: '/saved?project=Client%20A' })
    expect(backLink(readArrival('?from=explore&section=variants&item=accordion-01'))).toEqual({ label: 'Back to Discover', href: '/explore?section=variants&item=accordion-01' })
    expect(backLink(readArrival('?from=explore&item=<x>'))).toEqual({ label: 'Back to Discover', href: '/explore' })
    expect(backLink(readArrival(''))).toBeNull()
  })
})
