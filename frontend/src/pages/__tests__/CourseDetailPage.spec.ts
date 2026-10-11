import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CourseDetailPage from '../CourseDetailPage.vue'
import { courseApi, extractionApi, resourceApi } from '../../api'
import { appConfig } from '../../config'
import { useAuthStore } from '../../stores/auth.store'
import type { Course, ExtractionTask, Resource } from '../../types'
import { courseFixture, extractionTaskFixture, resourceFixture } from '../../__tests__/apiFixtures'

type Deferred<T> = {
  promise: Promise<T>
  resolve: (value: T) => void
}

function createCourseDetailRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/courses/:courseId', component: CourseDetailPage },
      { path: '/courses/:courseId/extraction', component: CourseDetailPage },
    ],
  })
}

async function openResourceExtractionAction(wrapper: VueWrapper, filename: string) {
  await wrapper.get(`button[aria-label="更多操作：${filename}"]`).trigger('click')
  await flushPromises()
  return [...document.body.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    .find((item) => item.textContent?.includes('智能抽取'))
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

const resource: Resource = resourceFixture({
  id: 3,
  course_id: 1,
  original_filename: '课程讲义.pdf',
  file_type: 'pdf',
  file_size: 1024,
  parse_status: 'parsed',
})

const failedTask: ExtractionTask = extractionTaskFixture({
  id: 7,
  course_id: 1,
  resource_id: 3,
  status: 'failed',
  error_message: '解析服务暂时不可用',
})

describe('CourseDetailPage', () => {
  beforeEach(() => {
    const teleportTarget = document.createElement('div')
    teleportTarget.id = 'app'
    document.body.append(teleportTarget)
    vi.clearAllMocks()
    vi.mocked(courseApi.detail).mockResolvedValue(courseFixture({
      id: 1,
      name: '人工智能导论',
      code: 'AI-101',
      description: '课程描述',
      cover_url: null,
      resource_count: 1,
      node_count: 2,
      relation_count: 1,
    }))
    vi.mocked(resourceApi.list).mockResolvedValue({ items: [resource], total: 1, page: 1, page_size: 20 })
    vi.mocked(extractionApi.list).mockResolvedValue({ items: [failedTask], total: 1, page: 1, page_size: 20 })
    vi.mocked(extractionApi.start).mockResolvedValue({ ...failedTask, id: 8, status: 'pending' })
  })

  afterEach(() => {
    document.getElementById('app')?.remove()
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
    const router = createCourseDetailRouter()
    await router.push('/courses/1/extraction')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
      global: {
        plugins: [pinia, router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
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

  it('does not start extraction when the task list failed to load', async () => {
    vi.mocked(extractionApi.list).mockRejectedValue(new Error('任务列表暂时不可用'))
    const router = createCourseDetailRouter()
    await router.push('/courses/1')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()

    const extractAction = await openResourceExtractionAction(wrapper, resource.original_filename)
    expect(extractAction).toBeTruthy()
    extractAction?.click()
    await flushPromises()

    expect(extractionApi.list).toHaveBeenCalledTimes(1)
    expect(extractionApi.start).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('keeps the course workflow visible and marks the active step on both routes', async () => {
    const router = createCourseDetailRouter()
    await router.push('/courses/1')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()

    const workflow = () => wrapper.get('nav[aria-label="课程建设流程"]')
    expect(workflow().get('[aria-current="page"]').text()).toContain('准备资料')
    expect(wrapper.get('a[aria-label="查看正式知识图谱"]').text()).toContain('图谱')
    expect(wrapper.get('.course-overview-flow').text()).toContain('2 个正式节点')
    expect(wrapper.findAll('.course-overview-flow li')[1]!.attributes('data-state')).toBe('error')
    expect(wrapper.findAll('.course-overview-flow li[aria-current="step"]')).toHaveLength(1)

    await router.push('/courses/1/extraction')
    await flushPromises()
    expect(workflow().get('[aria-current="page"]').text()).toContain('抽取与审核')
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
    const nextCourse = courseFixture({
      id: 2,
      name: '新课程',
      code: 'AI-202',
      description: '新课程描述',
      cover_url: null,
      resource_count: 0,
      node_count: 0,
      relation_count: 0,
    })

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

    const router = createCourseDetailRouter()
    await router.push('/courses/1')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })

    await Promise.resolve()
    await router.push('/courses/2')
    await flushPromises()
    expect(wrapper.text()).toContain('新课程')

    oldCourse.resolve(courseFixture({
      id: 1,
      name: '旧课程',
      code: 'AI-101',
      description: '旧课程描述',
      cover_url: null,
      resource_count: 1,
      node_count: 2,
      relation_count: 1,
    }))
    oldResources.resolve({ items: [resource], total: 1, page: 1, page_size: 20 })
    oldTasks.resolve({ items: [{ ...failedTask, status: 'pending' }], total: 1, page: 1, page_size: 20 })
    await flushPromises()
    vi.advanceTimersByTime(appConfig.extractionPollMs * 2)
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
    const nextCourse = courseFixture({
      id: 2,
      name: '新课程',
      code: 'AI-202',
      description: '新课程描述',
      cover_url: null,
      resource_count: 1,
      node_count: 0,
      relation_count: 0,
    })
    const nextResource = { ...resource, id: 4, course_id: 2, original_filename: '新课程讲义.pdf' }
    const nextTask = { ...failedTask, id: 10, course_id: 2, resource_id: 4, status: 'pending' as const }
    let nextTaskVisible = false
    vi.mocked(courseApi.detail).mockImplementation((id) => id === 1
      ? Promise.resolve(courseFixture({ id: 1, name: '人工智能导论', code: 'AI-101', description: '课程描述', resource_count: 1, node_count: 2, relation_count: 1 }))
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
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()
    const oldCourseExtractAction = await openResourceExtractionAction(wrapper, resource.original_filename)
    expect(oldCourseExtractAction?.getAttribute('aria-disabled')).not.toBe('true')
    oldCourseExtractAction?.click()
    await flushPromises()
    await router.push('/courses/2')
    await flushPromises()
    const newCourseExtractAction = await openResourceExtractionAction(wrapper, nextResource.original_filename)
    expect(newCourseExtractAction?.getAttribute('aria-disabled')).not.toBe('true')
    newCourseExtractAction?.click()
    await flushPromises()
    expect(starts).toHaveLength(2)

    starts[0]!.resolve({ ...failedTask, id: 9, status: 'pending' })
    await flushPromises()
    const activeExtractAction = await openResourceExtractionAction(wrapper, nextResource.original_filename)
    expect(activeExtractAction?.getAttribute('aria-disabled')).toBe('true')
    expect(wrapper.text()).not.toContain('#9')

    nextTaskVisible = true
    starts[1]!.resolve(nextTask)
    await flushPromises()
    expect(wrapper.text()).toContain('新课程讲义.pdf')
    expect(wrapper.text()).toContain('排队中')
    wrapper.unmount()
  })

  it('aborts the active-task preflight request when switching courses', async () => {
    let preflightSignal: AbortSignal | undefined
    let courseOneTaskListCalls = 0
    const nextCourse = courseFixture({
      id: 2,
      name: '新课程',
      code: 'AI-202',
      description: '新课程描述',
      cover_url: null,
      resource_count: 0,
      node_count: 0,
      relation_count: 0,
    })
    vi.mocked(courseApi.detail).mockImplementation((id) => Promise.resolve(
      id === 1 ? courseFixture({
        id: 1,
        name: '人工智能导论',
        code: 'AI-101',
        description: '课程描述',
        resource_count: 1,
        node_count: 2,
        relation_count: 1,
      }) : nextCourse,
    ))
    vi.mocked(resourceApi.list).mockImplementation((id) => Promise.resolve({
      items: id === 1 ? [resource] : [],
      total: id === 1 ? 1 : 0,
      page: 1,
      page_size: 20,
    }))
    vi.mocked(extractionApi.list).mockImplementation((id, options = {}) => {
      if (id === 1 && ++courseOneTaskListCalls === 2) {
        preflightSignal = options.signal
        return new Promise((_resolve, reject) => {
          options.signal?.addEventListener('abort', () => {
            reject(new DOMException('Request aborted', 'AbortError'))
          }, { once: true })
        })
      }

      return Promise.resolve({
        items: id === 1 ? [failedTask] : [],
        total: id === 1 ? 1 : 0,
        page: 1,
        page_size: 20,
      })
    })

    const router = createCourseDetailRouter()
    await router.push('/courses/1')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()
    const extractAction = await openResourceExtractionAction(wrapper, resource.original_filename)
    extractAction?.click()
    await flushPromises()
    expect(preflightSignal).toBeDefined()
    expect(preflightSignal?.aborted).toBe(false)

    await router.push('/courses/2')
    await flushPromises()
    expect(preflightSignal?.aborted).toBe(true)
    expect(wrapper.text()).toContain('新课程')
    expect(extractionApi.start).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('does not let a stale retry response clear a new course retry operation', async () => {
    const deferred = <T,>() => {
      let resolve!: (value: T) => void
      const promise = new Promise<T>((resolvePromise) => { resolve = resolvePromise })
      return { promise, resolve }
    }
    const starts: Array<Deferred<ExtractionTask>> = []
    const nextCourse = courseFixture({
      id: 2,
      name: '新课程',
      code: 'AI-202',
      description: '新课程描述',
      cover_url: null,
      resource_count: 1,
      node_count: 0,
      relation_count: 0,
    })
    const nextResource = { ...resource, id: 4, course_id: 2, original_filename: '新课程讲义.pdf' }
    const failedNextTask = { ...failedTask, id: 11, course_id: 2, resource_id: 4 }
    let nextTaskResponse = failedNextTask
    vi.mocked(courseApi.detail).mockImplementation((id) => id === 1
      ? Promise.resolve(courseFixture({ id: 1, name: '人工智能导论', code: 'AI-101', description: '课程描述', resource_count: 1, node_count: 2, relation_count: 1 }))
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

    const router = createCourseDetailRouter()
    await router.push('/courses/1/extraction')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()
    await wrapper.findAll('button').find((button) => button.text().includes('重试抽取'))?.trigger('click')
    await Promise.resolve()
    await router.push('/courses/2/extraction')
    await flushPromises()
    await wrapper.findAll('button').find((button) => button.text().includes('重试抽取'))?.trigger('click')
    await Promise.resolve()
    expect(starts).toHaveLength(2)

    starts[0]!.resolve({ ...failedTask, id: 12, status: 'pending' })
    await flushPromises()
    const newRetryButton = wrapper.findAll('button').find((button) => button.text().includes('重试抽取'))
    expect(newRetryButton?.attributes('aria-busy')).toBe('true')
    expect(wrapper.text()).not.toContain('#12')

    nextTaskResponse = { ...failedNextTask, id: 13, status: 'pending' }
    starts[1]!.resolve({ ...failedNextTask, id: 13, status: 'pending' })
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
    const router = createCourseDetailRouter()
    await router.push('/courses/1')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()
    expect(wrapper.text()).toContain('共 2 条')
    const resourceSummary = wrapper.get('[aria-label="课程资料概览"]')
    expect(resourceSummary.text()).toContain('文件总量')
    expect(resourceSummary.text()).toContain('可抽取')

    await wrapper.get('button[aria-label="资源下一页"]').trigger('click')
    await flushPromises()
    expect(vi.mocked(resourceApi.list).mock.calls.some((call) => call[1]?.page === 2)).toBe(true)
    await router.push('/courses/1/extraction')
    await flushPromises()
    await wrapper.get('button[aria-label="任务下一页"]').trigger('click')
    await flushPromises()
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
    const router = createCourseDetailRouter()
    await router.push('/courses/1')
    await router.isReady()
    const wrapper = mount(CourseDetailPage, {
      global: {
        plugins: [createPinia(), router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()
    await wrapper.get('button[aria-label="资源下一页"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('课程讲义.pdf')
    expect(wrapper.text()).toContain('资源页失败')

    const resourceError = wrapper.findAll('[role="alert"]').find((alert) => alert.text().includes('资源页失败'))
    await resourceError?.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('资源第二页.pdf')
    expect(wrapper.text()).not.toContain('资源页失败')

    await router.push('/courses/1/extraction')
    await flushPromises()
    await wrapper.get('button[aria-label="任务下一页"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('抽取任务 #7')
    expect(wrapper.text()).toContain('任务页失败')
    const taskError = wrapper.findAll('[role="alert"]').find((alert) => alert.text().includes('任务页失败'))
    await taskError?.get('button').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('抽取任务 #15')
    expect(wrapper.text()).not.toContain('资源页失败')
    wrapper.unmount()
  })
})
