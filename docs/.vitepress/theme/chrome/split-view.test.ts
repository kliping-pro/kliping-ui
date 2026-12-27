import { describe, expect, it } from 'vitest'
import { keepPaneParam, PANE_MESSAGE, paneSrc, parsePaneMessage, restoreSplit } from './split-view'
import { tabUrl } from './workspace-tabs'

describe('split view', () => {
  it('builds the pane URL, keeping the query and section', () => {
    expect(paneSrc('/components/button')).toBe('/components/button?pane=1')
    expect(paneSrc('/blocks/docs/hero-01?view=code')).toBe('/blocks/docs/hero-01?view=code&pane=1')
    expect(paneSrc('/hooks/use-boolean#usage')).toBe('/hooks/use-boolean?pane=1#usage')
  })

  it('keeps pane=1 after in-pane navigation', () => {
    expect(keepPaneParam('')).toBe('?pane=1')
    expect(keepPaneParam('?view=markdown')).toBe('?view=markdown&pane=1')
    expect(keepPaneParam('?pane=1')).toBe('?pane=1')
  })

  it('pane=1 never becomes part of a tab identity', () => {
    expect(tabUrl('/components/button', '?pane=1&view=code')).toBe('/components/button?view=code')
  })

  it('restores only same-site paths', () => {
    expect(restoreSplit({ url: '/components/card', title: 'Card' })).toEqual({ url: '/components/card', title: 'Card' })
    expect(restoreSplit({ url: '//evil.example/x', title: 'X' })).toBeNull()
    expect(restoreSplit({ url: 'https://evil.example', title: 'X' })).toBeNull()
    expect(restoreSplit('nope')).toBeNull()
    expect(restoreSplit({ url: '/x' })).toEqual({ url: '/x', title: '/x' })
  })

  it('accepts only pane route messages', () => {
    expect(parsePaneMessage({ type: PANE_MESSAGE, url: '/components/card', title: 'Card' })).toEqual({ url: '/components/card', title: 'Card' })
    expect(parsePaneMessage({ type: 'other', url: '/x', title: 'X' })).toBeNull()
    expect(parsePaneMessage(null)).toBeNull()
  })
})
