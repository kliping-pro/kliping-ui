import { afterEach, describe, expect, it, vi } from 'vitest'
import { notifyPermission, notifyResult, requestNotify, shouldNotify } from './notify'

afterEach(() => vi.unstubAllGlobals())

describe('notify', () => {
  it('notifies only when opted in, allowed, and the page is hidden', () => {
    expect(shouldNotify(true, 'granted', true)).toBe(true)
    expect(shouldNotify(true, 'granted', false)).toBe(false)
    expect(shouldNotify(false, 'granted', true)).toBe(false)
    expect(shouldNotify(true, 'denied', true)).toBe(false)
    expect(shouldNotify(true, 'unsupported', true)).toBe(false)
  })

  it('asks only while the permission is still default', async () => {
    const ask = vi.fn(async () => 'granted' as const)
    vi.stubGlobal('Notification', Object.assign(vi.fn(), { permission: 'default', requestPermission: ask }))
    expect(await requestNotify()).toBe('granted')
    expect(ask).toHaveBeenCalledOnce()
    vi.stubGlobal('Notification', Object.assign(vi.fn(), { permission: 'denied', requestPermission: ask }))
    expect(await requestNotify()).toBe('denied')
    expect(ask).toHaveBeenCalledOnce()
  })

  it('reports browsers without the API as unsupported, and explains each outcome', async () => {
    const saved = (window as { Notification?: unknown }).Notification
    delete (window as { Notification?: unknown }).Notification
    expect(notifyPermission()).toBe('unsupported')
    expect(await requestNotify()).toBe('unsupported')
    if (saved)
      (window as { Notification?: unknown }).Notification = saved
    expect(notifyResult('granted', 'On.')).toBe('On.')
    expect(notifyResult('denied', 'On.')).toMatch(/blocked/)
    expect(notifyResult('unsupported', 'On.')).toMatch(/cannot/)
  })
})
