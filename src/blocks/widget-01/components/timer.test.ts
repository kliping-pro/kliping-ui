import { describe, expect, it } from 'vitest'
import { advance, durationsFromMinutes, formatTime, initialState, isRunning, pause, remaining, reset, restore, start, tick } from './timer'

const d = durationsFromMinutes(25, 5, 15)
const MIN = 60_000

describe('focus timer', () => {
  it('starts paused at a full focus session', () => {
    const s = initialState(d)
    expect(s).toMatchObject({ phase: 'focus', session: 1, endsAt: null })
    expect(remaining(s, 0)).toBe(25 * MIN)
  })

  it('counts down from an end timestamp and keeps the rest when paused', () => {
    let s = start(initialState(d), 1000)
    expect(isRunning(s)).toBe(true)
    expect(remaining(s, 1000 + 10 * MIN)).toBe(15 * MIN)
    s = pause(s, 1000 + 10 * MIN)
    expect(isRunning(s)).toBe(false)
    expect(remaining(s, 1000 + 99 * MIN)).toBe(15 * MIN)
    s = start(s, 5 * MIN)
    expect(remaining(s, 5 * MIN)).toBe(15 * MIN)
  })

  it('moves to a prepared, not started, break when focus reaches zero', () => {
    const s = start(initialState(d), 0)
    expect(tick(s, d, 25 * MIN - 1).ended).toBeNull()
    const { state, ended } = tick(s, d, 25 * MIN)
    expect(ended).toBe('focus')
    expect(state).toMatchObject({ phase: 'break', long: false, endsAt: null })
    expect(remaining(state, 0)).toBe(5 * MIN)
  })

  it('gives a long break after the 4th session, then starts a new set', () => {
    let s = initialState(d)
    for (let i = 0; i < 3; i++)
      s = advance(advance(s, d), d)
    expect(s).toMatchObject({ phase: 'focus', session: 4 })
    s = advance(s, d)
    expect(s).toMatchObject({ phase: 'break', long: true, remainingMs: 15 * MIN })
    s = advance(s, d)
    expect(s).toMatchObject({ phase: 'focus', session: 1, long: false })
  })

  it('reset keeps only the mute choice', () => {
    const s = reset({ ...advance(initialState(d), d), muted: true }, d)
    expect(s).toEqual({ ...initialState(d), muted: true })
  })

  it('restores after the page was closed: remaining time follows the clock', () => {
    const saved = JSON.parse(JSON.stringify(start(initialState(d), 0)))
    const s = restore(saved, d)
    expect(remaining(s, 20 * MIN)).toBe(5 * MIN)
    expect(tick(s, d, 40 * MIN).ended).toBe('focus')
  })

  it('starts fresh from broken storage instead of throwing', () => {
    expect(restore(null, d)).toEqual(initialState(d))
    expect(restore('nonsense', d)).toEqual(initialState(d))
    expect(restore({ phase: 'nap', session: 1, endsAt: null, remainingMs: 1 }, d)).toEqual(initialState(d))
    expect(restore({ phase: 'focus', session: 9, endsAt: null, remainingMs: 1, muted: true }, d)).toEqual(initialState(d, true))
  })

  it('formats as mm:ss, rounding up', () => {
    expect(formatTime(25 * MIN)).toBe('25:00')
    expect(formatTime(61_001)).toBe('01:02')
    expect(formatTime(1)).toBe('00:01')
    expect(formatTime(-5)).toBe('00:00')
  })
})
