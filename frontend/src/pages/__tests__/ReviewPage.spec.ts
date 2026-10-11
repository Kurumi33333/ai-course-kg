import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ReviewPage from '../ReviewPage.vue'
import { courseApi, resourceApi, reviewApi } from '../../api'
import { candidateNodeFixture, courseFixture, extractionTaskFixture, resourceFixture } from '../../__tests__/apiFixtures'

vi.mock('../../api', () => ({
  courseApi: {
    detail: vi.fn(),
  },
  resourceApi: {
    list: vi.fn(),
    segments: vi.fn().mockResolvedValue([]),
    open: vi.fn(),
  },
  reviewApi: {
    summary: vi.fn(),
    courseNodes: vi.fn(),
    courseRelations: vi.fn(),
    acceptNode: vi.fn(),
    rejectNode: vi.fn(),
    acceptRelation: vi.fn(),
    rejectRelation: vi.fn(),
    bulkAccept: vi.fn(),
    acceptNodeEdit: vi.fn(),
    acceptRelationEdit: vi.fn(),
  },
}))

const candidate = candidateNodeFixture({
  id: 9,
  task_id: 2,
  course_id: 1,
  resource_id: 3,
  name: '神经网络',
  type: '后端不支持的类型',
  confidence: 0.95,
  evidence_text: '原文证据',
})

