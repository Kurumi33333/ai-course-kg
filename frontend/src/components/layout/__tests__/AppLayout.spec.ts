import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { h } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AppLayout from '../AppLayout.vue'
import PageHeader from '../../app/PageHeader.vue'
import { courseApi } from '../../../api'

const course = {
  id: 1,
  name: '人工智能导论',
  code: 'AI-101',
  description: '课程描述',
  cover_url: null,
  resource_count: 1,
  node_count: 2,
  relation_count: 1,
}

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/dashboard', component: { template: '<div />' } },
      { path: '/search', component: { template: '<div />' } },
      { path: '/courses', component: { template: '<div />' } },
      { path: '/courses/:courseId/:section?', component: { template: '<div />' } },
    ],
  })
}

describe('AppLayout', () => {
  afterEach(() => vi.restoreAllMocks())

  it('uses the official sidebar primitives and keeps course workflow links direct', async () => {
    vi.spyOn(courseApi, 'list').mockResolvedValue({
      items: [course],
      total: 1,
      page: 1,
      page_size: 20,
    })
    const router = createTestRouter()
    await router.push('/dashboard')
    await router.isReady()
    const wrapper = mount(AppLayout, {
      global: { plugins: [createPinia(), router] },
      slots: { default: '<main>页面内容</main>' },
    })
    await flushPromises()

    expect(wrapper.find('[data-slot="sidebar-wrapper"]').exists()).toBe(true)
    expect(wrapper.find('[data-slot="sidebar"]').exists()).toBe(true)
    expect(wrapper.find('[data-page-chrome]').exists()).toBe(true)
    expect(wrapper.findAll('[aria-label="打开或收起导航"]')).toHaveLength(1)
    expect(wrapper.findAll('[aria-label="通知"]')).toHaveLength(1)
    expect(wrapper.findAll('[aria-label="打开个人中心菜单"]')).toHaveLength(1)
    expect(wrapper.find('.side-quick-search').exists()).toBe(false)
    expect(wrapper.find('a[href="/courses/1/resources"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/courses/1/review"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('uses the registered large title as the compact center title', async () => {
    vi.spyOn(courseApi, 'list').mockResolvedValue({ items: [], total: 0, page: 1, page_size: 20 })
    const router = createTestRouter()
    await router.push('/dashboard')
    await router.isReady()
    const wrapper = mount(AppLayout, {
      global: { plugins: [createPinia(), router] },
      slots: { default: () => h(PageHeader, { title: '动态课程标题' }) },
    })
    await flushPromises()

    expect(wrapper.get('.page-chrome-title').text()).toBe('动态课程标题')
    expect(wrapper.get('.page-chrome-title').attributes('aria-hidden')).toBe('true')
    expect(wrapper.findAll('h1')).toHaveLength(1)
    wrapper.unmount()
  })

  it('opens one global command dialog from Ctrl/Meta+K without changing route', async () => {
    vi.spyOn(courseApi, 'list').mockResolvedValue({ items: [], total: 0, page: 1, page_size: 20 })
    const router = createTestRouter()
    await router.push('/dashboard')
    await router.isReady()
    const wrapper = mount(AppLayout, {
      global: { plugins: [createPinia(), router] },
      slots: { default: '<main>页面内容</main>' },
    })
    await flushPromises()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/dashboard')
    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(document.body.querySelector('[role="dialog"]')).toBeNull()
    wrapper.unmount()
  })

  it('opens the same global command dialog from the top search trigger', async () => {
    vi.spyOn(courseApi, 'list').mockResolvedValue({ items: [], total: 0, page: 1, page_size: 20 })
    const router = createTestRouter()
    await router.push('/dashboard')
    await router.isReady()
    const wrapper = mount(AppLayout, {
      global: { plugins: [createPinia(), router] },
      slots: { default: '<main>页面内容</main>' },
    })
    await flushPromises()

    await wrapper.get('[aria-label="打开全局搜索"]').trigger('click')
    await flushPromises()
    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull()
    expect(document.body.textContent).toContain('全局搜索')

    const searchItem = [...document.body.querySelectorAll<HTMLElement>('[data-slot="command-item"]')]
      .find((item) => item.textContent?.includes('智能搜索'))
    expect(searchItem).toBeTruthy()
    searchItem?.click()
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/search')
    wrapper.unmount()
  })
})
