import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DashboardPage from '../DashboardPage.vue'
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
  name: '人工智能基础',
  code: 'UIQA-AI',
  description: '探索人工智能的核心概念。',
  cover_url: null,
  resource_count: 4,
  node_count: 18,
  relation_count: 26,
  updated_at: '2026-08-10T08:00:00Z',
}

describe('DashboardPage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
    vi.mocked(courseApi.list).mockResolvedValue({ items: [course], total: 1, page: 1, page_size: 100 })
    vi.mocked(graphApi.graph).mockResolvedValue({
      nodes: [
        { id: 'node-1', node_id: 1, label: '机器学习', type: '概念', chapter: '第二章' },
      ],
      edges: [],
    })
    vi.mocked(extractionApi.list).mockResolvedValue({
      items: [
        {
          id: 7,
          course_id: 1,
          resource_id: 3,
          mode: 'hybrid',
          status: 'completed',
          error_message: null,
          candidate_node_count: 5,
          candidate_relation_count: 4,
          pending_candidate_node_count: 2,
          pending_candidate_relation_count: 1,
        },
      ],
      total: 1,
      page: 1,
      page_size: 100,
    })
  })

  async function mountPage() {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/dashboard', component: DashboardPage },
        { path: '/courses', component: { template: '<div />' } },
      ],
    })
    await router.push('/dashboard')
    await router.isReady()
    const wrapper = mount(DashboardPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          DashboardCourseOverview: { props: ['course', 'nextAction'], template: '<div data-testid="course-hero">{{ course.name }} / {{ nextAction.label }}</div>' },
          DashboardSectionCards: { props: ['items'], template: '<div data-testid="insights">{{ items.map((item) => `${item.label}:${item.value}`).join("|") }}</div>' },
          DashboardActivityTable: { props: ['nodes', 'tasks', 'courseNodeCount', 'courseResourceCount', 'canReview'], template: '<div data-testid="activity">{{ nodes.length }} nodes / {{ tasks.length }} tasks / {{ courseNodeCount }} knowledge points / {{ courseResourceCount }} resources / review {{ canReview }}</div>' },
          DashboardTaskDialog: { template: '<div data-testid="task-dialog" />' },
        },
      },
    })
    await flushPromises()
    return { wrapper, router }
  }

  it('renders current course totals, next action, and activity data', async () => {
    const otherCourse = {
      ...course,
      id: 2,
      name: '另一门课程',
      resource_count: 99,
      node_count: 103,
      relation_count: 207,
      updated_at: '2026-08-09T08:00:00Z',
    }
    vi.mocked(courseApi.list).mockResolvedValue({ items: [course, otherCourse], total: 2, page: 1, page_size: 100 })
    const { wrapper } = await mountPage()

    expect(wrapper.get('[data-page-large-title]').text()).toBe('工作台')
    expect(wrapper.text()).not.toContain('系统概览')
    expect(wrapper.text()).toContain('人工智能基础')
    expect(wrapper.get('[data-testid="course-hero"]').text()).toContain('查看抽取任务')
    expect(wrapper.get('[data-testid="insights"]').text()).toContain('资源:4')
    expect(wrapper.get('[data-testid="insights"]').text()).toContain('知识点:18')
    expect(wrapper.get('[data-testid="insights"]').text()).toContain('关系:26')
    expect(wrapper.get('[data-testid="insights"]').text()).toContain('待审核:3')
    expect(wrapper.get('[data-testid="insights"]').text()).not.toContain('103')
    expect(wrapper.get('[data-testid="activity"]').text()).toBe('1 nodes / 1 tasks / 18 knowledge points / 4 resources / review false')
    expect(wrapper.text()).not.toContain('来自课程列表 API')
    wrapper.unmount()
  })

  it('keeps the empty state when no course is available', async () => {
    vi.mocked(courseApi.list).mockResolvedValue({ items: [], total: 0, page: 1, page_size: 100 })
    const { wrapper } = await mountPage()

    expect(wrapper.text()).toContain('还没有课程')
    expect(wrapper.text()).toContain('进入课程管理')
    wrapper.unmount()
  })
})
