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
})
