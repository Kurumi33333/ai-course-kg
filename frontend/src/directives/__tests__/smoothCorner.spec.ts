import { defineComponent, h, withDirectives } from 'vue'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { vSmoothCorner } from '../smoothCorner'

function mountSurface(options: { radius?: string, shadow?: string, tag?: string, shape?: string } = {}) {
  const radius = options.radius ?? '16px'
  const shadow = options.shadow ?? 'none'
  const tag = options.tag ?? 'div'

  return mount(defineComponent({
    setup() {
      return () => withDirectives(
        h(tag, { 'data-shape': options.shape, style: { borderRadius: radius, boxShadow: shadow } }, '内容'),
        [[vSmoothCorner]],
      )
    },
  }))
}

class ResizeObserverStub {
  private readonly callback: ResizeObserverCallback

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
  }

  observe() {
    this.callback([], this as unknown as ResizeObserver)
  }

  disconnect() {}

  unobserve() {}
}

describe('vSmoothCorner', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', ResizeObserverStub)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 160,
      height: 80,
      top: 0,
      right: 160,
      bottom: 80,
      left: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('uses native squircle rendering without clipping external shadows', async () => {
    vi.stubGlobal('CSS', {
      supports: (property: string) => property === 'corner-shape',
    })

    const wrapper = mountSurface({
      shadow: '0 12px 28px rgb(43 83 132 / 18%)',
    })

    await vi.waitFor(() => {
      expect(wrapper.attributes('data-squircle-mode')).toBe('native')
    })
    expect(wrapper.element.style.boxShadow).toContain('12px 28px')
    expect(wrapper.element.style.clipPath).toBe('')
  })

  it('preserves border radius for interactive fallback elements instead of clipping shadows', async () => {
    vi.stubGlobal('CSS', {
      supports: (property: string, value?: string) => (
        property === 'clip-path'
        && value !== 'path("M 0 0")'
        && value !== "path('M 0 0')"
      ),
    })

    const wrapper = mountSurface({
      tag: 'button',
      shadow: '0 12px 28px rgb(43 83 132 / 18%)',
    })

    await vi.waitFor(() => {
      expect(wrapper.attributes('data-squircle-mode')).toBe('radius-fallback')
    })
    expect(wrapper.attributes('data-squircle-ready')).toBeUndefined()
    expect(wrapper.element.style.clipPath).toBe('')
  })

  it('does not infer pill exclusion from a large radius on a short control', async () => {
    // jsdom may discard corner-shape even when CSS.supports is stubbed as true.
    const setProperty = vi.spyOn(CSSStyleDeclaration.prototype, 'setProperty')
    vi.stubGlobal('CSS', {
      supports: (property: string) => property === 'corner-shape',
    })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 175,
      height: 34,
      top: 0,
      right: 175,
      bottom: 34,
      left: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })

    const wrapper = mountSurface({
      radius: '50px',
    })

    await vi.waitFor(() => {
      expect(wrapper.attributes('data-squircle-mode')).toBe('native')
    })
    expect(setProperty).toHaveBeenCalledWith('corner-shape', 'squircle')
    expect(wrapper.element.style.clipPath).toBe('')
  })

  it('keeps explicitly marked circles on their original geometry', async () => {
    vi.stubGlobal('CSS', {
      supports: (property: string) => property === 'corner-shape',
    })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 48,
      height: 48,
      top: 0,
      right: 48,
      bottom: 48,
      left: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })

    const wrapper = mountSurface({ radius: '999px', shape: 'circle' })

    await vi.waitFor(() => {
      expect(wrapper.attributes('data-squircle-mode')).toBe('excluded')
    })
    expect(wrapper.element.style.getPropertyValue('corner-shape')).toBe('')
    expect(wrapper.element.style.clipPath).toBe('')
  })
})
