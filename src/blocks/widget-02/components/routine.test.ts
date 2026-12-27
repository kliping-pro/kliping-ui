import { describe, expect, it } from 'vitest'
import type { MoveStep } from './routine'
import { DEFAULT_STEPS, idle, pauseRoutine, resumeRoutine, skipStep, startRoutine, stepRemaining, tickRoutine, totalSeconds } from './routine'

const steps: MoveStep[] = [
  { name: 'A', instruction: 'a', seconds: 10 },
  { name: 'B', instruction: 'b', seconds: 20 },
]

describe('move routine', () => {
  it('default routine is light and short (1–3 minutes)', () => {
    expect(totalSeconds(DEFAULT_STEPS)).toBeGreaterThanOrEqual(60)
    expect(totalSeconds(DEFAULT_STEPS)).toBeLessThanOrEqual(180)
  })

  it('runs each step and finishes', () => {
    let s = startRoutine(steps, 0)
    expect(s).toMatchObject({ status: 'running', index: 0 })
    expect(tickRoutine(s, steps, 9_999).changed).toBe(false)
    s = tickRoutine(s, steps, 10_000).state
    expect(s).toMatchObject({ status: 'running', index: 1 })
    expect(stepRemaining(s, 10_000)).toBe(20_000)
    s = tickRoutine(s, steps, 30_000).state
    expect(s.status).toBe('done')
  })

  it('pauses and resumes without losing time', () => {
    let s = pauseRoutine(startRoutine(steps, 0), 4_000)
    expect(s.status).toBe('paused')
    expect(stepRemaining(s, 99_000)).toBe(6_000)
    s = resumeRoutine(s, 50_000)
    expect(stepRemaining(s, 50_000)).toBe(6_000)
  })

  it('skips to the next step, and past the last one to done', () => {
    let s = skipStep(startRoutine(steps, 0), steps, 1_000)
    expect(s.index).toBe(1)
    s = skipStep(s, steps, 2_000)
    expect(s.status).toBe('done')
    expect(skipStep(idle(), steps, 0)).toEqual(idle())
  })
})
