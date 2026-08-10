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
})
