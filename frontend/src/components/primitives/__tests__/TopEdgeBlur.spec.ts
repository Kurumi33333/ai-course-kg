import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TopEdgeBlur from '../TopEdgeBlur.vue'
import { pageChromeDesign } from '../../../design/tokens'

describe('TopEdgeBlur', () => {
  it('renders one continuous tokenized blur surface without intercepting accessibility', () => {
    const wrapper = mount(TopEdgeBlur, { props: { active: false } })

    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(wrapper.findAll('.top-edge-blur-layer')).toHaveLength(1)
    expect(pageChromeDesign.edgeBlurRadiusPx).toBeGreaterThan(0)
    expect(wrapper.attributes('data-active')).toBe('false')
    wrapper.unmount()
  })

  it('keeps the same blur layer mounted when scrolling activates it', () => {
    const wrapper = mount(TopEdgeBlur, { props: { active: true } })

    expect(wrapper.attributes('data-active')).toBe('true')
    expect(wrapper.findAll('.top-edge-blur-layer')).toHaveLength(1)
    wrapper.unmount()
  })

  it('renders multi-layer progressive blur filters matching edgeBlurDesign tokens', () => {
    const wrapper = mount(TopEdgeBlur, { props: { active: true } })

    const filters = wrapper.findAll('.top-edge-blur-filter')
    expect(filters).toHaveLength(7)
    expect(filters[0].attributes('style')).toContain('--top-edge-blur-strength: 1px')
    expect(filters[6].attributes('style')).toContain('--top-edge-blur-strength: 64px')
    wrapper.unmount()
  })
})
