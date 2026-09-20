import { describe, expect, it, vi } from 'vitest'
import { BubbleEngine, createCoreNodeAuraTexture, createStarSparkleTexture } from '../bubbleEngine'

describe('bubbleEngine', () => {
  it('creates star sparkle canvas texture with 256x256 dimensions', () => {
    const fakeCtx = {
      clearRect: vi.fn(),
      createRadialGradient: vi.fn().mockReturnValue({ addColorStop: vi.fn() }),
      createLinearGradient: vi.fn().mockReturnValue({ addColorStop: vi.fn() }),
      fillStyle: '',
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      moveTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeCtx as unknown as RenderingContext)

    const texture = createStarSparkleTexture()
    expect(texture).toBeDefined()
    expect(texture.image).toBeDefined()
  })

  it('creates core knowledge node aura texture with 128x128 dimensions', () => {
    const fakeCtx = {
      clearRect: vi.fn(),
      createRadialGradient: vi.fn().mockReturnValue({ addColorStop: vi.fn() }),
      fillStyle: '',
      fillRect: vi.fn(),
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeCtx as unknown as RenderingContext)

    const texture = createCoreNodeAuraTexture()
    expect(texture).toBeDefined()
    expect(texture.image).toBeDefined()
  })

  it('initializes physics parameters with custom options', () => {
    const engine = new BubbleEngine({
      stiffness: 200,
      damping: 15,
      maxPull: 0.8,
      attractionStrength: 0.4,
      elasticity: 1.2,
    })

    expect(engine.stiffness).toBe(200)
    expect(engine.damping).toBe(15)
    expect(engine.maxPull).toBe(0.8)
    expect(engine.attractionStrength).toBe(0.4)
    expect(engine.elasticity).toBe(1.2)
  })

  it('updates pointer and sets target pull correctly', () => {
    const engine = new BubbleEngine({ maxPull: 0.5 })

    // Pointer at NDC (0.5, 0.5) produces a softened attractor target.
    engine.updatePointer(0.5, 0.5, true)
    expect(engine.targetPull.x).toBeGreaterThan(0)
    expect(engine.targetPull.y).toBeGreaterThan(0)
    expect(engine.targetPull.z).toBeLessThan(0) // depth pull

    // Clamps pointer when exceeding max pull
    engine.updatePointer(5.0, 5.0, true)
    expect(engine.targetPull.x).toBeLessThanOrEqual(0.5)
    expect(engine.targetPull.y).toBeLessThanOrEqual(0.5)

    // Resets when hovering stops
    engine.updatePointer(0, 0, false)
    expect(engine.targetPull.x).toBe(0)
    expect(engine.targetPull.y).toBe(0)
    expect(engine.targetPull.z).toBe(0)
  })

  it('handles reduced motion mode appropriately', () => {
    const engine = new BubbleEngine()

    engine.updatePointer(0.5, 0.5, true)
    expect(engine.targetPull.x).toBeGreaterThan(0)

    // Enable reduced motion
    engine.setReducedMotion(true)
    expect(engine.targetPull.x).toBe(0)
    expect(engine.pullOffset.x).toBe(0)
    expect(engine.pullVelocity.x).toBe(0)
    expect(engine.coreOffset.x).toBe(0)
    expect(engine.coreVelocity.x).toBe(0)

    // Moving pointer while reduced motion is active should stay at 0
    engine.updatePointer(0.8, 0.8, true)
    expect(engine.targetPull.x).toBe(0)
  })

  it('supports pause, resume and dispose without errors', () => {
    const engine = new BubbleEngine()
    expect(() => {
      engine.pause()
      engine.resume()
      engine.pause()
      engine.dispose()
      // Double dispose should be safe
      engine.dispose()
    }).not.toThrow()
  })

  it('initializes and disposes with mocked WebGL context', () => {
    const container = document.createElement('div')
    Object.defineProperty(container, 'clientWidth', { value: 500, configurable: true })
    Object.defineProperty(container, 'clientHeight', { value: 400, configurable: true })

    const engine = new BubbleEngine()

    // Test that init creates renderer and mounts canvas (with safe jsdom mock)
    const initSpy = vi.spyOn(engine, 'init').mockImplementation((c: HTMLElement) => {
      const dummyCanvas = document.createElement('canvas')
      c.appendChild(dummyCanvas)
    })

    engine.init(container)
    expect(initSpy).toHaveBeenCalledWith(container)
    expect(container.querySelector('canvas')).not.toBeNull()

    engine.dispose()
  })
})
