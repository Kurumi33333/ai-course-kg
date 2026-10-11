import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import DashboardTaskQueue from '../DashboardTaskQueue.vue'
import type { ExtractionTask } from '../../../types'
import { extractionTaskFixture } from '../../../__tests__/apiFixtures'

function makeTask({ id, ...overrides }: Partial<ExtractionTask> & Pick<ExtractionTask, 'id'>): ExtractionTask {
  return extractionTaskFixture({
    id,
    course_id: 1,
    resource_id: id + 10,
    mode: 'hybrid',
    status: 'completed',
    candidate_node_count: 0,
    candidate_relation_count: 0,
    ...overrides,
  })
}

async function mountTaskQueue(tasks: ExtractionTask[]) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/dashboard', component: { template: '<div />' } },
      { path: '/courses/:courseId/extraction', component: { template: '<div />' } },
      { path: '/courses/:courseId/review/:taskId', component: { template: '<div />' } },
    ],
  })
  await router.push('/dashboard')
  await router.isReady()

  const wrapper = mount(DashboardTaskQueue, {
    props: {
      tasks,
      courseId: 1,
      courseResourceCount: 1,
      canReview: true,
    },
    global: { plugins: [router] },
  })
  await flushPromises()

  return { router, wrapper }
}

vi.stubGlobal('ResizeObserver', class {
  private readonly callback: ResizeObserverCallback

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
  }

  observe() {
    this.callback([], this as unknown as ResizeObserver)
  }

  unobserve() {}

  disconnect() {}
})

describe('DashboardTaskQueue', () => {
  it('filters tasks by review and processing while keeping all available', async () => {
    const { wrapper } = await mountTaskQueue([
      makeTask({ id: 7, candidate_node_count: 2, pending_candidate_node_count: 2 }),
      makeTask({ id: 8, status: 'running' }),
      makeTask({ id: 9, status: 'pending' }),
      makeTask({ id: 10 }),
    ])

    const filters = wrapper.findAll('[data-slot="tabs-trigger"]')
    expect(filters.map((filter) => filter.attributes('aria-label'))).toEqual([
      '全部 4 项',
      '待审核 1 项',
      '处理中 2 项',
    ])
    expect(wrapper.findAll('.dashboard-task-row')).toHaveLength(4)

    await wrapper.get('[aria-label="待审核 1 项"]').trigger('mousedown', { button: 0 })
    await flushPromises()
    const reviewRows = wrapper.findAll('.dashboard-task-row')
    expect(reviewRows).toHaveLength(1)
    expect(reviewRows[0]!.text()).toContain('抽取任务 #7')
    expect(reviewRows[0]!.get('.dashboard-task-row__meta').text()).toBe('2 个知识点 · 0 条关系')
    expect(reviewRows[0]!.attributes('href')).toBe('/courses/1/review/7')

    await wrapper.get('[aria-label="处理中 2 项"]').trigger('mousedown', { button: 0 })
    await flushPromises()
    const processingRows = wrapper.findAll('.dashboard-task-row')
    expect(processingRows).toHaveLength(2)
    expect(processingRows.map((row) => row.text())).toEqual([
      expect.stringContaining('抽取任务 #8'),
      expect.stringContaining('抽取任务 #9'),
    ])
    expect(processingRows[0]!.text()).toContain('识别中')
    expect(processingRows.every((row) => row.attributes('href') === '/courses/1/extraction')).toBe(true)

    await wrapper.get('[aria-label="全部 4 项"]').trigger('mousedown', { button: 0 })
    await flushPromises()
    expect(wrapper.findAll('.dashboard-task-row')).toHaveLength(4)
    wrapper.unmount()
  })

  it('opens the selected review task with keyboard navigation', async () => {
    const { router, wrapper } = await mountTaskQueue([
      makeTask({ id: 7, candidate_node_count: 2, pending_candidate_node_count: 2 }),
      makeTask({ id: 8, status: 'running' }),
      makeTask({ id: 9, status: 'failed', pending_candidate_relation_count: 1 }),
      makeTask({ id: 10, status: 'pending' }),
      makeTask({ id: 11, pending_candidate_node_count: 1 }),
    ])

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }))
    await wrapper.get('[aria-label="待审核 3 项"]').trigger('mousedown', { button: 0 })
    await flushPromises()
    const failedPendingRow = wrapper.findAll('.dashboard-task-row').find((row) => row.text().includes('抽取任务 #9'))
    expect(failedPendingRow?.text()).toContain('失败 · 待审核')
    expect(failedPendingRow?.attributes('href')).toBe('/courses/1/review/9')

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }))
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/courses/1/review/9')
    wrapper.unmount()
  })

  it('shows distinct filtered and no-task empty messages', async () => {
    const { wrapper } = await mountTaskQueue([
      makeTask({ id: 11 }),
      makeTask({ id: 12, status: 'failed' }),
    ])

    await wrapper.get('[aria-label="待审核 0 项"]').trigger('mousedown', { button: 0 })
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toBe('当前筛选下暂无任务。')

    await wrapper.setProps({ tasks: [makeTask({ id: 11 })] })
    await flushPromises()
    expect(wrapper.findAll('[data-slot="tabs-trigger"]')).toHaveLength(0)
    expect(wrapper.findAll('.dashboard-task-row')).toHaveLength(1)

    await wrapper.setProps({ tasks: [] })
    await flushPromises()
    expect(wrapper.text()).toContain('暂无待处理任务')
    expect(wrapper.text()).not.toContain('已有课程资料，可以从识别任务继续。')
    wrapper.unmount()
  })

  it.each([
    { canReview: false, target: '/courses/1/extraction' },
    { canReview: true, target: '/courses/1/review/7' },
  ])('routes pending candidates based on canReview=$canReview', async ({ canReview, target }) => {
    const { wrapper } = await mountTaskQueue([makeTask({
      id: 7,
      candidate_node_count: 2,
      pending_candidate_node_count: 2,
    })])
    await wrapper.setProps({ canReview })
    await flushPromises()

    expect(wrapper.get('.dashboard-task-row').attributes('href')).toBe(target)
    wrapper.unmount()
  })
})