function createSummary(courseId: number, counts: { pending: number; accepted: number; rejected: number }) {
  return {
    course_id: courseId,
    counts,
    node_counts: counts,
    relation_counts: { pending: 0, accepted: 0, rejected: 0 },
    tasks: [],
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

describe('ReviewPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(resourceApi.segments).mockResolvedValue([])
    vi.mocked(courseApi.detail).mockResolvedValue(courseFixture({
      id: 1,
      name: '人工智能导论',
      code: 'AI-101',
      description: null,
      cover_url: null,
      resource_count: 1,
      node_count: 0,
      relation_count: 0,
    }))
    vi.mocked(resourceApi.list).mockResolvedValue({
      items: [resourceFixture({
        id: 3,
        course_id: 1,
        original_filename: '课程讲义.pdf',
        file_type: 'pdf',
        file_size: 100,
        parse_status: 'parsed',
      })],
      total: 1,
      page: 1,
      page_size: 20,
    })
    vi.mocked(reviewApi.summary).mockResolvedValue({
      course_id: 1,
      counts: { pending: 1, accepted: 0, rejected: 0 },
      node_counts: { pending: 1, accepted: 0, rejected: 0 },
      relation_counts: { pending: 0, accepted: 0, rejected: 0 },
      tasks: [extractionTaskFixture({
        id: 2,
        course_id: 1,
        resource_id: 3,
        status: 'completed',
        error_message: null,
        candidate_node_count: 1,
        candidate_relation_count: 0,
        pending_candidate_node_count: 1,
        pending_candidate_relation_count: 0,
      })],
    })
    vi.mocked(reviewApi.courseNodes).mockImplementation(async (_courseId, options) => ({
      items: options.status === 'pending' ? [candidate] : [],
      total: options.status === 'pending' ? 1 : 0,
      page: 1,
      page_size: 20,
    }))
    vi.mocked(reviewApi.courseRelations).mockResolvedValue({ items: [], total: 0, page: 1, page_size: 20 })
  })

  async function mountReviewAt(path: string) {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/courses/:courseId/review/:taskId?', component: ReviewPage }],
    })
    await router.push(path)
    await router.isReady()
    const wrapper = mount(ReviewPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          Dialog: { props: ['open'], template: '<div v-if="open"><slot /></div>' },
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
    return { router, wrapper }
  }

  it('keeps unsupported candidates visible but disables approval', async () => {
    const nextCandidate = { ...candidate, id: 10, name: '反向传播', evidence_text: '反向传播原文依据' }
    vi.mocked(reviewApi.courseNodes).mockImplementation(async (_courseId, options) => ({
      items: options.status === 'pending' ? [candidate, nextCandidate] : [],
      total: options.status === 'pending' ? 2 : 0,
      page: 1,
      page_size: 20,
    }))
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

    const desk = wrapper.get('.review-decision-desk')
    expect(desk.find('[aria-label="候选审核队列"]').exists()).toBe(true)
    expect(desk.find('.review-evidence-workspace').exists()).toBe(true)
    await wrapper.findAll('.review-queue-item')[1]!.trigger('click')
    await flushPromises()
    expect(wrapper.findAll('.review-queue-item')[1]!.attributes('aria-current')).toBe('true')
    expect(wrapper.get('.review-evidence-inspector').text()).toContain('反向传播')
    await wrapper.findAll('.review-queue-item')[0]!.trigger('click')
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

  it('shows a queue-load error instead of the all-reviewed empty state and retries', async () => {
    vi.mocked(reviewApi.courseNodes).mockRejectedValueOnce(new Error('审核队列暂不可用'))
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
          MotionPage: { template: '<div><slot /></div>' },
          Dialog: { props: ['open'], template: '<div v-if="open"><slot /></div>' },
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

    expect(wrapper.get('.review-decision-queue .error-state').text()).toContain('审核队列暂不可用')
    expect(wrapper.text()).not.toContain('全部候选已审核完毕')

    const retryButton = wrapper.find('.review-decision-queue .error-state button')
    await retryButton.trigger('click')
    await flushPromises()

    expect(wrapper.find('.review-decision-queue .error-state').exists()).toBe(false)
    expect(wrapper.text()).toContain('神经网络')
    wrapper.unmount()
  })

  it('shows a source-segment load error and retries the selected resource', async () => {
    vi.mocked(resourceApi.segments).mockRejectedValueOnce(new Error('原文片段暂不可用'))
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
          MotionPage: { template: '<div><slot /></div>' },
          Dialog: { props: ['open'], template: '<div v-if="open"><slot /></div>' },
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

    const sourceError = wrapper.get('.review-document-page .error-state')
    expect(sourceError.text()).toContain('原文片段暂不可用')
    await sourceError.get('button').trigger('click')
    await flushPromises()

    expect(resourceApi.segments).toHaveBeenCalledTimes(2)
    expect(wrapper.find('.review-document-page .error-state').exists()).toBe(false)
    wrapper.unmount()
  })

  it('keeps source-open errors separate from review decision errors', async () => {
    vi.mocked(reviewApi.rejectNode).mockRejectedValueOnce(new Error('审核操作失败'))
    vi.mocked(resourceApi.open).mockRejectedValueOnce(new Error('原文打开失败'))
    const { wrapper } = await mountReviewAt('/courses/1/review/2')
    await flushPromises()

    await wrapper.get('[aria-label="拒绝 神经网络"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('.review-decision-page > .error-state').text()).toContain('审核操作失败')

    await wrapper.get('.review-document-open').trigger('click')
    await flushPromises()

    expect(wrapper.get('.review-decision-page > .error-state').text()).toContain('审核操作失败')
    expect(wrapper.get('.review-document-page').text()).toContain('原文打开失败')
    wrapper.unmount()
  })

  it('uses course summary counts for aggregate review without status-count requests', async () => {
    vi.mocked(reviewApi.summary).mockResolvedValue(createSummary(1, {
      pending: 17,
      accepted: 4,
      rejected: 2,
    }))
    const { wrapper } = await mountReviewAt('/courses/1/review')
    await flushPromises()

    expect(wrapper.get('.review-header-pending strong').text()).toBe('17')
    expect(wrapper.get('.review-header-complete').text()).toContain('已完成 6')
    expect(reviewApi.summary).toHaveBeenCalledTimes(1)
    expect(reviewApi.courseNodes).toHaveBeenCalledTimes(1)
    expect(reviewApi.courseRelations).toHaveBeenCalledTimes(1)
    expect(vi.mocked(reviewApi.courseNodes).mock.calls[0]?.[1]).toMatchObject({
      taskId: null,
      status: 'pending',
      page: 1,
      pageSize: 10,
    })
    wrapper.unmount()
  })

  it('loads only the next page when pagination changes', async () => {
    const nextCandidate = { ...candidate, id: 10, name: '反向传播' }
    vi.mocked(reviewApi.courseNodes).mockImplementation(async (_courseId, options) => {
      if (options.pageSize === 1) {
        return {
          items: [],
          total: options.status === 'pending' ? 11 : 0,
          page: 1,
          page_size: 1,
        }
      }
      return {
        items: [options.page === 1 ? candidate : nextCandidate],
        total: 11,
        page: options.page,
        page_size: options.pageSize,
      }
    })
    vi.mocked(reviewApi.courseRelations).mockImplementation(async (_courseId, options) => ({
      items: [],
      total: 0,
      page: options.page,
      page_size: options.pageSize,
    }))
    const { router, wrapper } = await mountReviewAt('/courses/1/review/2')
    await flushPromises()

    const nodeCountRequestsBeforePaging = vi.mocked(reviewApi.courseNodes).mock.calls
      .filter(([, options]) => options.pageSize === 1)
    const relationCountRequestsBeforePaging = vi.mocked(reviewApi.courseRelations).mock.calls
      .filter(([, options]) => options.pageSize === 1)
    expect(nodeCountRequestsBeforePaging).toHaveLength(3)
    expect(relationCountRequestsBeforePaging).toHaveLength(3)
    expect(nodeCountRequestsBeforePaging.every(([, options]) => options.taskId === 2)).toBe(true)
    expect(relationCountRequestsBeforePaging.every(([, options]) => options.taskId === 2)).toBe(true)

    await wrapper.get('[aria-label="下一条候选"]').trigger('click')
    await flushPromises()

    const nodeRequests = vi.mocked(reviewApi.courseNodes).mock.calls.map(([, options]) => options)
    const relationRequests = vi.mocked(reviewApi.courseRelations).mock.calls.map(([, options]) => options)
    expect(nodeRequests.filter((options) => options.pageSize === 1)).toHaveLength(3)
    expect(relationRequests.filter((options) => options.pageSize === 1)).toHaveLength(3)
    expect(nodeRequests.filter((options) => options.pageSize !== 1).map((options) => options.page)).toEqual([1, 2])
    expect(relationRequests.filter((options) => options.pageSize !== 1).map((options) => options.page)).toEqual([1, 2])
    expect(wrapper.get('.review-item-position').text()).toBe('11 / 11')

    await router.push('/courses/2/review/2')
    await flushPromises()

    const currentNodeRequests = vi.mocked(reviewApi.courseNodes).mock.calls
    const currentRelationRequests = vi.mocked(reviewApi.courseRelations).mock.calls
    const nodeListRequests = currentNodeRequests.filter(([, options]) => options.pageSize !== 1)
    const relationListRequests = currentRelationRequests.filter(([, options]) => options.pageSize !== 1)
    expect(nodeListRequests.map(([requestedCourseId, options]) => `${requestedCourseId}:${options.taskId}:${options.page}`))
      .toEqual(['1:2:1', '1:2:2', '2:2:1'])
    expect(relationListRequests.map(([requestedCourseId, options]) => `${requestedCourseId}:${options.taskId}:${options.page}`))
      .toEqual(['1:2:1', '1:2:2', '2:2:1'])
    expect(currentNodeRequests.filter(([, options]) => options.pageSize === 1)).toHaveLength(6)
    expect(currentRelationRequests.filter(([, options]) => options.pageSize === 1)).toHaveLength(6)
    wrapper.unmount()
  })

  it('clears aggregate counts on course change and ignores a late summary from the previous course', async () => {
    const firstSummary = deferred<Awaited<ReturnType<typeof reviewApi.summary>>>()
    const secondSummary = deferred<Awaited<ReturnType<typeof reviewApi.summary>>>()
    vi.mocked(reviewApi.summary).mockImplementation((requestedCourseId) => (
      requestedCourseId === 1 ? firstSummary.promise : secondSummary.promise
    ))
    vi.mocked(courseApi.detail).mockImplementation(async (requestedCourseId) => courseFixture({
      id: requestedCourseId,
      name: `课程 ${requestedCourseId}`,
      code: `AI-${requestedCourseId}`,
      description: null,
      cover_url: null,
      resource_count: 1,
      node_count: 0,
      relation_count: 0,
    }))

    const { router, wrapper } = await mountReviewAt('/courses/1/review')
    await flushPromises()
    expect(wrapper.get('.review-header-pending strong').text()).toBe('0')

    await router.push('/courses/2/review')
    await flushPromises()
    expect(wrapper.get('.review-header-pending strong').text()).toBe('0')

    firstSummary.resolve(createSummary(1, { pending: 99, accepted: 0, rejected: 0 }))
    await flushPromises()
    expect(wrapper.get('.review-header-pending strong').text()).toBe('0')

    secondSummary.resolve(createSummary(2, { pending: 7, accepted: 3, rejected: 1 }))
    await flushPromises()
    expect(wrapper.get('.review-header-pending strong').text()).toBe('7')
    wrapper.unmount()
  })

  it('ignores a late candidate queue response after the course route changes', async () => {
    const firstCourseQueue = deferred<Awaited<ReturnType<typeof reviewApi.courseNodes>>>()
    const staleCandidate = candidateNodeFixture({
      id: 30,
      course_id: 1,
      task_id: 2,
      name: '旧课程候选',
    })
    const currentCandidate = candidateNodeFixture({
      id: 31,
      course_id: 2,
      task_id: 2,
      name: '当前课程候选',
    })

    vi.mocked(courseApi.detail).mockImplementation(async (requestedCourseId) => courseFixture({
      id: requestedCourseId,
      name: `课程 ${requestedCourseId}`,
    }))
    vi.mocked(reviewApi.summary).mockImplementation(async (requestedCourseId) => ({
      ...createSummary(requestedCourseId, { pending: 1, accepted: 0, rejected: 0 }),
      tasks: [extractionTaskFixture({ id: 2, course_id: requestedCourseId })],
    }))
    vi.mocked(reviewApi.courseNodes).mockImplementation(async (requestedCourseId, options) => {
      if (options.pageSize === 1) {
        return { items: [], total: 0, page: 1, page_size: 1 }
      }
      if (requestedCourseId === 1) return firstCourseQueue.promise
      return {
        items: [currentCandidate],
        total: 1,
        page: 1,
        page_size: options.pageSize ?? 20,
      }
    })

    const { router, wrapper } = await mountReviewAt('/courses/1/review/2')
    await flushPromises()

    await router.push('/courses/2/review/2')
    await flushPromises()
    expect(wrapper.text()).toContain('当前课程候选')

    firstCourseQueue.resolve({
      items: [staleCandidate],
      total: 1,
      page: 1,
      page_size: 20,
    })
    await flushPromises()

    expect(wrapper.text()).toContain('当前课程候选')
    expect(wrapper.text()).not.toContain('旧课程候选')
    wrapper.unmount()
  })
})
