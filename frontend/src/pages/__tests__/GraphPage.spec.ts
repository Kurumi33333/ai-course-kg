import { defineComponent } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import GraphPage from '../GraphPage.vue'
import KnowledgeGraph from '../../components/graph/KnowledgeGraph.vue'
import { courseApi, graphApi } from '../../api'

const graphConfigs = vi.hoisted(() => [] as unknown[])
const graphEventHandlers = vi.hoisted(() => new Map<string, Array<(event: unknown) => void>>())
const graphEdgeUpdates = vi.hoisted(() => [] as unknown[])

vi.mock('../../vendor/g6Runtime', () => {
  class FakeGraph {
    constructor(config: unknown) {
      graphConfigs.push(config)
    }
    on(event: string, handler: (event: unknown) => void) {
      graphEventHandlers.set(event, [...(graphEventHandlers.get(event) || []), handler])
    }
    async render() {}
    fitView() {}
    fitCenter() {}
    focusElement() {}
    updateNodeData() {}
    updateEdgeData(data: unknown) {
      graphEdgeUpdates.push(data)
    }
    async draw() {}
    destroy() {}
  }
  return {
    CanvasEvent: { CLICK: 'CLICK' },
    EdgeEvent: { CLICK: 'CLICK', POINTER_ENTER: 'POINTER_ENTER', POINTER_LEAVE: 'POINTER_LEAVE' },
    Graph: FakeGraph,
    NodeEvent: { CLICK: 'CLICK' },
    graphConfigs,
  }
})

vi.mock('../../api', () => ({
  courseApi: {
    detail: vi.fn(),
    list: vi.fn(),
  },
  graphApi: {
    graph: vi.fn(),
    node: vi.fn(),
  },
}))

const graph = {
  nodes: [{ id: 'node-1', node_id: 1, label: '神经网络', type: '概念', chapter: '第一章' }],
  edges: [],
}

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

