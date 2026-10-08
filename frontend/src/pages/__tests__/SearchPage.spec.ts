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

async function mountSearchPage(initialQuery = '') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/search', component: SearchPage }],
  })
  await router.push(initialQuery ? `/search?q=${encodeURIComponent(initialQuery)}` : '/search')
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
  return { router, wrapper }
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

  it('waits for a query from global search and then renders results', async () => {
    const { router, wrapper } = await mountSearchPage()
    expect(graphApi.search).not.toHaveBeenCalled()
    expect(wrapper.find('input[aria-label="搜索内容"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('使用页面顶部搜索框检索课程知识点')

    await router.push('/search?q=神经')
    await flushPromises()

    expect(graphApi.search).toHaveBeenCalledWith(1, '神经', expect.objectContaining({ signal: expect.any(AbortSignal) }))
    expect(graphApi.graph).toHaveBeenCalledWith(1, expect.objectContaining({ signal: expect.any(AbortSignal) }))
    expect(wrapper.text()).toContain('神经网络')
    expect(localStorage.getItem('kg_recent_searches')).toContain('神经')
    wrapper.unmount()
  })

  it('loads an initial global-search query with a single request', async () => {
    let resolveSearch: ((value: SearchResult[]) => void) | undefined
    vi.mocked(graphApi.search).mockImplementation(() => new Promise((resolve) => {
      resolveSearch = resolve
    }))

    const { wrapper } = await mountSearchPage('注意力')
    expect(graphApi.search).toHaveBeenCalledTimes(1)

    resolveSearch?.([{ node_id: 10, name: '注意力机制', type: '概念', chapter: '第一章' }])
    await flushPromises()
    expect(wrapper.text()).toContain('注意力机制')
    wrapper.unmount()
  })

  it('renders the real empty state when the search API returns no nodes', async () => {
    vi.mocked(graphApi.search).mockResolvedValue([])
    const { wrapper } = await mountSearchPage('不存在的知识点')

    expect(graphApi.search).toHaveBeenCalledWith(1, '不存在的知识点', expect.objectContaining({ signal: expect.any(AbortSignal) }))
    expect(graphApi.graph).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('没有匹配的知识点')
    expect(wrapper.text()).not.toContain('Self-Attention')
    wrapper.unmount()
  })

  it('shows search failures without also presenting a no-results empty state', async () => {
    vi.mocked(graphApi.search).mockRejectedValueOnce(new Error('搜索服务暂不可用'))
    const { wrapper } = await mountSearchPage('故障恢复')

    expect(wrapper.get('.search-discovery-content .error-state').text()).toContain('搜索服务暂不可用')
    expect(wrapper.text()).not.toContain('没有匹配的知识点')

    await wrapper.get('.search-discovery-content .error-state button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('神经网络')
    expect(wrapper.find('.search-discovery-content .error-state').exists()).toBe(false)
    wrapper.unmount()
  })

  it('ignores a stale response when a newer global-search query wins', async () => {
    const requests: Array<{
      keyword: string
      resolve: (value: SearchResult[]) => void
    }> = []
    vi.mocked(graphApi.search).mockImplementation((_courseId, keyword) => new Promise((resolve) => {
      requests.push({ keyword, resolve })
    }))
    const { router, wrapper } = await mountSearchPage()

    await router.push('/search?q=旧查询')
    await flushPromises()
    await router.push('/search?q=注意力')
    await flushPromises()
    expect(requests.map((request) => request.keyword)).toEqual(['旧查询', '注意力'])

    requests[1].resolve([{ node_id: 11, name: '注意力机制', type: '概念', chapter: '第六章' }])
    await flushPromises()
    requests[0].resolve([{ node_id: 12, name: '旧结果', type: '概念', chapter: '第一章' }])
    await flushPromises()
    expect(wrapper.text()).toContain('注意力机制')
    expect(wrapper.text()).not.toContain('旧结果')
    wrapper.unmount()
  })

  it('does not persist or render a response after unmount', async () => {
    let resolveSearch: ((value: SearchResult[]) => void) | undefined
    vi.mocked(graphApi.search).mockImplementation(() => new Promise((resolve) => {
      resolveSearch = resolve
    }))
    const { router, wrapper } = await mountSearchPage('卸载查询')
    const replace = vi.spyOn(router, 'replace')
    expect(graphApi.search).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.query.q).toBe('卸载查询')
    wrapper.unmount()

    resolveSearch?.([{ node_id: 99, name: '卸载后结果', type: '概念', chapter: '第一章' }])
    await flushPromises()
    expect(localStorage.getItem('kg_recent_searches')).toBeNull()
    expect(replace).not.toHaveBeenCalled()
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
    const { router, wrapper } = await mountSearchPage('学习')

    expect(graphApi.search).toHaveBeenCalledTimes(1)
    await router.push('/search')
    await flushPromises()
    expect(searchSignal?.aborted).toBe(true)
    expect(wrapper.text()).toContain('从顶部搜索开始')
    expect(wrapper.find('.search-result-row').exists()).toBe(false)
    expect(wrapper.find('.search-mini-graph').exists()).toBe(false)

    resolveSearch?.([{ node_id: 21, name: '迟到结果', type: '概念', chapter: '第一章' }])
    await flushPromises()
    expect(wrapper.text()).not.toContain('迟到结果')
    wrapper.unmount()
  })
})
