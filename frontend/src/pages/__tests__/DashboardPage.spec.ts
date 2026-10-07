import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DashboardPage from '../DashboardPage.vue'
import { courseApi, extractionApi, graphApi, resourceApi } from '../../api'
import { useCourseStore } from '../../stores/course.store'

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
  resourceApi: {
    list: vi.fn(),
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
    vi.mocked(resourceApi.list).mockResolvedValue({
      items: [{
        id: 3,
        course_id: 1,
        original_filename: '人工智能导论.pdf',
        file_type: 'pdf',
        file_size: 2048,
        parse_status: 'completed',
        created_at: '2026-08-10T08:00:00Z',
      }],
      total: 1,
      page: 1,
      page_size: 4,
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

  async function mountPage(pinia = createPinia()) {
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
        plugins: [pinia, router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          DashboardCourseOverview: { props: ['course'], template: '<div data-testid="course-overview"><div data-testid="course-totals">{{ course.resource_count }} resources / {{ course.node_count }} nodes / {{ course.relation_count }} relations</div></div>' },
          DashboardGraphPreview: { template: '<div data-testid="dashboard-graph-preview" />' },
          DashboardSectionCards: { props: ['items'], template: '<div data-testid="insights">{{ items.map((item) => `${item.label}:${item.value}`).join("|") }}</div>' },
          DashboardBottomSection: { props: ['resources'], template: '<div data-testid="recent-activity">{{ resources.length }} resources</div>' },
          DashboardActivityTable: { props: ['nodes', 'tasks', 'courseNodeCount', 'courseResourceCount', 'canReview'], template: '<div data-testid="activity">{{ nodes.length }} nodes / {{ tasks.length }} tasks / {{ courseNodeCount }} knowledge points / {{ courseResourceCount }} resources / review {{ canReview }}</div>' },
          DashboardTaskDialog: { template: '<div data-testid="task-dialog" />' },
        },
      },
    })
    await flushPromises()
    return { wrapper, router }
  }

  it('keeps the loading layout while refreshing a cached course dashboard', async () => {
    let resolveGraph!: (value: { nodes: []; edges: [] }) => void
    const graphRequest = new Promise<{ nodes: []; edges: [] }>((resolve) => {
      resolveGraph = resolve
    })
    vi.mocked(graphApi.graph).mockReturnValue(graphRequest)
    const pinia = createPinia()
    const courseStore = useCourseStore(pinia)
    courseStore.courses = [course]
    courseStore.currentCourse = course
    courseStore.courseTotal = 1
    courseStore.allCoursesLoaded = true

    const { wrapper } = await mountPage(pinia)

    expect(document.querySelector('#app .loading-state--page[role="status"]')).not.toBeNull()
    resolveGraph({ nodes: [], edges: [] })
    wrapper.unmount()
  })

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
    expect(wrapper.get('.dashboard-welcome-next-label').text()).toBe('建议下一步')
    expect(wrapper.get('.dashboard-welcome-hero').text()).toContain('查看识别进度')
    expect(wrapper.get('[data-testid="course-totals"]').text()).toBe('4 resources / 18 nodes / 26 relations')
    expect(wrapper.get('[data-testid="course-totals"]').text()).not.toContain('103')
    expect(wrapper.get('[data-testid="recent-activity"]').text()).toBe('1 resources')
    expect(wrapper.get('[data-testid="activity"]').text()).toBe('1 nodes / 1 tasks / 18 knowledge points / 4 resources / review false')
    expect(wrapper.get('.dashboard-workbench-layout').attributes('data-dashboard-guidance')).toBe('false')
    expect(wrapper.get('.dashboard-workbench-overview').element.parentElement).toBe(wrapper.get('.dashboard-workbench-layout .workspace-context-rail').element)
    expect(wrapper.get('.dashboard-workbench-tasks').element.parentElement).toBe(wrapper.get('.dashboard-workbench-layout .workspace-primary-column').element)
    expect(wrapper.get('.dashboard-workbench-layout .workspace-context-rail').find('[data-testid="dashboard-graph-preview"]').exists()).toBe(true)
    expect(wrapper.get('.dashboard-workbench-layout .workspace-primary-column').find('[data-testid="recent-activity"]').exists()).toBe(true)
    expect(wrapper.get('.dashboard-workbench-layout .workspace-context-rail').find('[data-testid="recent-activity"]').exists()).toBe(false)
    expect(wrapper.get('.dashboard-workbench-context').find('[data-testid="course-overview"]').exists()).toBe(true)
    expect(wrapper.find('.dashboard-workbench-flow').exists()).toBe(false)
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

  it('does not show the no-course empty state when loading courses failed', async () => {
    vi.mocked(courseApi.list).mockRejectedValueOnce(new Error('课程服务暂不可用'))
    const { wrapper } = await mountPage()

    expect(wrapper.text()).toContain('工作台加载失败')
    expect(wrapper.text()).toContain('课程服务暂不可用')
    expect(wrapper.text()).not.toContain('还没有课程')
    wrapper.unmount()
  })

  it('keeps the dashboard available when the optional resource activity request fails', async () => {
    vi.mocked(resourceApi.list).mockRejectedValueOnce(new Error('resource activity unavailable'))
    const { wrapper } = await mountPage()

    expect(wrapper.get('.dashboard-welcome-title').text()).toContain('人工智能基础')
    expect(wrapper.get('[data-testid="recent-activity"]').text()).toBe('0 resources')
    expect(wrapper.text()).not.toContain('工作台加载失败')
    wrapper.unmount()
  })

  it('keeps the task queue in the primary column when no task needs attention', async () => {
    vi.mocked(extractionApi.list).mockResolvedValue({ items: [], total: 0, page: 1, page_size: 100 })
    const { wrapper } = await mountPage()

    expect(wrapper.get('.dashboard-workbench-tasks').element.parentElement).toBe(wrapper.get('.dashboard-workbench-layout .workspace-primary-column').element)
    expect(wrapper.get('.dashboard-workbench-tasks [data-testid="activity"]').text()).toContain('0 tasks')
    expect(wrapper.get('.dashboard-welcome-hero').text()).toContain('开始识别')
    wrapper.unmount()
  })

  it('shows the construction guide only while the course has no resources or confirmed knowledge', async () => {
    vi.mocked(courseApi.list).mockResolvedValue({
      items: [{ ...course, resource_count: 0, node_count: 0, relation_count: 0 }],
      total: 1,
      page: 1,
      page_size: 100,
    })
    vi.mocked(graphApi.graph).mockResolvedValue({ nodes: [], edges: [] })
    vi.mocked(resourceApi.list).mockResolvedValue({ items: [], total: 0, page: 1, page_size: 4 })
    vi.mocked(extractionApi.list).mockResolvedValue({ items: [], total: 0, page: 1, page_size: 100 })
    const { wrapper } = await mountPage()

    expect(wrapper.get('.dashboard-workbench-layout').attributes('data-dashboard-guidance')).toBe('true')
    expect(wrapper.find('.dashboard-workbench-flow').exists()).toBe(true)
    expect(wrapper.get('.dashboard-workbench-flow').element.parentElement).toBe(wrapper.get('.dashboard-workbench-layout .workspace-context-rail').element)
    wrapper.unmount()
  })
})
