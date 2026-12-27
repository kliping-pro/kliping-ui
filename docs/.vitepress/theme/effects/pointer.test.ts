import { describe, expect, it } from 'vitest'
import { damp, localPoint } from './pointer'

describe('damp', () => {
  it('jumps straight to the target without damping', () => {
    expect(damp(0, 100, 0, 16)).toBe(100)
  })

  it('moves part of the way per frame and settles on the target', () => {
    const one = damp(0, 100, 0.5, 1000 / 60)
    expect(one).toBeCloseTo(50)
    let x = 0
    for (let i = 0; i < 40; i++)
      x = damp(x, 100, 0.5, 1000 / 60)
    expect(x).toBe(100)
  })

  it('is frame-rate independent', () => {
    const twoFrames = damp(damp(0, 100, 0.45, 1000 / 60), 100, 0.45, 1000 / 60)
    expect(damp(0, 100, 0.45, 2000 / 60)).toBeCloseTo(twoFrames)
  })
})

describe('localPoint', () => {
  it('converts screen coordinates into element coordinates', () => {
    expect(localPoint(150, 80, { left: 100, top: 50 })).toEqual({ x: 50, y: 30 })
  })
})
