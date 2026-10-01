import { afterEach, describe, expect, it } from 'vitest'
import { motionTokens, readMotionEasing, readMotionSeconds } from '../motion'

const style = document.documentElement.style
afterEach(() => {
  style.removeProperty('--motion-duration-quick')
  style.removeProperty('--motion-ease-out')
})

describe('CSS motion token adapters', () => {
  it('converts milliseconds and seconds for Motion without duplicating timing values', () => {
    style.setProperty('--motion-duration-quick', '150ms')
    expect(motionTokens.duration.fast).toBe(0.15)
    style.setProperty('--motion-duration-quick', '0.25s')
    expect(motionTokens.duration.fast).toBe(0.25)
  })

  it('uses an immediate fallback for absent or invalid duration tokens', () => {
    expect(readMotionSeconds('--missing-motion-token')).toBe(0)
    style.setProperty('--motion-duration-quick', 'invalid')
    expect(motionTokens.duration.fast).toBe(0)
  })

  it('passes CSS cubic bezier coordinates to Motion', () => {
    style.setProperty('--motion-ease-out', 'cubic-bezier(0.22, 1, 0.36, 1)')
    expect(motionTokens.easing.standard).toEqual([0.22, 1, 0.36, 1])
  })

  it('falls back to a valid linear curve for invalid easing tokens', () => {
    style.setProperty('--motion-ease-out', 'cubic-bezier(nope, 1, 0.36, 1)')
    expect(readMotionEasing()).toEqual([0, 0, 1, 1])
  })
})
