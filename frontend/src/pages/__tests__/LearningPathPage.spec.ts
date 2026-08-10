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
    expect(wrapper.text()).toContain('0 章')
    expect(wrapper.text()).not.toContain('1 章')
    wrapper.unmount()
  })

  it('shows direct-start guidance without an empty prerequisite list for one node', async () => {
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
    expect(wrapper.find('.path-prerequisite-list').exists()).toBe(false)
    expect(wrapper.text()).toContain('无需先修，可直接开始')
    wrapper.unmount()
  })

  it('does not list the target as a prerequisite and keeps a short real list', async () => {
    const targetPath = {
      target_node_id: 2,
      path: [
        { id: 'node-1', node_id: 1, label: '先修一', type: '概念', chapter: '第一章' },
        { id: 'node-2', node_id: 2, label: '目标节点', type: '模型', chapter: '第二章' },
        { id: 'node-3', node_id: 3, label: '先修二', type: '概念', chapter: '第三章' },
        { id: 'node-4', node_id: 4, label: '先修三', type: '概念', chapter: '第四章' },
        { id: 'node-5', node_id: 5, label: '先修四', type: '概念', chapter: '第五章' },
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
    const prerequisites = wrapper.get('.path-prerequisite-list')
    expect(prerequisites.findAll('li')).toHaveLength(3)
    expect(prerequisites.text()).toContain('先修一')
    expect(prerequisites.text()).toContain('先修三')
    expect(prerequisites.text()).not.toContain('目标节点')
    wrapper.unmount()
  })
})
