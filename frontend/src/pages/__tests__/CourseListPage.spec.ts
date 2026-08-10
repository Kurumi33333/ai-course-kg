import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CourseListPage from '../CourseListPage.vue'
import { courseApi, extractionApi, graphApi } from '../../api'

vi.mock('../../api', () => ({
  courseApi: {
    list: vi.fn(),
  },
  extractionApi: {
    list: vi.fn(),
  },
  graphApi: {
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

describe('CourseListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(courseApi.list).mockResolvedValue({ items: [course], total: 1, page: 1, page_size: 20 })
    vi.mocked(graphApi.graph).mockResolvedValue({ nodes: [], edges: [] })
    vi.mocked(extractionApi.list).mockResolvedValue({
      items: [
        { id: 7, course_id: 1, resource_id: 3, mode: 'hybrid', status: 'completed', error_message: null, candidate_node_count: 2, candidate_relation_count: 1 },
        { id: 8, course_id: 1, resource_id: 4, mode: 'hybrid', status: 'failed', error_message: '失败任务', candidate_node_count: 0, candidate_relation_count: 0 },
      ],
      total: 2,
      page: 1,
      page_size: 20,
    })
  })

  it('does not show completed or failed tasks in the pending dashboard list', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/dashboard', component: CourseListPage },
        { path: '/courses', component: { template: '<div />' } },
      ],
    })
    await router.push('/dashboard')
    await router.isReady()
    const wrapper = mount(CourseListPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          CourseSummaryRow: { props: ['course'], template: '<div>{{ course.name }}</div>' },
          CourseCard: { props: ['course'], template: '<div>{{ course.name }}</div>' },
        },
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('1')
    expect(wrapper.text()).toContain('暂无抽取任务')
    expect(wrapper.text()).not.toContain('抽取任务 #7')
    expect(wrapper.text()).not.toContain('抽取任务 #8')
    expect(wrapper.text()).not.toContain('失败任务')
    wrapper.unmount()
  })

  it('loads every course page for the dashboard summary and course cards', async () => {
    const firstPage = Array.from({ length: 20 }, (_, index) => ({
      ...course,
      id: index + 1,
      name: `课程 ${index + 1}`,
      node_count: index + 1,
    }))
    const lastCourse = { ...course, id: 21, name: '课程 21', node_count: 99 }
    vi.mocked(courseApi.list).mockImplementation((options = {}) => Promise.resolve({
      items: options.page === 2 ? [lastCourse] : firstPage,
      total: 21,
      page: options.page || 1,
      page_size: 20,
    }))
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/dashboard', component: CourseListPage },
        { path: '/courses', component: { template: '<div />' } },
      ],
    })
    await router.push('/dashboard')
    await router.isReady()
    const wrapper = mount(CourseListPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          CourseSummaryRow: { props: ['course'], template: '<div>{{ course.name }}</div>' },
          CourseCard: { props: ['course'], template: '<div>{{ course.name }}</div>' },
        },
      },
    })
    await flushPromises()

    expect(vi.mocked(courseApi.list).mock.calls.map((call) => call[0]?.page)).toEqual([1, 2])
    expect(wrapper.text()).toContain('当前有 21 门课程')
    expect(wrapper.text()).toContain('课程 21')
    wrapper.unmount()
  })
})
