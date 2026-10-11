import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { h } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AppLayout from '../AppLayout.vue'
import PageHeader from '../../app/PageHeader.vue'
import { courseApi, graphApi } from '../../../api'
import { useAuthStore } from '../../../stores/auth.store'
import { courseFixture } from '../../../__tests__/apiFixtures'

const course = courseFixture({
  id: 1,
  name: '人工智能导论',
  code: 'AI-101',
  description: '课程描述',
  cover_url: null,
  resource_count: 1,
  node_count: 2,
  relation_count: 1,
})

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/dashboard', component: { template: '<div />' } },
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
    const pinia = createPinia()
    useAuthStore(pinia).user = {
      id: 1,
      username: 'theo',
      email: 'theo@example.com',
      role: 'admin',
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
    }
    const wrapper = mount(AppLayout, {
      global: { plugins: [pinia, router] },
      slots: { default: '<main>页面内容</main>' },
    })
    await flushPromises()

    expect(wrapper.find('[data-slot="sidebar-wrapper"]').exists()).toBe(true)
    expect(wrapper.find('[data-slot="sidebar"]').exists()).toBe(true)
    expect(wrapper.find('[data-page-chrome]').exists()).toBe(true)
    const blur = wrapper.get('.top-edge-blur')
    const chrome = wrapper.get('[data-page-chrome]')
    expect(blur.element.parentElement).toBe(chrome.element.parentElement)
    expect(blur.element.nextElementSibling).toBe(chrome.element)
    expect(blur.attributes('data-material')).toBe('page-edge')
    expect(blur.attributes('data-active')).toBe('false')
    const shellStyle = wrapper.get('.app-shell').attributes('style') ?? ''
    expect(shellStyle).not.toMatch(/--(?:dashboard-home|page-chrome|page-edge|kg-radius-signature)-/)
    expect(wrapper.findAll('[aria-label="打开或收起导航"]')).toHaveLength(1)
    expect(wrapper.findAll('[aria-label="通知"]')).toHaveLength(0)
    expect(wrapper.findAll('[aria-label="打开个人中心菜单"]')).toHaveLength(1)
    expect(wrapper.findAll('.dashboard-account-trigger')).toHaveLength(0)
    expect(wrapper.find('.side-quick-search').exists()).toBe(false)
    expect(wrapper.find('a[href="/courses/1/resources"]').exists()).toBe(true)
    expect(wrapper.find('a[href="/courses/1/review"]').exists()).toBe(true)

    await router.push('/courses')
    await flushPromises()
    const coursesLink = wrapper.find('a[href="/courses"]')
    expect(coursesLink.attributes('data-active')).toBe('true')
    wrapper.unmount()
  })

  it('hides admin-only sidebar routes for non-admin users', async () => {
    vi.spyOn(courseApi, 'list').mockResolvedValue({ items: [course], total: 1, page: 1, page_size: 20 })
    const router = createTestRouter()
    await router.push('/dashboard')
    await router.isReady()
    const pinia = createPinia()
    useAuthStore(pinia).user = {
      id: 2,
      username: 'student',
      email: 'student@example.com',
      role: 'user',
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
    }
    const wrapper = mount(AppLayout, {
      global: { plugins: [pinia, router] },
      slots: { default: '<main>页面内容</main>' },
    })
    await flushPromises()

    expect(wrapper.find('a[href="/courses/1/review"]').exists()).toBe(false)
    expect(wrapper.find('a[href="/users"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('uses the registered large title as the compact center title', async () => {
    vi.spyOn(courseApi, 'list').mockResolvedValue({ items: [], total: 0, page: 1, page_size: 20 })
    const router = createTestRouter()
    await router.push('/courses')
    await router.isReady()
    const wrapper = mount(AppLayout, {
      global: { plugins: [createPinia(), router] },
      slots: { default: () => h(PageHeader, { title: '动态课程标题' }) },
    })
    await flushPromises()

    expect(wrapper.get('.workspace-chrome-title').text()).toBe('动态课程标题')
    expect(wrapper.get('.workspace-chrome-title').attributes('aria-hidden')).toBeUndefined()
    expect(wrapper.findAll('h1')).toHaveLength(1)
    wrapper.unmount()
  })

  it('opens the search dialog from Ctrl/Meta+K without changing route', async () => {
    vi.spyOn(courseApi, 'list').mockResolvedValue({ items: [], total: 0, page: 1, page_size: 20 })
    const router = createTestRouter()
    await router.push('/courses')
    await router.isReady()
    const wrapper = mount(AppLayout, {
      global: { plugins: [createPinia(), router] },
      slots: { default: '<main>页面内容</main>' },
    })
    await flushPromises()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/courses')
    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull()
    expect(document.body.querySelector('[data-slot="command-input"]')).not.toBeNull()

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(document.body.querySelector('[role="dialog"]')).toBeNull()
    wrapper.unmount()
  })

  it('updates search results while typing without navigating or fetching the full graph', async () => {
    vi.spyOn(courseApi, 'list').mockResolvedValue({ items: [course], total: 1, page: 1, page_size: 20 })
    vi.spyOn(graphApi, 'search').mockResolvedValue([
      { node_id: 1, name: '神经网络', type: '概念', chapter: '第二章' },
    ])
    vi.spyOn(graphApi, 'graph').mockResolvedValue({ nodes: [], edges: [] })
    const router = createTestRouter()
    await router.push('/courses')
    await router.isReady()
    const wrapper = mount(AppLayout, {
      global: { plugins: [createPinia(), router] },
      slots: { default: '<main>页面内容</main>' },
    })
    await flushPromises()

    await wrapper.get('[aria-label="搜索当前课程知识点"]').trigger('click')
    await flushPromises()
    const input = document.body.querySelector<HTMLInputElement>('[data-slot="command-input"]')
    expect(input).not.toBeNull()

    input!.value = '神经网络'
    input!.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((resolve) => setTimeout(resolve, 350))
    await flushPromises()
    expect(graphApi.search).toHaveBeenCalledWith(1, '神经网络', expect.objectContaining({ signal: expect.any(AbortSignal) }))
    expect(graphApi.graph).not.toHaveBeenCalled()
    expect(router.currentRoute.value.path).toBe('/courses')
    expect(router.currentRoute.value.query.q).toBeUndefined()
    expect(document.body.textContent).toContain('神经网络')
    wrapper.unmount()
  })
})
