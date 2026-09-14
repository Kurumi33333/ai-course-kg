import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ReviewPage from '../ReviewPage.vue'
import { courseApi, resourceApi, reviewApi } from '../../api'

vi.mock('../../api', () => ({
  courseApi: {
    detail: vi.fn(),
  },
  resourceApi: {
    list: vi.fn(),
  },
  reviewApi: {
    summary: vi.fn(),
    courseNodes: vi.fn(),
    courseRelations: vi.fn(),
    nodes: vi.fn(),
    relations: vi.fn(),
    acceptNode: vi.fn(),
    rejectNode: vi.fn(),
    acceptRelation: vi.fn(),
    rejectRelation: vi.fn(),
    bulkAccept: vi.fn(),
    acceptNodeEdit: vi.fn(),
    acceptRelationEdit: vi.fn(),
  },
}))

const candidate = {
  id: 9,
  task_id: 2,
  course_id: 1,
  resource_id: 3,
  name: '神经网络',
  type: '后端不支持的类型',
  confidence: 0.95,
  evidence_text: '原文证据',
  status: 'pending',
}

describe('ReviewPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(courseApi.detail).mockResolvedValue({
      id: 1,
      name: '人工智能导论',
      code: 'AI-101',
      description: null,
      cover_url: null,
      resource_count: 1,
      node_count: 0,
      relation_count: 0,
    })
    vi.mocked(resourceApi.list).mockResolvedValue({
      items: [{
        id: 3,
        course_id: 1,
        original_filename: '课程讲义.pdf',
        file_type: 'pdf',
        file_size: 100,
        parse_status: 'parsed',
        created_at: '2026-01-01T00:00:00Z',
      }],
      total: 1,
      page: 1,
      page_size: 20,
    })
    vi.mocked(reviewApi.summary).mockResolvedValue({
      course_id: 1,
      counts: { pending: 1, accepted: 0, rejected: 0 },
      node_counts: { pending: 1, accepted: 0, rejected: 0 },
      relation_counts: { pending: 0, accepted: 0, rejected: 0 },
      tasks: [{
        id: 2,
        course_id: 1,
        resource_id: 3,
        mode: 'hybrid',
        status: 'completed',
        error_message: null,
        candidate_node_count: 1,
        candidate_relation_count: 0,
        pending_candidate_node_count: 1,
        pending_candidate_relation_count: 0,
      }],
    })
    vi.mocked(reviewApi.courseNodes).mockImplementation(async (_courseId, options = {}) => ({
      items: options.status === 'pending' ? [candidate] : [],
      total: options.status === 'pending' ? 1 : 0,
      page: 1,
      page_size: 20,
    }))
    vi.mocked(reviewApi.courseRelations).mockResolvedValue({ items: [], total: 0, page: 1, page_size: 20 })
    vi.mocked(reviewApi.nodes).mockImplementation(async (_taskId, options = {}) => ({
      items: options.status === 'pending' ? [candidate] : [],
      total: options.status === 'pending' ? 1 : 0,
      page: 1,
      page_size: 20,
    }))
    vi.mocked(reviewApi.relations).mockResolvedValue({ items: [], total: 0, page: 1, page_size: 20 })
  })

  it('keeps unsupported candidates visible but disables approval', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/courses/:courseId/review/:taskId', component: ReviewPage }],
    })
    await router.push('/courses/1/review/2')
    await router.isReady()
    const wrapper = mount(ReviewPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          Dialog: { props: ['open'], template: '<div v-if="open" data-testid="detail-dialog"><slot /></div>' },
          DialogScrollContent: { template: '<div><slot /></div>' },
          DialogHeader: { template: '<header><slot /></header>' },
          DialogTitle: { template: '<h2><slot /></h2>' },
          DialogDescription: { template: '<p><slot /></p>' },
          Sheet: { props: ['open'], template: '<div v-if="open"><slot /></div>' },
          SheetContent: { template: '<div><slot /></div>' },
          SheetHeader: { template: '<header><slot /></header>' },
          SheetTitle: { template: '<h2><slot /></h2>' },
          SheetDescription: { template: '<p><slot /></p>' },
        },
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('后端不支持的类型')
    const approveButton = wrapper.findAll('button').find((button) => button.attributes('aria-label')?.startsWith('通过 '))
    expect(approveButton).toBeTruthy()
    expect(approveButton?.element.disabled).toBe(true)
    expect(wrapper.text()).toContain('知识点类型不受支持')

    const detailButton = wrapper.findAll('button').find((button) => button.text().trim() === '详情')
    expect(detailButton).toBeTruthy()
    await detailButton?.trigger('click')
    await flushPromises()
    expect(wrapper.find('[aria-label="候选证据与编辑"]').exists()).toBe(true)
    expect(wrapper.find('#review-node-name').exists()).toBe(true)
  })
})
