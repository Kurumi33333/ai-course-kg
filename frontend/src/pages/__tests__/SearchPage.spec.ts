import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SearchPage from '../SearchPage.vue'
import { courseApi, graphApi } from '../../api'
import type { SearchResult } from '../../types'

vi.mock('../../api', () => ({
  courseApi: {
    list: vi.fn(),
  },
  graphApi: {
    search: vi.fn(),
    graph: vi.fn(),
  },
}))

const course = {
  id: 1,
  name: '人工智能导论',
  code: 'AI-101',
  description: null,
  cover_url: null,
  resource_count: 1,
  node_count: 1,
  relation_count: 0,
}

describe('SearchPage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
    vi.mocked(courseApi.list).mockResolvedValue({ items: [course], total: 1, page: 1, page_size: 20 })
    vi.mocked(graphApi.search).mockResolvedValue([
      { node_id: 1, name: '神经网络', type: '概念', chapter: '第二章' },
    ])
    vi.mocked(graphApi.graph).mockResolvedValue({
      nodes: [{ id: 'node-1', node_id: 1, label: '神经网络', type: '概念', chapter: '第二章', description: '正式节点' }],
      edges: [],
    })
  })

  it('does not request on an empty query, then searches real graph data', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/search', component: SearchPage }],
    })
    await router.push('/search')
    await router.isReady()
    const wrapper = mount(SearchPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          KnowledgeGraph: { template: '<div data-testid="mini-graph" />' },
        },
      },
    })
    await flushPromises()
    expect(graphApi.search).not.toHaveBeenCalled()

    await wrapper.get('input[aria-label="搜索内容"]').setValue('神经')
    await wrapper.get('form[role="search"]').trigger('submit')
    await flushPromises()

    expect(graphApi.search).toHaveBeenCalledWith(1, '神经', expect.objectContaining({ signal: expect.any(AbortSignal) }))
    expect(graphApi.graph).toHaveBeenCalledWith(1, expect.objectContaining({ signal: expect.any(AbortSignal) }))
    expect(wrapper.text()).toContain('神经网络')
    expect(localStorage.getItem('kg_recent_searches')).toContain('神经')
  })

  it('reuses an in-flight course and keyword request', async () => {
    let resolveSearch: ((value: SearchResult[]) => void) | undefined
    vi.mocked(graphApi.search).mockImplementation(() => new Promise((resolve) => {
      resolveSearch = resolve
    }))
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/search', component: SearchPage }],
    })
    await router.push('/search')
    await router.isReady()
    const wrapper = mount(SearchPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          KnowledgeGraph: { template: '<div data-testid="mini-graph" />' },
        },
      },
    })
    await flushPromises()

    await wrapper.get('input[aria-label="搜索内容"]').setValue('注意力')
    void wrapper.get('form[role="search"]').trigger('submit')
    await Promise.resolve()
    void wrapper.get('form[role="search"]').trigger('submit')
    await Promise.resolve()
    expect(graphApi.search).toHaveBeenCalledTimes(1)

    resolveSearch?.([{ node_id: 10, name: '注意力机制', type: '概念', chapter: '第一章' }])
    await flushPromises()
    expect(wrapper.text()).toContain('注意力机制')
    wrapper.unmount()
  })

  it('renders the real empty state when the search API returns no nodes', async () => {
    vi.mocked(graphApi.search).mockResolvedValue([])
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/search', component: SearchPage }],
    })
    await router.push('/search')
    await router.isReady()
    const wrapper = mount(SearchPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          KnowledgeGraph: { template: '<div data-testid="mini-graph" />' },
        },
      },
    })
    await flushPromises()

    await wrapper.get('input[aria-label="搜索内容"]').setValue('不存在的知识点')
    await wrapper.get('form[role="search"]').trigger('submit')
    await flushPromises()

    expect(graphApi.search).toHaveBeenCalledWith(1, '不存在的知识点', expect.objectContaining({ signal: expect.any(AbortSignal) }))
    expect(graphApi.graph).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('没有匹配的知识点')
    expect(wrapper.text()).not.toContain('Self-Attention')
    wrapper.unmount()
  })

  it('shows search failures without also presenting a no-results empty state', async () => {
    vi.mocked(graphApi.search).mockRejectedValueOnce(new Error('搜索服务暂不可用'))
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/search', component: SearchPage }],
    })
    await router.push('/search')
    await router.isReady()
    const wrapper = mount(SearchPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          MotionPage: { template: '<div><slot /></div>' },
          KnowledgeGraph: { template: '<div data-testid="mini-graph" />' },
        },
      },
    })
    await flushPromises()

    await wrapper.get('input[aria-label="搜索内容"]').setValue('故障恢复')
    await wrapper.get('form[role="search"]').trigger('submit')
    await flushPromises()

    expect(wrapper.get('.search-discovery-content .error-state').text()).toContain('搜索服务暂不可用')
    expect(wrapper.text()).not.toContain('没有匹配的知识点')

    await wrapper.get('.search-discovery-content .error-state button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('神经网络')
    expect(wrapper.find('.search-discovery-content .error-state').exists()).toBe(false)
    wrapper.unmount()
  })

  it('ignores a stale response when a newer keyword wins the race', async () => {
    const requests: Array<{
      keyword: string
      resolve: (value: SearchResult[]) => void
    }> = []
    vi.mocked(graphApi.search).mockImplementation((_courseId, keyword) => new Promise((resolve) => {
      requests.push({ keyword, resolve })
    }))
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/search', component: SearchPage }],
    })
    await router.push('/search')
    await router.isReady()
    const wrapper = mount(SearchPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          KnowledgeGraph: { template: '<div data-testid="mini-graph" />' },
        },
      },
    })
    await flushPromises()

    await wrapper.get('input[aria-label="搜索内容"]').setValue('旧查询')
    void wrapper.get('form[role="search"]').trigger('submit')
    await Promise.resolve()
    await wrapper.get('input[aria-label="搜索内容"]').setValue('注意力')
    void wrapper.get('form[role="search"]').trigger('submit')
    await Promise.resolve()
    expect(requests.map((request) => request.keyword)).toEqual(['旧查询', '注意力'])

    requests[1].resolve([{ node_id: 11, name: '注意力机制', type: '概念', chapter: '第六章' }])
    await flushPromises()
    requests[0].resolve([{ node_id: 12, name: '旧结果', type: '概念', chapter: '第一章' }])
    await flushPromises()
    expect(wrapper.text()).toContain('注意力机制')
    expect(wrapper.text()).not.toContain('旧结果')
    wrapper.unmount()
  })

  it('does not write search state, recent searches, or route after unmount', async () => {
    let resolveSearch: ((value: SearchResult[]) => void) | undefined
    vi.mocked(graphApi.search).mockImplementation(() => new Promise((resolve) => {
      resolveSearch = resolve
    }))
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/search', component: SearchPage }],
    })
    await router.push('/search')
    await router.isReady()
    const wrapper = mount(SearchPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          KnowledgeGraph: { template: '<div data-testid="mini-graph" />' },
        },
      },
    })
    await flushPromises()

    await wrapper.get('input[aria-label="搜索内容"]').setValue('卸载查询')
    void wrapper.get('form[role="search"]').trigger('submit')
    await Promise.resolve()
    wrapper.unmount()

    resolveSearch?.([{ node_id: 99, name: '卸载后结果', type: '概念', chapter: '第一章' }])
    await flushPromises()
    expect(localStorage.getItem('kg_recent_searches')).toBeNull()
    expect(router.currentRoute.value.query.q).toBeUndefined()
  })

  it('clears the active search when the route query is removed', async () => {
    let resolveSearch: ((value: SearchResult[]) => void) | undefined
    let searchSignal: AbortSignal | undefined
    vi.mocked(graphApi.search).mockImplementation((_courseId, _keyword, options) => {
      searchSignal = options?.signal
      return new Promise((resolve) => {
        resolveSearch = resolve
      })
    })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/search', component: SearchPage }],
    })
    await router.push('/search?q=学习')
    await router.isReady()
    const wrapper = mount(SearchPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          KnowledgeGraph: { template: '<div data-testid="mini-graph" />' },
        },
      },
    })
    await Promise.resolve()
    await Promise.resolve()
    expect(wrapper.get('input[aria-label="搜索内容"]').element).toHaveProperty('value', '学习')

    await router.push('/search')
    await flushPromises()
    expect(searchSignal?.aborted).toBe(true)
    expect(wrapper.get('input[aria-label="搜索内容"]').element).toHaveProperty('value', '')
    expect(wrapper.find('.search-result-row').exists()).toBe(false)
    expect(wrapper.find('.search-mini-graph').exists()).toBe(false)

    resolveSearch?.([{ node_id: 21, name: '迟到结果', type: '概念', chapter: '第一章' }])
    await flushPromises()
    expect(wrapper.text()).not.toContain('迟到结果')
    wrapper.unmount()
  })
})
