import { describe, expect, it } from 'vitest'
import type { WorkspaceState } from './workspace-tabs'
import { activate, activeTab, arrive, closeAll, closeOthers, closeRight, closeTab, duplicateTab, reopenClosed, togglePin, emptyState, follow, MAX_TABS, moveTab, openTab, restore, setScroll, tabUrl } from './workspace-tabs'

let n = 0
const id = () => `t${++n}`

describe('workspace tabs', () => {
  it('keys tabs by path + lasting query, without transient origin parameters', () => {
    expect(tabUrl('/blocks/docs/hero-01.html', '?from=saved&project=A&view=markdown')).toBe('/blocks/docs/hero-01?view=markdown')
    expect(tabUrl('/components/button', '')).toBe('/components/button')
  })

  it('creates the first tab, then lets the active tab follow navigation', () => {
    let s = follow(emptyState(), '/components/button', 'Button', 't-a')
    expect(s.tabs).toHaveLength(1)
    s = setScroll(s, 't-a', 500)
    s = follow(s, '/components/badge', 'Badge', id())
    expect(s.tabs).toEqual([{ id: 't-a', url: '/components/badge', title: 'Badge', scrollY: 0 }])
  })

  it('opens new tabs right of the active one and activates them', () => {
    let s = follow(emptyState(), '/a', 'A', 'a')
    s = openTab(s, '/b', 'B', 'b')
    s = activate(s, 'a')
    s = openTab(s, '/c', 'C', 'c')
    expect(s.tabs.map(t => t.id)).toEqual(['a', 'c', 'b'])
    expect(activeTab(s)!.id).toBe('c')
  })

  it('closing the active tab activates its right neighbour (or left), never the last tab', () => {
    let s: WorkspaceState = { tabs: ['a', 'b', 'c'].map(x => ({ id: x, url: `/${x}`, title: x, scrollY: 0 })), active: 'b', closed: [] }
    s = closeTab(s, 'b')
    expect(s.active).toBe('c')
    expect(s.closed.map(t => t.id)).toEqual(['b'])
    s = closeTab(s, 'c')
    expect(s.active).toBe('a')
    expect(closeTab(s, 'a')).toBe(s)
  })

  it('keeps at most 20 tabs, dropping the oldest unpinned inactive ones', () => {
    let s = follow(emptyState(), '/0', '0', 'p')
    s = { ...s, tabs: [{ ...s.tabs[0], pinned: true }] }
    for (let i = 1; i <= MAX_TABS + 3; i++)
      s = openTab(s, `/${i}`, `${i}`, `x${i}`)
    expect(s.tabs).toHaveLength(MAX_TABS)
    expect(s.tabs[0].id).toBe('p')
    expect(activeTab(s)!.url).toBe(`/${MAX_TABS + 3}`)
  })

  it('reorders tabs', () => {
    const s: WorkspaceState = { tabs: ['a', 'b', 'c'].map(x => ({ id: x, url: `/${x}`, title: x, scrollY: 0 })), active: 'a', closed: [] }
    expect(moveTab(s, 'a', 2).tabs.map(t => t.id)).toEqual(['b', 'c', 'a'])
    expect(moveTab(s, 'c', -5).tabs.map(t => t.id)).toEqual(['c', 'a', 'b'])
  })

  it('restores safely from broken storage', () => {
    expect(restore(null)).toEqual(emptyState())
    const s = restore({ tabs: [{ id: 'a', url: '/x', title: 'X', scrollY: -4 }, { id: 'a', url: '/dup', title: 'D' }, { id: 'b', url: 'http://evil', title: 'E' }, 7], active: 'zzz', closed: 'no' })
    expect(s).toEqual({ tabs: [{ id: 'a', url: '/x', title: 'X', scrollY: 0 }], active: 'a', closed: [] })
  })

  it('arriving activates a matching tab, otherwise opens a new one without overwriting', () => {
    let s = follow(emptyState(), '/a', 'A', '1')
    s = openTab(s, '/b', 'B', '2')
    expect(arrive(s, '/a', 'A2', '3')).toMatchObject({ active: '1', tabs: [{ url: '/a', title: 'A2' }, { url: '/b' }] })
    const fresh = arrive(s, '/c', 'C', '3')
    expect(fresh.active).toBe('3')
    expect(fresh.tabs.map(t => t.url)).toEqual(['/a', '/b', '/c'])
    expect(arrive(emptyState(), '/a', 'A', '9').tabs).toEqual([{ id: '9', url: '/a', title: 'A', scrollY: 0 }])
  })

  const four = () => ['/b', '/c', '/d'].reduce((s, url, i) => openTab(s, url, url, `${i + 2}`), follow(emptyState(), '/a', '/a', '1'))
  const urls = (s: WorkspaceState) => s.tabs.map(t => t.url)

  it('pins tabs to the left and keeps them there', () => {
    let s = togglePin(four(), '3')
    expect(urls(s)).toEqual(['/c', '/a', '/b', '/d'])
    expect(s.tabs[0].pinned).toBe(true)
    s = togglePin(s, '4')
    expect(urls(s)).toEqual(['/c', '/d', '/a', '/b'])
    expect(urls(moveTab(s, '1', 0))).toEqual(['/c', '/d', '/a', '/b'])
    expect(urls(openTab(activate(s, '3'), '/e', 'E', '9'))).toEqual(['/c', '/d', '/e', '/a', '/b'])
    s = togglePin(s, '3')
    expect(urls(s)).toEqual(['/d', '/c', '/a', '/b'])
    expect(s.tabs[1].pinned).toBeUndefined()
  })

  it('close others / to the right keep pinned tabs and remember closed ones', () => {
    const s = togglePin(four(), '4')
    const others = closeOthers(activate(s, '1'), '2')
    expect(urls(others)).toEqual(['/d', '/b'])
    expect(others.active).toBe('2')
    expect(others.closed.map(t => t.url)).toEqual(['/c', '/a'])
    const right = closeRight(activate(four(), '4'), '2')
    expect(urls(right)).toEqual(['/a', '/b'])
    expect(right.active).toBe('2')
    expect(right.closed.map(t => t.url)).toEqual(['/d', '/c'])
    expect(closeRight(four(), '4')).toEqual(four())
  })

  it('reopens the last closed tab with its scroll position', () => {
    let s = setScroll(four(), '2', 640)
    s = closeTab(activate(s, '1'), '2')
    s = reopenClosed(s, 'r')
    expect(urls(s)).toEqual(['/a', '/b', '/c', '/d'])
    expect(activeTab(s)).toMatchObject({ id: 'r', url: '/b', scrollY: 640 })
    expect(s.closed).toEqual([])
    expect(reopenClosed(s, 'x')).toBe(s)
  })

  it('duplicates a tab next to it, scroll included', () => {
    const s = duplicateTab(setScroll(four(), '1', 300), '1', 'd')
    expect(urls(s)).toEqual(['/a', '/a', '/b', '/c', '/d'])
    expect(activeTab(s)).toMatchObject({ id: 'd', scrollY: 300 })
  })
})

describe('close all', () => {
  const three = () => openTab(openTab(follow(emptyState(), '/a', 'A', '1'), '/b', 'B', '2'), '/c', 'C', '3')

  it('keeps the active tab when nothing is pinned', () => {
    const s = closeAll(activate(three(), '2'))
    expect(s.tabs.map(t => t.id)).toEqual(['2'])
    expect(s.active).toBe('2')
    expect(s.closed.map(t => t.id)).toEqual(['3', '1'])
  })

  it('keeps pinned tabs only, moving to the first pinned one', () => {
    const s = closeAll(togglePin(three(), '2'))
    expect(s.tabs.map(t => t.id)).toEqual(['2'])
    expect(s.active).toBe('2')
  })

  it('is a no-op when only the active tab is open', () => {
    const one = follow(emptyState(), '/a', 'A', '1')
    expect(closeAll(one)).toBe(one)
  })
})
