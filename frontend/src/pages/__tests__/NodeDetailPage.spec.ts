import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import NodeDetailPage from '../NodeDetailPage.vue'
import { courseApi, graphApi, resourceApi } from '../../api'
import type { KnowledgeNode } from '../../types'

vi.mock('../../api', () => ({
  courseApi: {
    detail: vi.fn(),
  },
  graphApi: {
    node: vi.fn(),
  },
  resourceApi: {
    list: vi.fn(),
    open: vi.fn(),
  },
}))

const mockNode: KnowledgeNode & { prerequisites: KnowledgeNode[]; successors: KnowledgeNode[] } = {
  id: 10,
  course_id: 1,
  name: '卷积神经网络 (CNN)',
  type: '模型',
  chapter: '第三章 深度学习',
  description: '卷积神经网络是一类专门用来处理具有类似网格结构数据的神经网络。',
  keywords: ['卷积层', '池化层', '特征提取'],
  created_by_ai: false,
  prerequisites: [
    { id: 8, course_id: 1, name: '深度前馈网络', type: '模型', chapter: '第二章', created_by_ai: false, description: '', keywords: [] },
  ],
  successors: [
    { id: 12, course_id: 1, name: 'ResNet', type: '模型', chapter: '第四章', created_by_ai: false, description: '', keywords: [] },
  ],
}

const mockCourse = {
  id: 1,
  name: '深度学习导论',
  code: 'DL-101',
  description: null,
  cover_url: null,
  resource_count: 1,
  node_count: 10,
  relation_count: 15,
}

const mockResources = [
  {
    id: 5,
    course_id: 1,
    original_filename: 'CNN基础讲义.pdf',
    file_type: 'pdf',
    file_size: 2048000,
    parse_status: 'parsed',
    created_at: '2026-01-10T00:00:00Z',
  },
]

describe('NodeDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(graphApi.node).mockResolvedValue(mockNode)
    vi.mocked(courseApi.detail).mockResolvedValue(mockCourse)
    vi.mocked(resourceApi.list).mockResolvedValue({
      items: mockResources,
      total: 1,
      page: 1,
      page_size: 20,
    })
  })

  it('renders node details, relations, keywords and resources', async () => {
    const pinia = createPinia()
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/nodes/:nodeId', component: NodeDetailPage },
        { path: '/learning-path/:nodeId', component: { template: '<div>Learning Path</div>' } },
      ],
    })
    await router.push('/nodes/10')
    await router.isReady()

    const wrapper = mount(NodeDetailPage, {
      global: {
        plugins: [pinia, router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('卷积神经网络 (CNN)')
    expect(wrapper.text()).toContain('深度学习导论')
    expect(wrapper.text()).toContain('卷积层')
    expect(wrapper.text()).toContain('池化层')
    expect(wrapper.text()).toContain('特征提取')
    expect(wrapper.text()).toContain('深度前馈网络')
    expect(wrapper.text()).toContain('ResNet')
    expect(wrapper.text()).toContain('CNN基础讲义.pdf')
    expect(wrapper.text()).toContain('生成学习路径')
  })
})
