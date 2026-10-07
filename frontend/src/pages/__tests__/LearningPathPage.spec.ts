import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LearningPathPage from '../LearningPathPage.vue'
import { courseApi, graphApi } from '../../api'

vi.mock('../../api', () => ({
  courseApi: {
    list: vi.fn(),
  },
  graphApi: {
    graph: vi.fn(),
    path: vi.fn(),
    node: vi.fn(),
  },
}))

const course = {
  id: 1,
  name: '人工智能导论',
  code: 'AI-101',
  description: null,
  cover_url: null,
  resource_count: 1,
  node_count: 2,
  relation_count: 1,
}

const path = {
  target_node_id: 2,
  path: [
    { id: 'node-1', node_id: 1, label: '线性代数', type: '概念', chapter: '第一章' },
    { id: 'node-2', node_id: 2, label: '神经网络', type: '模型', chapter: '第二章' },
  ],
}

describe('LearningPathPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(courseApi.list).mockResolvedValue({ items: [course], total: 1, page: 1, page_size: 20 })
    vi.mocked(graphApi.graph).mockResolvedValue({ nodes: [path.path[0]], edges: [] })
    vi.mocked(graphApi.path).mockResolvedValue(path)
    vi.mocked(graphApi.node).mockResolvedValue({ course_id: 1 } as never)
  })

  it('renders a path from the formal graph and supports saving it', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/learning-path', component: LearningPathPage },
        { path: '/learning-path/:nodeId', component: LearningPathPage },
      ],
    })
    await router.push('/learning-path')
    await router.isReady()
    const wrapper = mount(LearningPathPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()

    expect(graphApi.path).toHaveBeenCalledWith(1, expect.objectContaining({ signal: expect.any(AbortSignal) }))
    expect(graphApi.path).toHaveBeenCalledTimes(1)
    expect(wrapper.get('h1').text()).toBe('学习路径')
    expect(wrapper.text()).toContain('线性代数')
    expect(wrapper.text()).toContain('神经网络')
    expect(wrapper.findAll('.path-step-list > li')).toHaveLength(2)
    expect(wrapper.text()).not.toContain('梯度下降与优化')
    const saveButton = wrapper.findAll('button').find((button) => button.text().includes('标记路径'))
    expect(saveButton).toBeTruthy()
    await saveButton?.trigger('click')
    expect(wrapper.text()).toContain('已标记')
  })

  it('keeps the newest route path when responses resolve in reverse order', async () => {
    const deferred = <T,>() => {
      let resolve!: (value: T) => void
      const promise = new Promise<T>((resolvePromise) => { resolve = resolvePromise })
      return { promise, resolve }
    }
    const oldPath = deferred<typeof path>()
    const nextPath = {
      target_node_id: 4,
      path: [{ id: 'node-4', node_id: 4, label: '新目标', type: '模型', chapter: '第二章' }],
    }
    vi.mocked(graphApi.path).mockImplementation((nodeId) => nodeId === 1 ? oldPath.promise : Promise.resolve(nextPath))
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/learning-path/:nodeId', component: LearningPathPage }],
    })
    await router.push('/learning-path/1')
    await router.isReady()
    const wrapper = mount(LearningPathPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })

    await Promise.resolve()
    await router.push('/learning-path/4')
    await flushPromises()
    expect(wrapper.text()).toContain('新目标')
    oldPath.resolve(path)
    await flushPromises()
    expect(wrapper.text()).toContain('新目标')
    expect(wrapper.text()).not.toContain('神经网络')
    wrapper.unmount()
  })

  it('renders zero chapters for a real path without chapter metadata', async () => {
    const shortPath = {
      target_node_id: 9,
      path: [{ id: 'node-9', node_id: 9, label: '无章节节点', type: '概念' }],
    }
    vi.mocked(graphApi.path).mockResolvedValue(shortPath)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/learning-path/:nodeId', component: LearningPathPage }],
    })
    await router.push('/learning-path/9')
    await router.isReady()
    const wrapper = mount(LearningPathPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()
    expect(wrapper.get('.learning-path-metrics > div:nth-child(2) dd').text()).toBe('0章')
    wrapper.unmount()
  })

  it('shows a path-load error without presenting a false empty path and retries', async () => {
    vi.mocked(graphApi.path).mockRejectedValueOnce(new Error('路径服务暂不可用'))
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/learning-path/:nodeId', component: LearningPathPage }],
    })
    await router.push('/learning-path/2')
    await router.isReady()
    const wrapper = mount(LearningPathPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()

    expect(wrapper.get('.learning-path-page .error-state').text()).toContain('路径服务暂不可用')
    expect(wrapper.text()).not.toContain('暂无可用推荐路径')

    await wrapper.get('.learning-path-page .error-state button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('神经网络')
    expect(wrapper.find('.learning-path-page .error-state').exists()).toBe(false)
    wrapper.unmount()
  })

  it('uses the shared context rail for a single node with direct-start guidance', async () => {
    const singleNodePath = {
      target_node_id: 9,
      path: [{ id: 'node-9', node_id: 9, label: '直接开始', type: '概念' }],
    }
    vi.mocked(graphApi.path).mockResolvedValue(singleNodePath)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/learning-path/:nodeId', component: LearningPathPage }],
    })
    await router.push('/learning-path/9')
    await router.isReady()
    const wrapper = mount(LearningPathPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()
    expect(wrapper.findAll('.path-step-list > li')).toHaveLength(1)
    expect(wrapper.text()).toContain('无需先修，可直接开始')
    expect(wrapper.find('.workspace-primary-column .learning-path-timeline').exists()).toBe(true)
    expect(wrapper.find('.workspace-context-rail .learning-path-overview').exists()).toBe(true)
    expect(wrapper.get('.workspace-context-rail').text()).toContain('开始学习')
    wrapper.unmount()
  })

  it('keeps every formal path node in order and marks the target', async () => {
    const targetPath = {
      target_node_id: 2,
      path: [
        { id: 'node-1', node_id: 1, label: '先修一', type: '概念', chapter: '第一章' },
        { id: 'node-3', node_id: 3, label: '先修二', type: '概念', chapter: '第三章' },
        { id: 'node-4', node_id: 4, label: '先修三', type: '概念', chapter: '第四章' },
        { id: 'node-5', node_id: 5, label: '先修四', type: '概念', chapter: '第五章' },
        { id: 'node-2', node_id: 2, label: '目标节点', type: '模型', chapter: '第二章' },
      ],
    }
    vi.mocked(graphApi.path).mockResolvedValue(targetPath)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/learning-path/:nodeId', component: LearningPathPage }],
    })
    await router.push('/learning-path/2')
    await router.isReady()
    const wrapper = mount(LearningPathPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()
    const timeline = wrapper.get('.path-step-list')
    expect(timeline.findAll('li')).toHaveLength(5)
    expect(timeline.findAll('h3').map((heading) => heading.text())).toEqual([
      '先修一',
      '先修二',
      '先修三',
      '先修四',
      '目标节点',
    ])
    expect(timeline.findAll('.path-step-target')).toHaveLength(1)
    expect(wrapper.get('.learning-path-metrics > div:first-child dd strong').text()).toBe('4')
    wrapper.unmount()
  })
})
