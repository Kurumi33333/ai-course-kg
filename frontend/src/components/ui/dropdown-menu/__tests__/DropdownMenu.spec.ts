import { h } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DropdownMenu from '../DropdownMenu.vue'

describe('DropdownMenu', () => {
  it('does not lock page scroll by default', () => {
    const wrapper = mount(DropdownMenu, {
      slots: {
        default: () => h('button', { type: 'button' }, '打开菜单'),
      },
    })

    expect(wrapper.props('modal')).toBe(false)
    wrapper.unmount()
  })
})
