import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CourseDetailPage from '../CourseDetailPage.vue'
import { courseApi, extractionApi, resourceApi } from '../../api'
import { uiConfig } from '../../design/tokens'
import { useAuthStore } from '../../stores/auth.store'
import type { Course, ExtractionTask, Resource } from '../../types'

type Deferred<T> = {
  promise: Promise<T>
  resolve: (value: T) => void
}

vi.mock('../../api', () => ({
  courseApi: {
    detail: vi.fn(),
  },
  resourceApi: {
    list: vi.fn(),
    upload: vi.fn(),
  },
  extractionApi: {
    list: vi.fn(),
    start: vi.fn(),
    task: vi.fn(),
  },
}))

const resource = {
  id: 3,
  course_id: 1,
  original_filename: '课程讲义.pdf',
  file_type: 'pdf',
  file_size: 1024,
  parse_status: 'parsed',
  created_at: '2026-01-01T00:00:00Z',
}

const failedTask = {
  id: 7,
  course_id: 1,
  resource_id: 3,
  mode: 'hybrid',
  status: 'failed',
  error_message: '解析服务暂时不可用',
  candidate_node_count: 0,
  candidate_relation_count: 0,
}

describe('CourseDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(courseApi.detail).mockResolvedValue({
      id: 1,
      name: '人工智能导论',
      code: 'AI-101',
      description: '课程描述',
      cover_url: null,
      resource_count: 1,
      node_count: 2,
      relation_count: 1,
    })
    vi.mocked(resourceApi.list).mockResolvedValue({ items: [resource], total: 1, page: 1, page_size: 20 })
    vi.mocked(extractionApi.list).mockResolvedValue({ items: [failedTask], total: 1, page: 1, page_size: 20 })
    vi.mocked(extractionApi.start).mockResolvedValue({ ...failedTask, id: 8, status: 'pending' })
  })

  it('keeps failed tasks retryable and calls the existing extraction start API', async () => {
    const pinia = createPinia()
    const auth = useAuthStore(pinia)
    auth.user = {
      id: 1,
      username: '教师',
      email: 'teacher@example.com',
      role: 'admin',
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
    }
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/courses/:courseId', component: CourseDetailPage }],
    })
    await router.push('/courses/1')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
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

    expect(wrapper.text()).toContain('解析服务暂时不可用')
    const retryButton = wrapper.findAll('button').find((button) => button.text().includes('重试抽取'))
    expect(retryButton).toBeTruthy()
    await retryButton?.trigger('click')
    await flushPromises()
    expect(extractionApi.start).toHaveBeenCalledWith(3)
    wrapper.unmount()
  })

  it('drops an old course generation without polling or overwriting the new course', async () => {
    vi.useFakeTimers()
    const deferred = <T,>() => {
      let resolve!: (value: T) => void
      const promise = new Promise<T>((resolvePromise) => { resolve = resolvePromise })
      return { promise, resolve }
    }
    const oldCourse = deferred<Course>()
    const oldResources = deferred<{ items: Resource[]; total: number; page: number; page_size: number }>()
    const oldTasks = deferred<{ items: ExtractionTask[]; total: number; page: number; page_size: number }>()
    const nextCourse = {
      id: 2,
      name: '新课程',
      code: 'AI-202',
      description: '新课程描述',
      cover_url: null,
      resource_count: 0,
      node_count: 0,
      relation_count: 0,
    }

    vi.mocked(courseApi.detail).mockImplementation((id) => (
      id === 1 ? oldCourse.promise : Promise.resolve(nextCourse)
    ))
    vi.mocked(resourceApi.list).mockImplementation((id) => (
      id === 1
        ? oldResources.promise
        : Promise.resolve({ items: [], total: 0, page: 1, page_size: 20 })
    ))
    vi.mocked(extractionApi.list).mockImplementation((id) => (
      id === 1
        ? oldTasks.promise
        : Promise.resolve({ items: [], total: 0, page: 1, page_size: 20 })
    ))

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/courses/:courseId', component: CourseDetailPage }],
    })
    await router.push('/courses/1')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })

    await Promise.resolve()
    await router.push('/courses/2')
    await flushPromises()
    expect(wrapper.text()).toContain('新课程')

    oldCourse.resolve({
      id: 1,
      name: '旧课程',
      code: 'AI-101',
      description: '旧课程描述',
      cover_url: null,
      resource_count: 1,
      node_count: 2,
      relation_count: 1,
    })
    oldResources.resolve({ items: [resource], total: 1, page: 1, page_size: 20 })
    oldTasks.resolve({ items: [{ ...failedTask, status: 'pending' }], total: 1, page: 1, page_size: 20 })
    await flushPromises()
    vi.advanceTimersByTime(uiConfig.extractionPollMs * 2)
    await flushPromises()

    expect(wrapper.text()).toContain('新课程')
    expect(wrapper.text()).not.toContain('旧课程')
    expect(extractionApi.task).not.toHaveBeenCalled()
    wrapper.unmount()
    vi.useRealTimers()
  })

  it('does not let a stale extract response clear or poll a new course operation', async () => {
    const deferred = <T,>() => {
      let resolve!: (value: T) => void
      const promise = new Promise<T>((resolvePromise) => { resolve = resolvePromise })
      return { promise, resolve }
    }
    const starts: Array<Deferred<ExtractionTask>> = []
    const nextCourse = {
      id: 2,
      name: '新课程',
      code: 'AI-202',
      description: '新课程描述',
      cover_url: null,
      resource_count: 1,
      node_count: 0,
      relation_count: 0,
    }
    const nextResource = { ...resource, id: 4, course_id: 2, original_filename: '新课程讲义.pdf' }
    const nextTask = { ...failedTask, id: 10, course_id: 2, resource_id: 4, status: 'pending' as const }
    let nextTaskVisible = false
    vi.mocked(courseApi.detail).mockImplementation((id) => id === 1
      ? Promise.resolve({ id: 1, name: '人工智能导论', code: 'AI-101', description: '课程描述', cover_url: null, resource_count: 1, node_count: 2, relation_count: 1 })
      : Promise.resolve(nextCourse))
    vi.mocked(resourceApi.list).mockImplementation((id) => Promise.resolve({
      items: id === 1 ? [resource] : [nextResource],
      total: 1,
      page: 1,
      page_size: 20,
    }))
    vi.mocked(extractionApi.list).mockImplementation((id) => Promise.resolve({
      items: id === 1 ? [failedTask] : nextTaskVisible ? [nextTask] : [],
      total: id === 1 ? 1 : nextTaskVisible ? 1 : 0,
      page: 1,
      page_size: 20,
    }))
    vi.mocked(extractionApi.start).mockImplementation(() => {
      const request = deferred<ExtractionTask>()
      starts.push(request)
      return request.promise
    })

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/courses/:courseId', component: CourseDetailPage }],
    })
    await router.push('/courses/1')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()
    await wrapper.findAll('button').find((button) => button.text().includes('智能抽取'))?.trigger('click')
    await Promise.resolve()
    await router.push('/courses/2')
    await flushPromises()
    await wrapper.findAll('button').find((button) => button.text().includes('智能抽取'))?.trigger('click')
    await Promise.resolve()
    expect(starts).toHaveLength(2)

    starts[0].resolve({ ...failedTask, id: 9, status: 'pending' })
    await flushPromises()
    const newExtractButton = wrapper.findAll('button').find((button) => button.text().includes('智能抽取'))
    expect(newExtractButton?.attributes('aria-busy')).toBe('true')
    expect(wrapper.text()).not.toContain('#9')

    nextTaskVisible = true
    starts[1].resolve(nextTask)
    await flushPromises()
    expect(wrapper.text()).toContain('#10')
    wrapper.unmount()
  })

  it('does not let a stale retry response clear a new course retry operation', async () => {
    const deferred = <T,>() => {
      let resolve!: (value: T) => void
      const promise = new Promise<T>((resolvePromise) => { resolve = resolvePromise })
      return { promise, resolve }
    }
    const starts: Array<Deferred<ExtractionTask>> = []
    const nextCourse = {
      id: 2,
      name: '新课程',
      code: 'AI-202',
      description: '新课程描述',
      cover_url: null,
      resource_count: 1,
      node_count: 0,
      relation_count: 0,
    }
    const nextResource = { ...resource, id: 4, course_id: 2, original_filename: '新课程讲义.pdf' }
    const failedNextTask = { ...failedTask, id: 11, course_id: 2, resource_id: 4 }
    let nextTaskResponse = failedNextTask
    vi.mocked(courseApi.detail).mockImplementation((id) => id === 1
      ? Promise.resolve({ id: 1, name: '人工智能导论', code: 'AI-101', description: '课程描述', cover_url: null, resource_count: 1, node_count: 2, relation_count: 1 })
      : Promise.resolve(nextCourse))
    vi.mocked(resourceApi.list).mockImplementation((id) => Promise.resolve({ items: id === 1 ? [resource] : [nextResource], total: 1, page: 1, page_size: 20 }))
    vi.mocked(extractionApi.list).mockImplementation((id) => Promise.resolve({
      items: id === 1 ? [failedTask] : [nextTaskResponse],
      total: 1,
      page: 1,
      page_size: 20,
    }))
    vi.mocked(extractionApi.start).mockImplementation(() => {
      const request = deferred<ExtractionTask>()
      starts.push(request)
      return request.promise
    })

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/courses/:courseId', component: CourseDetailPage }],
    })
    await router.push('/courses/1')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()
    await wrapper.findAll('button').find((button) => button.text().includes('重试抽取'))?.trigger('click')
    await Promise.resolve()
    await router.push('/courses/2')
    await flushPromises()
    await wrapper.findAll('button').find((button) => button.text().includes('重试抽取'))?.trigger('click')
    await Promise.resolve()
    expect(starts).toHaveLength(2)

    starts[0].resolve({ ...failedTask, id: 12, status: 'pending' })
    await flushPromises()
    const newRetryButton = wrapper.findAll('button').find((button) => button.text().includes('重试抽取'))
    expect(newRetryButton?.attributes('aria-busy')).toBe('true')
    expect(wrapper.text()).not.toContain('#12')

    nextTaskResponse = { ...failedNextTask, id: 13, status: 'pending' }
    starts[1].resolve({ ...failedNextTask, id: 13, status: 'pending' })
    await flushPromises()
    expect(wrapper.text()).toContain('#13')
    wrapper.unmount()
  })

  it('uses server totals and independent second pages for resources and tasks', async () => {
    const page2Resource = { ...resource, id: 5, original_filename: '第二页资源.pdf' }
    const page2Task = { ...failedTask, id: 14, status: 'completed' as const }
    vi.mocked(resourceApi.list).mockImplementation((_id, options = {}) => Promise.resolve({
      items: options.page === 2 ? [page2Resource] : [resource],
      total: 2,
      page: options.page || 1,
      page_size: 1,
    }))
    vi.mocked(extractionApi.list).mockImplementation((_id, options = {}) => Promise.resolve({
      items: options.page === 2 ? [page2Task] : [failedTask],
      total: 2,
      page: options.page || 1,
      page_size: 1,
    }))
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/courses/:courseId', component: CourseDetailPage }],
    })
    await router.push('/courses/1')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()
    expect(wrapper.text()).toContain('共 2 条')
    expect(wrapper.text()).toContain('本页资源')

    await wrapper.get('button[aria-label="资源下一页"]').trigger('click')
    await wrapper.get('button[aria-label="任务下一页"]').trigger('click')
    await flushPromises()
    expect(vi.mocked(resourceApi.list).mock.calls.some((call) => call[1]?.page === 2)).toBe(true)
    expect(vi.mocked(extractionApi.list).mock.calls.some((call) => call[1]?.page === 2)).toBe(true)
    expect(wrapper.text()).toContain('第二页资源.pdf')
    expect(wrapper.text()).toContain('#14')
    wrapper.unmount()
  })

  it('keeps successful page one while resource and task page two show independent errors', async () => {
    const page2Resource = { ...resource, id: 6, original_filename: '资源第二页.pdf' }
    const page2Task = { ...failedTask, id: 15, status: 'completed' as const }
    let resourcePage2Failed = true
    let taskPage2Failed = true
    vi.mocked(resourceApi.list).mockImplementation((_id, options = {}) => {
      if (options.page === 2 && resourcePage2Failed) {
        resourcePage2Failed = false
        return Promise.reject(new Error('资源页失败'))
      }
      return Promise.resolve({
        items: options.page === 2 ? [page2Resource] : [resource],
        total: 2,
        page: options.page || 1,
        page_size: 1,
      })
    })
    vi.mocked(extractionApi.list).mockImplementation((_id, options = {}) => {
      if (options.page === 2 && taskPage2Failed) {
        taskPage2Failed = false
        return Promise.reject(new Error('任务页失败'))
      }
      return Promise.resolve({
        items: options.page === 2 ? [page2Task] : [failedTask],
        total: 2,
        page: options.page || 1,
        page_size: 1,
      })
    })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/courses/:courseId', component: CourseDetailPage }],
    })
    await router.push('/courses/1')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()
    await wrapper.get('button[aria-label="资源下一页"]').trigger('click')
    await wrapper.get('button[aria-label="任务下一页"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('课程讲义.pdf')
    expect(wrapper.text()).toContain('抽取任务 #7')
    expect(wrapper.text()).toContain('资源页失败')
    expect(wrapper.text()).toContain('任务页失败')

    const resourceError = wrapper.findAll('[role="alert"]').find((alert) => alert.text().includes('资源页失败'))
    const taskError = wrapper.findAll('[role="alert"]').find((alert) => alert.text().includes('任务页失败'))
    await resourceError?.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('资源第二页.pdf')
    expect(wrapper.text()).toContain('任务页失败')

    await taskError?.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('抽取任务 #15')
    expect(wrapper.text()).not.toContain('资源页失败')
    wrapper.unmount()
  })
})
