import { describe, expect, it } from 'vitest'
import type { Workspace } from './workspace-groups'
import { dropPage, emptyPane, GROUP_TABS, mainToPane, newWindowFeatures, openMain, paneClose, paneFollow, paneMove, paneOpen, paneToMain, restoreMainLimited, restorePane } from './workspace-groups'
import { emptyState, follow } from './workspace-tabs'

let n = 0
const id = () => `t${++n}`
const main = (urls: string[]) => urls.reduce((s, u, i) => (i === 0 ? follow(s, u, u, id()) : openMain(s, u, u, id()).state), emptyState())

describe('group limits (7.10)', () => {
  it('a 9th tab closes the oldest tab that is neither pinned nor active, and says which', () => {
    let s = main(['/a', '/b', '/c', '/d', '/e', '/f', '/g', '/h'])
    s = { ...s, tabs: s.tabs.map((t, i) => (i === 0 ? { ...t, pinned: true } : t)) }
    const r = openMain(s, '/i', 'I', id())
    expect(r.state.tabs).toHaveLength(GROUP_TABS)
    expect(r.dropped).toEqual({ url: '/b', title: '/b' })
    expect(r.state.tabs.map(t => t.url)).toEqual(['/a', '/c', '/d', '/e', '/f', '/g', '/h', '/i'])
    expect(r.state.closed[0].url).toBe('/b')
    expect(openMain(main(['/a']), '/b', 'B', id()).dropped).toBeNull()
  })

  it('older saved workspaces (up to 20 tabs) are cut to 8', () => {
    const big = main(Array.from({ length: 8 }, (_, i) => `/p${i}`))
    const raw = { ...big, tabs: [...big.tabs, ...Array.from({ length: 6 }, (_, i) => ({ id: `x${i}`, url: `/x${i}`, title: 'x', scrollY: 0 }))] }
    expect(restoreMainLimited(raw).tabs).toHaveLength(GROUP_TABS)
  })

  it('the right group has the same limit', () => {
    let g = emptyPane()
    for (let i = 0; i < GROUP_TABS; i++)
      g = paneOpen(g, `/p${i}`, `P${i}`, id()).state
    const r = paneOpen(g, '/new', 'New', id())
    expect(r.state.tabs).toHaveLength(GROUP_TABS)
    expect(r.dropped?.url).toBe('/p0')
  })
})

describe('right group (7.10)', () => {
  it('opens next to the active tab, closes, reorders and follows navigation', () => {
    let g = paneOpen(emptyPane(), '/a', 'A', 'a').state
    g = paneOpen(g, '/b', 'B', 'b').state
    g = paneOpen({ ...g, active: 'a' }, '/c', 'C', 'c').state
    expect(g.tabs.map(t => t.id)).toEqual(['a', 'c', 'b'])
    expect(paneMove(g, 'b', 0).tabs.map(t => t.id)).toEqual(['b', 'a', 'c'])
    expect(paneFollow(g, '/z', 'Z').tabs[1]).toEqual({ id: 'c', url: '/z', title: 'Z' })
    const closed = paneClose(g, 'c')
    expect(closed.active).toBe('b')
    expect(paneClose(paneClose(closed, 'a'), 'b')).toEqual({ tabs: [], active: null })
  })

  it('reads the 7.6 split (one page) and the new format, rejecting foreign data', () => {
    expect(restorePane({ url: '/components/button', title: 'Button' }, () => 'n1')).toEqual({ tabs: [{ id: 'n1', url: '/components/button', title: 'Button' }], active: 'n1' })
    expect(restorePane({ tabs: [{ id: 'a', url: '/a', title: 'A' }, { id: 'a', url: '/b', title: 'B' }, { id: 'c', url: '//evil', title: 'E' }], active: 'zz' }, id)).toEqual({ tabs: [{ id: 'a', url: '/a', title: 'A' }], active: 'a' })
    expect(restorePane('nope', id)).toEqual(emptyPane())
  })
})

describe('between groups (7.10)', () => {
  const ws = (): Workspace => ({ main: main(['/a', '/b']), pane: emptyPane() })

  it('moving a tab right closes it on the left; Alt copies; the last left tab is always copied', () => {
    const w = ws()
    const b = w.main.tabs[1].id
    const moved = mainToPane(w, b, 'p1').state
    expect(moved.main.tabs.map(t => t.url)).toEqual(['/a'])
    expect(moved.pane.tabs.map(t => t.url)).toEqual(['/b'])
    expect(mainToPane(w, b, 'p1', true).state.main.tabs).toHaveLength(2)
    const last = mainToPane(moved, moved.main.tabs[0].id, 'p2').state
    expect(last.main.tabs).toHaveLength(1)
    expect(last.pane.tabs.map(t => t.url)).toEqual(['/b', '/a'])
  })

  it('moving a tab left opens it there and closes it on the right', () => {
    const w = mainToPane(ws(), ws().main.tabs[0].id, 'p1', true).state
    const back = paneToMain({ ...w, pane: paneOpen(emptyPane(), '/x', 'X', 'px').state }, 'px', id()).state
    expect(back.main.tabs.at(-1)?.url).toBe('/x')
    expect(back.pane.tabs).toEqual([])
  })

  it('a page dropped from the tree: tab bar = new tab, page area = replaces, right edge = new group', () => {
    const w = ws()
    expect(dropPage(w, '/c', 'C', { group: 'main', zone: 'tabs' }, 'n').state.main.tabs.map(t => t.url)).toEqual(['/a', '/b', '/c'])
    expect(dropPage(w, '/c', 'C', { group: 'main', zone: 'page' }, 'n').state).toBe(w)
    const split = dropPage(w, '/c', 'C', { group: 'pane', zone: 'edge' }, 'p').state
    expect(split.pane.tabs.map(t => t.url)).toEqual(['/c'])
    const replaced = dropPage(split, '/d', 'D', { group: 'pane', zone: 'page' }, 'q').state
    expect(replaced.pane.tabs).toEqual([{ id: 'p', url: '/d', title: 'D' }])
    expect(dropPage(split, '/d', 'D', { group: 'pane', zone: 'tabs', at: 0 }, 'q').state.pane.tabs.map(t => t.url)).toEqual(['/d', '/c'])
  })

  it('a new window is half the screen wide', () => {
    expect(newWindowFeatures(1920, 1080)).toBe('popup,width=960,height=918')
    expect(newWindowFeatures(600, 400)).toBe('popup,width=480,height=480')
  })
})

describe('drop position (7.10)', () => {
  it('a tab coming in lands where it was dropped', async () => {
    const { moveTabTo } = await import('./workspace-groups')
    const s = main(['/a', '/b', '/c'])
    const r = openMain(s, '/x', 'X', 'x').state
    expect(moveTabTo(r, 'x', 0).tabs.map(t => t.url)).toEqual(['/x', '/a', '/b', '/c'])
    expect(moveTabTo(r, 'x', 3).tabs.map(t => t.url)).toEqual(['/a', '/b', '/c', '/x'])
  })
})