describe('GraphPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    graphConfigs.length = 0
    graphEdgeUpdates.length = 0
    graphEventHandlers.clear()
    vi.mocked(courseApi.list).mockResolvedValue({ items: [course], total: 1, page: 1, page_size: 20 })
    vi.mocked(courseApi.detail).mockResolvedValue(course)
    vi.mocked(graphApi.graph).mockResolvedValue(graph)
    vi.mocked(graphApi.node).mockResolvedValue({
      id: 1,
      course_id: 1,
      name: '神经网络',
      type: '概念',
      description: '节点详情',
      chapter: '第一章',
      keywords: [],
      created_by_ai: true,
    } as never)
  })

  it('loads API graph data and opens node details after selection', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/courses/:courseId/graph', component: GraphPage }],
    })
    await router.push('/courses/1/graph')
    await router.isReady()
    const graphStub = defineComponent({
      name: 'KnowledgeGraph',
      emits: ['node-click'],
      methods: {
        focusNode() {},
        fitView() {},
        zoomIn() {},
        zoomOut() {},
      },
      template: '<button type="button" data-testid="graph-node" aria-label="选择知识点：神经网络（概念）" @keydown.enter="$emit(\'node-click\', 1)" @click="$emit(\'node-click\', 1)">选择节点 神经网络</button>',
    })
    const wrapper = mount(GraphPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          KnowledgeGraph: graphStub,
        },
      },
    })

    await flushPromises()
    expect(wrapper.text()).toContain('神经网络')
    expect(wrapper.find('.graph-mini-map').exists()).toBe(false)
    expect(wrapper.find('[aria-label="显示缩略图"]').exists()).toBe(true)
    expect(graphApi.graph).toHaveBeenCalledWith(1, expect.objectContaining({ signal: expect.any(AbortSignal) }))

    await wrapper.get('[data-testid="graph-node"]').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(graphApi.node).toHaveBeenCalledWith(1, expect.objectContaining({ signal: expect.any(AbortSignal) }))
    expect(document.body.textContent).toContain('查看完整知识点')
  })

  it('selects an accessible graph node with Enter and Space', async () => {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0)
      return 0
    })
    const wrapper = mount(KnowledgeGraph, {
      props: { nodes: graph.nodes, edges: [] },
    })

    const nodeButton = wrapper.get('button[aria-label="选择知识点：神经网络（概念）"]')
    await nodeButton.trigger('keydown', { key: 'Enter' })
    await nodeButton.trigger('keydown', { key: ' ' })

    expect(wrapper.emitted('nodeClick')).toEqual([[1], [1]])
    expect(wrapper.find('.knowledge-graph-canvas').attributes('tabindex')).toBeUndefined()
  })

  it('keeps all relationship labels hidden before a specific edge is focused', async () => {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0)
      return 0
    })
    const edge = {
      id: 'edge-1',
      source: 'node-1',
      target: 'node-1',
      relation_id: 1,
      relation_type: '前置关系',
      label: '前置关系',
    }
    const defaultWrapper = mount(KnowledgeGraph, {
      attachTo: document.body,
      props: { nodes: graph.nodes, edges: [edge] },
    })
    await flushPromises()
    const defaultConfig = graphConfigs.at(-1) as { data: { edges: Array<{ style: { labelText: string } }> } }
    expect(defaultConfig.data.edges[0].style.labelText).toBe('')
    defaultWrapper.unmount()
  })

  it('shows only the hovered edge label and hides it after pointer leave', async () => {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0)
      return 0
    })
    const edges = [
      { id: 'edge-1', source: 'node-1', target: 'node-2', relation_id: 1, relation_type: '前置关系', label: '前置关系' },
      { id: 'edge-2', source: 'node-2', target: 'node-1', relation_id: 2, relation_type: '包含关系', label: '包含关系' },
    ]
    const wrapper = mount(KnowledgeGraph, {
      attachTo: document.body,
      props: { nodes: [...graph.nodes, { ...graph.nodes[0], id: 'node-2', node_id: 2, label: '深度学习' }], edges },
    })
    await flushPromises()

    const pointerEnter = graphEventHandlers.get('POINTER_ENTER')?.at(-1)
    const pointerLeave = graphEventHandlers.get('POINTER_LEAVE')?.at(-1)
    expect(pointerEnter).toBeDefined()
    expect(pointerLeave).toBeDefined()

    pointerEnter?.({ target: { id: 'edge-1' } })
    await flushPromises()
    expect(graphEdgeUpdates.at(-1)).toEqual([{ id: 'edge-1', style: { labelText: '前置' } }])

    pointerEnter?.({ target: { id: 'edge-2' } })
    await flushPromises()
    expect(graphEdgeUpdates.at(-1)).toEqual([
      { id: 'edge-1', style: { labelText: '' } },
      { id: 'edge-2', style: { labelText: '包含' } },
    ])

    pointerLeave?.({ target: { id: 'edge-2' } })
    await flushPromises()
    expect(graphEdgeUpdates.at(-1)).toEqual([{ id: 'edge-2', style: { labelText: '' } }])
    wrapper.unmount()
  })

  it('keeps the newest course when route loads resolve in reverse order', async () => {
    const deferred = <T,>() => {
      let resolve!: (value: T) => void
      const promise = new Promise<T>((resolvePromise) => { resolve = resolvePromise })
      return { promise, resolve }
    }
    const oldCourse = deferred<typeof course>()
    const oldGraph = deferred<typeof graph>()
    const nextCourse = { ...course, id: 2, name: '第二门课程' }
    const nextGraph = { nodes: [{ id: 'node-2', node_id: 2, label: '新课程节点', type: '概念', chapter: '第二章' }], edges: [] }
    vi.mocked(courseApi.detail).mockImplementation((id) => id === 1 ? oldCourse.promise : Promise.resolve(nextCourse))
    vi.mocked(graphApi.graph).mockImplementation((id) => id === 1 ? oldGraph.promise : Promise.resolve(nextGraph))

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/courses/:courseId/graph', component: GraphPage }],
    })
    await router.push('/courses/1/graph')
    await router.isReady()
    const wrapper = mount(GraphPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          KnowledgeGraph: { template: '<div />' },
        },
      },
    })

    await Promise.resolve()
    await router.push('/courses/2/graph')
    await flushPromises()
    expect(wrapper.text()).toContain('第二门课程')

    oldCourse.resolve(course)
    oldGraph.resolve(graph)
    await flushPromises()
    expect(wrapper.find('.graph-page-heading').text()).toContain('第二门课程')
    expect(wrapper.find('.graph-page-heading').text()).not.toContain('人工智能导论')
    wrapper.unmount()
  })

  it('keeps node B detail when node A resolves after it', async () => {
    const deferred = <T,>() => {
      let resolve!: (value: T) => void
      const promise = new Promise<T>((resolvePromise) => { resolve = resolvePromise })
      return { promise, resolve }
    }
    const nodeA = deferred<never>()
    const nodeB = deferred<never>()
    const twoNodeGraph = {
      nodes: [
        { id: 'node-1', node_id: 1, label: '节点 A', type: '概念', chapter: '第一章' },
        { id: 'node-2', node_id: 2, label: '节点 B', type: '概念', chapter: '第二章' },
      ],
      edges: [],
    }
    vi.mocked(graphApi.graph).mockResolvedValue(twoNodeGraph)
    vi.mocked(graphApi.node).mockImplementation((id) => id === 1 ? nodeA.promise : nodeB.promise)
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/courses/:courseId/graph', component: GraphPage }],
    })
    await router.push('/courses/1/graph')
    await router.isReady()
    const wrapper = mount(GraphPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          KnowledgeGraph: {
            emits: ['node-click'],
            methods: {
              focusNode() {},
              fitView() {},
              zoomIn() {},
              zoomOut() {},
            },
            template: '<div><button type="button" data-testid="node-a" @click="$emit(\'node-click\', 1)">节点 A</button><button type="button" data-testid="node-b" @click="$emit(\'node-click\', 2)">节点 B</button></div>',
          },
        },
      },
    })
    await flushPromises()

    await wrapper.get('[data-testid="node-b"]').trigger('click')
    nodeB.resolve({ id: 2, course_id: 1, name: '节点 B 详情', type: '概念', description: 'B', chapter: '第二章', keywords: [], created_by_ai: true } as never)
    await flushPromises()
    expect(document.body.textContent).toContain('节点 B 详情')

    nodeA.resolve({ id: 1, course_id: 1, name: '节点 A 详情', type: '概念', description: 'A', chapter: '第一章', keywords: [], created_by_ai: true } as never)
    await flushPromises()
    expect(document.body.textContent).toContain('节点 B 详情')
    expect(document.body.textContent).not.toContain('节点 A 详情')
    wrapper.unmount()
  })
})
