import { describe, expect, it } from 'vitest'
import { activeIndex, agentPrompt, categoryChips, exploreQuery, feedItems, filterFeed, indexOf, isMounted, parseExploreQuery } from './explore-feed'

describe('explore query', () => {
  it('defaults to blocks and rejects unknown sections or unsafe items', () => {
    expect(parseExploreQuery('')).toEqual({ section: 'blocks', item: '', category: '', q: '' })
    expect(parseExploreQuery('?section=variants&item=accordion-01')).toEqual({ section: 'variants', item: 'accordion-01', category: '', q: '' })
    expect(parseExploreQuery('?section=components&item=button&category=inputs')).toEqual({ section: 'components', item: 'button', category: 'inputs', q: '' })
    expect(parseExploreQuery('?section=admin&item=<script>&category=../x')).toEqual({ section: 'blocks', item: '', category: '', q: '' })
  })
  it('round-trips, with the filter only when set', () => {
    expect(parseExploreQuery(`?${exploreQuery('variants', 'card-09')}`)).toEqual({ section: 'variants', item: 'card-09', category: '', q: '' })
    expect(exploreQuery('blocks', 'hero-01')).toBe('section=blocks&item=hero-01')
    const q = exploreQuery('blocks', 'hero-01', { category: 'hero', q: '  dark  form ' })
    expect(q).toBe('section=blocks&item=hero-01&category=hero&q=dark+form')
    expect(parseExploreQuery(`?${q}`)).toEqual({ section: 'blocks', item: 'hero-01', category: 'hero', q: 'dark form' })
    expect(parseExploreQuery(`?q=${'x'.repeat(200)}`).q).toHaveLength(60)
  })
})

describe('feed position', () => {
  it('finds the item or falls back to the first screen', () => {
    expect(indexOf(['a', 'b', 'c'], 'c')).toBe(2)
    expect(indexOf(['a', 'b', 'c'], 'zzz')).toBe(0)
    expect(indexOf(['a'], '')).toBe(0)
  })
  it('rounds the scroll position to a screen and clamps it', () => {
    expect(activeIndex(0, 700, 10)).toBe(0)
    expect(activeIndex(1049, 700, 10)).toBe(1)
    expect(activeIndex(1051, 700, 10)).toBe(2)
    expect(activeIndex(99999, 700, 10)).toBe(9)
    expect(activeIndex(-50, 700, 10)).toBe(0)
    expect(activeIndex(100, 0, 10)).toBe(0)
  })
  it('mounts only the previous, current, and next previews', () => {
    const mounted = Array.from({ length: 10 }, (_, i) => i).filter(i => isMounted(i, 4))
    expect(mounted).toEqual([3, 4, 5])
  })
})

describe('agentPrompt', () => {
  it('names the item, the fallback command, and the docs', () => {
    const prompt = agentPrompt('block', 'hero-01', 'https://kliping.pro/blocks/docs/hero-01', 'npx kliping@latest add hero-01')
    expect(prompt).toContain('Kliping block "hero-01"')
    expect(prompt).toContain('npx kliping@latest add hero-01')
    expect(prompt).toContain('https://kliping.pro/blocks/docs/hero-01')
  })
})

describe('feedItems', () => {
  it('keeps category order and lists each item once (an item listed twice appears once)', () => {
    expect(feedItems([{ items: ['b', 'c'] }, { items: ['a', 'b'] }, { items: ['c', 'd'] }])).toEqual(['b', 'c', 'a', 'd'])
  })
})

describe('openPopOut', () => {
  it('uses Document Picture-in-Picture when available and fills it with one iframe', async () => {
    const { openPopOut } = await import('./pop-out')
    const pipDoc = document.implementation.createHTMLDocument('')
    const pipWindow = { document: pipDoc, close: () => {} } as unknown as Window
    let requested: unknown
    const main = { name: '', documentPictureInPicture: { window: null, requestWindow: async (o: unknown) => { requested = o; return pipWindow } }, open: () => { throw new Error('popup must not be used') } } as unknown as Window
    const result = await openPopOut(main, '/explore/pop?section=blocks&item=hero-01', 'Kliping Explore')
    expect(result).toBe(pipWindow)
    expect(requested).toEqual({ width: 420, height: 760 })
    expect(main.name).toBe('kliping-main')
    const frame = pipDoc.querySelector('iframe')!
    expect(frame.getAttribute('src')).toBe('/explore/pop?section=blocks&item=hero-01')
    expect(frame.title).toBe('Kliping Explore')
    expect(pipDoc.title).toBe('Kliping Explore')
  })

  it('falls back to a popup window elsewhere', async () => {
    const { openPopOut } = await import('./pop-out')
    const calls: unknown[][] = []
    const main = { name: '', open: (...args: unknown[]) => { calls.push(args); return null } } as unknown as Window
    await openPopOut(main, '/explore/pop', 'Kliping Explore')
    expect(calls).toEqual([['/explore/pop', 'kliping-explore-pop', 'popup,width=420,height=760']])
    expect(main.name).toBe('kliping-main')
  })
})

describe('filter (UI-6.4)', () => {
  const cats = [
    { slug: 'promo', name: 'Promo', items: ['hero-01', 'login-02'] },
    { slug: 'hero', name: 'Hero', items: ['hero-01', 'hero-02'] },
    { slug: 'login', name: 'Login', items: ['login-01', 'login-02'] },
    { slug: 'empty', name: 'Empty', items: [] },
  ]
  const describe2 = (n: string) => (n === 'login-02' ? 'Sign in form with a dark side panel.' : '')

  it('lists categories that have items, with counts', () => {
    expect(categoryChips(cats).map(c => `${c.slug}:${c.count}`)).toEqual(['promo:2', 'hero:2', 'login:2'])
  })
  it('narrows the feed to a category and to every search word', () => {
    expect(filterFeed(cats, { category: '', q: '' })).toEqual(['hero-01', 'login-02', 'hero-02', 'login-01'])
    expect(filterFeed(cats, { category: 'login', q: '' })).toEqual(['login-01', 'login-02'])
    expect(filterFeed(cats, { category: '', q: 'login' })).toEqual(['login-02', 'login-01'])
    expect(filterFeed(cats, { category: '', q: 'dark form' }, describe2)).toEqual(['login-02'])
    expect(filterFeed(cats, { category: 'hero', q: 'dark' }, describe2)).toEqual([])
    expect(filterFeed(cats, { category: 'nope', q: '' })).toEqual([])
  })
})
