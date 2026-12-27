import { describe, expect, it } from 'vitest'
import { resultPath, searchAction } from './search-actions'

const key = (k: string, mods: Partial<Record<'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey', boolean>> = {}) => ({ key: k, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...mods })

describe('search actions (UI-10.6)', () => {
  it('turns a result link into a page path', () => {
    expect(resultPath('/components/button.html#usage')).toBe('/components/button.html')
    expect(resultPath('/kliping/hooks/use-boolean?x=1', '/kliping/')).toBe('/hooks/use-boolean')
  })

  it('maps Ctrl/⌘+S to save and Ctrl/⌘+C to copy', () => {
    expect(searchAction(key('s', { ctrlKey: true }), false)).toBe('save')
    expect(searchAction(key('S', { metaKey: true }), false)).toBe('save')
    expect(searchAction(key('c', { ctrlKey: true }), false)).toBe('copy')
  })

  it('leaves text copying, other modifiers and plain keys alone', () => {
    expect(searchAction(key('c', { ctrlKey: true }), true)).toBeNull()
    expect(searchAction(key('s', { ctrlKey: true, shiftKey: true }), false)).toBeNull()
    expect(searchAction(key('s', { ctrlKey: true, altKey: true }), false)).toBeNull()
    expect(searchAction(key('s'), false)).toBeNull()
    expect(searchAction(key('k', { ctrlKey: true }), false)).toBeNull()
  })
})
