import { describe, expect, it } from 'vitest'
import { formatShortcut, isHelpKey, isTyping, matchShortcut, SHORTCUTS } from './shortcuts'
import { follow, neighbour, openTab, shiftActive, togglePin, emptyState, activate } from './workspace-tabs'

const key = (code: string, mods: Partial<{ altKey: boolean, shiftKey: boolean, ctrlKey: boolean, metaKey: boolean }> = {}, k = '') =>
  ({ code, key: k, altKey: false, shiftKey: false, ctrlKey: false, metaKey: false, ...mods })

describe('shortcuts', () => {
  it('matches Alt shortcuts by physical key, so macOS Option characters still work', () => {
    expect(matchShortcut(key('KeyW', { altKey: true }, '∑'))).toBe('close')
    expect(matchShortcut(key('KeyW', { altKey: true, shiftKey: true }))).toBe('reopen')
    expect(matchShortcut(key('BracketRight', { altKey: true }))).toBe('next')
    expect(matchShortcut(key('BracketLeft', { altKey: true, shiftKey: true }))).toBe('moveLeft')
    expect(matchShortcut(key('Backslash', { altKey: true }))).toBe('split')
  })

  it('ignores browser-owned and AltGr combinations', () => {
    expect(matchShortcut(key('KeyW', { ctrlKey: true }))).toBeNull()
    expect(matchShortcut(key('BracketRight', { altKey: true, ctrlKey: true }))).toBeNull()
    expect(matchShortcut(key('KeyW'))).toBeNull()
    expect(matchShortcut(key('Digit1', { altKey: true }))).toBeNull()
    expect(matchShortcut(key('KeyT', { altKey: true, shiftKey: true }))).toBeNull()
  })

  it('never binds letters browsers use with Alt', () => {
    const reserved = ['KeyF', 'KeyE', 'KeyD', 'KeyV', 'KeyS', 'KeyB', 'KeyT', 'KeyH', 'ArrowLeft', 'ArrowRight', 'Home']
    expect(SHORTCUTS.filter(s => reserved.includes(s.code))).toEqual([])
    expect(new Set(SHORTCUTS.map(s => `${s.code}${s.shift}`)).size).toBe(SHORTCUTS.length)
  })

  it('formats per platform', () => {
    expect(formatShortcut('reopen', false)).toBe('Alt+Shift+W')
    expect(formatShortcut('reopen', true)).toBe('⌥⇧W')
    expect(formatShortcut('next', false)).toBe('Alt+]')
  })

  it('opens help with ? but not while a modifier is held', () => {
    expect(isHelpKey(key('Slash', { shiftKey: true }, '?'))).toBe(true)
    expect(isHelpKey(key('Slash', { ctrlKey: true, shiftKey: true }, '?'))).toBe(false)
  })

  it('stands down while typing', () => {
    const input = document.createElement('input')
    const div = document.createElement('div')
    expect(isTyping(input)).toBe(true)
    expect(isTyping(div)).toBe(false)
    expect(isTyping(null)).toBe(false)
  })
})

describe('tab navigation', () => {
  const three = () => openTab(openTab(follow(emptyState(), '/a', 'A', '1'), '/b', 'B', '2'), '/c', 'C', '3')

  it('cycles through tabs, wrapping at the ends', () => {
    expect(neighbour(three(), 1)?.id).toBe('1')
    expect(neighbour(three(), -1)?.id).toBe('2')
    expect(neighbour(follow(emptyState(), '/a', 'A', '1'), 1)).toBeUndefined()
  })

  it('moves the active tab one step, within its pinned / unpinned group', () => {
    expect(shiftActive(three(), -1).tabs.map(t => t.id)).toEqual(['1', '3', '2'])
    expect(shiftActive(three(), 1)).toEqual(three())
    const pinned = activate(togglePin(three(), '1'), '2')
    expect(shiftActive(pinned, -1).tabs.map(t => t.id)).toEqual(['1', '2', '3'])
  })
})
