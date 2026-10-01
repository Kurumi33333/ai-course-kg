import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import PageHeader from '../PageHeader.vue'
import { isPageTitleCollapsed, pageChromeKey } from '../../layout/pageChrome'

describe('PageHeader', () => {
  it('registers, updates, and releases the large title through page chrome', async () => {
    const chrome = {
      scrollY: ref(0),
      registerTitle: vi.fn(),
      updateTitle: vi.fn(),
      updateCollapsed: vi.fn(),
      unregisterTitle: vi.fn(),
    }
    const wrapper = mount(PageHeader, {
      props: { title: '课程管理', description: '课程说明' },
      global: { provide: { [pageChromeKey as symbol]: chrome } },
    })

    expect(chrome.registerTitle).toHaveBeenCalledWith(expect.any(Symbol), '课程管理')
    expect(wrapper.get('[data-page-large-title]').text()).toBe('课程管理')

    await wrapper.setProps({ title: '人工智能基础' })
    expect(chrome.updateTitle).toHaveBeenLastCalledWith(expect.any(Symbol), '人工智能基础')

    wrapper.unmount()
    expect(chrome.unregisterTitle).toHaveBeenCalledWith(expect.any(Symbol))
  })

  it('collapses only after a rendered title crosses the chrome edge', () => {
    expect(isPageTitleCollapsed(56, 40, 56)).toBe(true)
    expect(isPageTitleCollapsed(57, 40, 56)).toBe(false)
    expect(isPageTitleCollapsed(0, 0, 56)).toBe(false)
  })

  it('renders eyebrow when provided', () => {
    const wrapper = mount(PageHeader, {
      props: { title: '课程管理', eyebrow: '知识工作台 / 课程' },
    })
    expect(wrapper.get('.workspace-page-eyebrow').text()).toBe('知识工作台 / 课程')
  })
})
