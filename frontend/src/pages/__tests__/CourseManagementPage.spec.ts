import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CourseManagementPage from '../CourseManagementPage.vue'
import { courseApi } from '../../api'
import { useAuthStore } from '../../stores/auth.store'
import type { Course, Page } from '../../types'

vi.mock('../../api', () => ({
  courseApi: {
    list: vi.fn(),
    create: vi.fn(),
  },
  reviewApi: {
    summary: vi.fn().mockResolvedValue({
      course_id: 1,
      counts: { pending: 0, accepted: 0, rejected: 0 },
      node_counts: { pending: 0, accepted: 0, rejected: 0 },
      relation_counts: { pending: 0, accepted: 0, rejected: 0 },
      tasks: [],
    }),
  },
}))

describe('CourseManagementPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(courseApi.list).mockResolvedValue({ items: [], total: 0, page: 1, page_size: 20 })
    vi.mocked(courseApi.create).mockResolvedValue({
      id: 1,
      name: '不会提交的课程',
      code: 'TEST-001',
      description: null,
      cover_url: null,
      resource_count: 0,
      node_count: 0,
      relation_count: 0,
    })
  })

  it('renders a real empty state and opens the create sheet without submitting', async () => {
    const pinia = createPinia()
    const auth = useAuthStore(pinia)
    auth.user = {
      id: 1,
      username: '管理员',
      email: 'admin@example.com',
      role: 'admin',
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
    }
    const wrapper = mount(CourseManagementPage, {
      global: {
        plugins: [pinia],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()

    expect(courseApi.list).toHaveBeenCalledTimes(1)
    expect(wrapper.text()).toContain('暂无课程')
    expect(wrapper.get('label[for="course-management-search"]').text()).toContain('搜索课程')
    const createButton = wrapper.findAll('button').find((button) => button.text().includes('创建课程'))
    expect(createButton).toBeTruthy()
    await createButton?.trigger('click')
    await flushPromises()

    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull()
    expect(document.body.textContent).toContain('添加课程基础信息')
    expect(courseApi.create).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('keeps a course-load error exclusive from the empty library and retries', async () => {
    const course: Course = {
      id: 3,
      name: '机器学习基础',
      code: 'ML-101',
      description: null,
      cover_url: null,
      resource_count: 1,
      node_count: 2,
      relation_count: 1,
    }
    vi.mocked(courseApi.list)
      .mockRejectedValueOnce(new Error('课程列表暂不可用'))
      .mockResolvedValueOnce({ items: [course], total: 1, page: 1, page_size: 20 })

    const wrapper = mount(CourseManagementPage, {
      global: {
        plugins: [createPinia()],
        stubs: {
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()

    expect(wrapper.find('.course-management-reference-page .error-state').text()).toContain('课程列表暂不可用')
    expect(wrapper.find('.course-management-empty-frame').exists()).toBe(false)

    const retryButton = wrapper.find('.course-management-reference-page .error-state button')
    await retryButton.trigger('click')
    await flushPromises()

    expect(wrapper.find('.course-management-reference-page .error-state').exists()).toBe(false)
    expect(wrapper.text()).toContain('机器学习基础')
    wrapper.unmount()
  })

  it('uses the real total and keeps the newest fast page response', async () => {
    const requests: Array<{
      page: number | undefined
      resolve: (value: Page<Course>) => void
    }> = []
    const firstCourse = {
      id: 1,
      name: '第一页课程',
      code: 'PAGE-1',
      description: null,
      cover_url: null,
      resource_count: 0,
      node_count: 1,
      relation_count: 0,
    }
    const oldSecondCourse = { ...firstCourse, id: 2, name: '旧第二页' }
    const newestSecondCourse = { ...firstCourse, id: 3, name: '新第二页' }
    vi.mocked(courseApi.list).mockImplementation((options = {}) => new Promise((resolve) => {
      requests.push({ page: options.page, resolve })
    }))
    const wrapper = mount(CourseManagementPage, {
      global: {
        plugins: [createPinia()],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await Promise.resolve()
    expect(requests[0].page).toBe(1)
    requests[0].resolve({ items: [firstCourse], total: 3, page: 1, page_size: 1 })
    await flushPromises()
    expect(wrapper.text()).toContain('共 3 门课程')

    const nextButton = wrapper.get('button[aria-label="课程下一页"]')
    await nextButton.trigger('click')
    await nextButton.trigger('click')
    expect(requests.slice(1).map((request) => request.page)).toEqual([2, 2])
    requests[2].resolve({ items: [newestSecondCourse], total: 3, page: 2, page_size: 1 })
    await flushPromises()
    requests[1].resolve({ items: [oldSecondCourse], total: 3, page: 2, page_size: 1 })
    await flushPromises()

    expect(wrapper.text()).toContain('新第二页')
    expect(wrapper.text()).not.toContain('旧第二页')
    wrapper.unmount()
  })

  it('selects a course when clicking on its card and renders accessible stat labels', async () => {
    const course1 = {
      id: 1,
      name: '操作系统基础',
      code: 'UIQA-OS',
      description: '深入理解计算机系统底层机制',
      cover_url: null,
      resource_count: 5,
      node_count: 42,
      relation_count: 18,
    }
    const course2 = {
      id: 2,
      name: '计算机网络',
      code: 'UIQA-NET',
      description: '网络体系结构与协议',
      cover_url: null,
      resource_count: 2,
      node_count: 15,
      relation_count: 6,
    }
    vi.mocked(courseApi.list).mockResolvedValue({
      items: [course1, course2],
      total: 2,
      page: 1,
      page_size: 20,
    })

    const wrapper = mount(CourseManagementPage, {
      global: {
        plugins: [createPinia()],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          RouterLink: { template: '<a><slot /></a>' },
        },
      },
    })
    await flushPromises()

    expect(wrapper.get('#course-management-featured-title').text()).toBe('操作系统基础')

    const cards = wrapper.findAll('.workspace-course-card')
    expect(cards).toHaveLength(2)

    const resourceStat = wrapper.find('[aria-label="课程资源: 5"]')
    const nodeStat = wrapper.find('[aria-label="知识点: 42"]')
    const relationStat = wrapper.find('[aria-label="知识关系: 18"]')
    expect(resourceStat.exists()).toBe(true)
    expect(nodeStat.exists()).toBe(true)
    expect(relationStat.exists()).toBe(true)

    await cards[1].trigger('click')
    await flushPromises()

    expect(wrapper.get('#course-management-featured-title').text()).toBe('计算机网络')
    expect(cards[1].classes()).toContain('is-selected')

    wrapper.unmount()
  })
})
