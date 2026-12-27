import { describe, expect, it } from 'vitest'
import { cardOffset, clampPaneHeight, describeTab, heightFromPointer, PANE_HEIGHT_DEFAULT, shouldClose, swipeIntent } from './tab-switcher'

describe('tab switcher', () => {
  it('decides the swipe direction once the finger has moved', () => {
    expect(swipeIntent(3, -4)).toBe('pending')
    expect(swipeIntent(4, -30)).toBe('vertical')
    expect(swipeIntent(40, -12)).toBe('horizontal')
  })

  it('cards follow upward swipes and resist downward ones', () => {
    expect(cardOffset(-50)).toBe(-50)
    expect(cardOffset(40)).toBe(10)
  })

  it('closes only past the threshold and only closable cards', () => {
    expect(shouldClose(-120, true)).toBe(true)
    expect(shouldClose(-60, true)).toBe(false)
    expect(shouldClose(-200, false)).toBe(false)
  })

  it('keeps the bottom pane between 25% and 75%', () => {
    expect(clampPaneHeight(10)).toBe(25)
    expect(clampPaneHeight(90)).toBe(75)
    expect(clampPaneHeight(Number.NaN)).toBe(PANE_HEIGHT_DEFAULT)
    expect(heightFromPointer(400, 800)).toBe(50)
    expect(heightFromPointer(790, 800)).toBe(25)
  })

  it('describes tabs like VS Code: section, plus the view mode when not Page', () => {
    expect(describeTab({ id: '1', url: '/components/button', title: 'Button', scrollY: 0 })).toBe('Docs')
    expect(describeTab({ id: '1', url: '/blocks/docs/hero-01?view=code', title: 'hero-01', scrollY: 0 })).toBe('Blocks · Code')
    expect(describeTab({ id: '1', url: '/hooks/use-boolean?view=page', title: 'useBoolean', scrollY: 0 })).toBe('Hooks')
  })
})

describe('long-press guard', async () => {
  const { useLongPressGuard } = await import('./long-press')
  const click = () => {
    const e = new MouseEvent('click', { cancelable: true, bubbles: true })
    return e
  }
  const pointer = (pointerType: string) => ({ pointerType }) as PointerEvent

  it('swallows only the click that follows a touch long-press', () => {
    const g = useLongPressGuard()
    g.onPointerDown(pointer('touch'))
    g.onOpen(true)
    const first = click()
    g.onClick(first)
    expect(first.defaultPrevented).toBe(true)
    const second = click()
    g.onClick(second)
    expect(second.defaultPrevented).toBe(false)
  })

  it('leaves mouse right-clicks and keyboard menus alone', () => {
    const g = useLongPressGuard()
    g.onPointerDown(pointer('mouse'))
    g.onOpen(true)
    const e = click()
    g.onClick(e)
    expect(e.defaultPrevented).toBe(false)
  })

  it('a new touch clears a pending guard', () => {
    const g = useLongPressGuard()
    g.onPointerDown(pointer('touch'))
    g.onOpen(true)
    g.onPointerDown(pointer('touch'))
    const e = click()
    g.onClick(e)
    expect(e.defaultPrevented).toBe(false)
  })

  it('cancels the touchend after a long-press so no fake click follows', () => {
    const g = useLongPressGuard()
    const end = () => ({ cancelable: true, defaultPrevented: false, preventDefault() { this.defaultPrevented = true } }) as unknown as TouchEvent
    const before = end()
    g.onTouchEnd(before)
    expect(before.defaultPrevented).toBe(false)
    g.onPointerDown(pointer('touch'))
    g.onOpen(true)
    const after = end()
    g.onTouchEnd(after)
    expect(after.defaultPrevented).toBe(true)
  })
})
