import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import GlassBubbleCanvas from '../GlassBubbleCanvas.vue'
import { BubbleEngine } from '@/lib/bubble/bubbleEngine'

describe('GlassBubbleCanvas.vue', () => {
  const originalWebGL = window.WebGLRenderingContext

  beforeEach(() => {
    // Mock WebGL context so JSDOM triggers the WebGL BubbleEngine branch
    window.WebGLRenderingContext = vi.fn() as unknown as typeof WebGLRenderingContext
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((id: string) => {
      if (id === 'webgl' || id === 'experimental-webgl') {
        return {} as unknown as RenderingContext
      }
      return null
    })

    vi.spyOn(BubbleEngine.prototype, 'init').mockImplementation(() => {})
    vi.spyOn(BubbleEngine.prototype, 'dispose').mockImplementation(() => {})
    vi.spyOn(BubbleEngine.prototype, 'updatePointer').mockImplementation(() => {})
    vi.spyOn(BubbleEngine.prototype, 'pause').mockImplementation(() => {})
    vi.spyOn(BubbleEngine.prototype, 'resume').mockImplementation(() => {})
  })

  afterEach(() => {
    window.WebGLRenderingContext = originalWebGL
    vi.restoreAllMocks()
  })

  it('renders correctly with decorative typography by default', () => {
    const wrapper = mount(GlassBubbleCanvas)

    expect(wrapper.find('.glass-bubble-wrapper').exists()).toBe(true)
    expect(wrapper.find('.bubble-decorative-typography').exists()).toBe(true)
    expect(wrapper.text()).toContain('Knowledge')
    expect(wrapper.text()).toContain('Connects')
    expect(wrapper.text()).toContain('Everything')
  })

  it('hides decorative typography when showTypography is false', () => {
    const wrapper = mount(GlassBubbleCanvas, {
      props: {
        showTypography: false,
      },
    })

    expect(wrapper.find('.bubble-decorative-typography').exists()).toBe(false)
  })

  it('exposes lifecycle and pointer handling methods', async () => {
    const wrapper = mount(GlassBubbleCanvas)
    const vm = wrapper.vm as unknown as {
      handlePointerMove: (e: { clientX: number; clientY: number }, isHovering?: boolean) => void
      handlePointerLeave: () => void
      pause: () => void
      resume: () => void
      getEngine: () => BubbleEngine | null
    }

    expect(typeof vm.handlePointerMove).toBe('function')
    expect(typeof vm.handlePointerLeave).toBe('function')
    expect(typeof vm.pause).toBe('function')
    expect(typeof vm.resume).toBe('function')
    expect(typeof vm.getEngine).toBe('function')

    // Simulate pointer move
    const updatePointerSpy = vi.spyOn(BubbleEngine.prototype, 'updatePointer')
    vm.handlePointerMove({ clientX: 200, clientY: 200 }, true)
    expect(updatePointerSpy).toHaveBeenCalled()

    // Simulate pointer leave
    vm.handlePointerLeave()
    expect(updatePointerSpy).toHaveBeenCalledWith(0, 0, false)

    // Call pause & resume
    const pauseSpy = vi.spyOn(BubbleEngine.prototype, 'pause')
    const resumeSpy = vi.spyOn(BubbleEngine.prototype, 'resume')
    vm.pause()
    expect(pauseSpy).toHaveBeenCalled()
    vm.resume()
    expect(resumeSpy).toHaveBeenCalled()
  })

  it('cleans up engine on unmount', () => {
    const disposeSpy = vi.spyOn(BubbleEngine.prototype, 'dispose')
    const wrapper = mount(GlassBubbleCanvas)
    wrapper.unmount()
    expect(disposeSpy).toHaveBeenCalled()
  })

  it('renders 2D fallback canvas when WebGL is unavailable', async () => {
    // Force WebGL to be unavailable
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)

    const wrapper = mount(GlassBubbleCanvas)
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.glass-bubble-canvas').exists()).toBe(true)
  })
})
