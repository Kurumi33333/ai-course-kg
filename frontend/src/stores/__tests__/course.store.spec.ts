import { createPinia, disposePinia, setActivePinia, type Pinia } from 'pinia'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { courseApi } from '../../api'
import { deferred } from '../../test/deferred'
import type { Course, Page } from '../../types'
import { useCourseStore } from '../course.store'

vi.mock('../../api', () => ({
  courseApi: { list: vi.fn(), detail: vi.fn() },
}))

function course(id: number): Course {
  return { id, name: `课程 ${id}`, resource_count: 1, node_count: 2, relation_count: 1 }
}

function page(items: Course[], number = 1, total = items.length): Page<Course> {
  return { items, page: number, page_size: 1, total }
}

describe('course store request isolation', () => {
  let pinia: Pinia

  beforeEach(() => {
    vi.resetAllMocks()
    pinia = createPinia()
    setActivePinia(pinia)
  })

  afterEach(() => disposePinia(pinia))

  it('keeps the newer course when an older detail request finishes last', async () => {
    const old = deferred<Course>()
    const latest = deferred<Course>()
    vi.mocked(courseApi.detail).mockReturnValueOnce(old.promise).mockReturnValueOnce(latest.promise)
    const store = useCourseStore()
    const first = store.loadCourse(1)
    const second = store.loadCourse(2)

    latest.resolve(course(2))
    await second
    old.resolve(course(1))
    expect(await first).toBeNull()
    await nextTick()

    expect(store.currentCourse?.id).toBe(2)
    expect(store.courseCache.has(1)).toBe(false)
    expect(localStorage.getItem('kg.currentCourseId')).toBe('2')
  })

  it('ignores errors from a superseded course request', async () => {
    const old = deferred<Course>()
    vi.mocked(courseApi.detail).mockReturnValueOnce(old.promise).mockResolvedValueOnce(course(2))
    const store = useCourseStore()
    const first = store.loadCourse(1)
    await store.loadCourse(2)
    old.reject(new Error('old course failed'))

    expect(await first).toBeNull()
    expect(store.currentCourse?.id).toBe(2)
  })

  it('does not cache or select a response after cancellation', async () => {
    const pending = deferred<Course>()
    const controller = new AbortController()
    vi.mocked(courseApi.detail).mockReturnValue(pending.promise)
    const store = useCourseStore()
    const request = store.loadCourse(1, { signal: controller.signal })
    controller.abort()
    pending.resolve(course(1))

    expect(await request).toBeNull()
    expect(store.currentCourse).toBeNull()
    expect(store.courseCache.size).toBe(0)
    expect(courseApi.detail).toHaveBeenCalledWith(1, { signal: controller.signal })
  })

  it('keeps cached content during revalidation and exposes a current error for retry', async () => {
    const store = useCourseStore()
    const cached = course(1)
    store.courseCache.set(1, cached)
    const pending = deferred<Course>()
    vi.mocked(courseApi.detail).mockReturnValueOnce(pending.promise)
    const request = store.loadCourse(1)
    expect(store.currentCourse).toEqual(cached)
    const failure = expect(request).rejects.toThrow('offline')
    pending.reject(new Error('offline'))
    await failure
    expect(store.currentCourse).toEqual(cached)

    const fresh = { ...cached, name: '更新后的课程' }
    vi.mocked(courseApi.detail).mockResolvedValueOnce(fresh)
    await store.loadCourse(1)
    expect(store.currentCourse).toEqual(fresh)
    expect(store.courseCache.get(1)).toEqual(fresh)
  })

  it('loads every page and restores the selected course from a later page', async () => {
    localStorage.setItem('kg.currentCourseId', '2')
    vi.mocked(courseApi.list)
      .mockResolvedValueOnce(page([course(1)], 1, 2))
      .mockResolvedValueOnce(page([course(2)], 2, 2))
    const store = useCourseStore()
    await store.loadAllCourses()

    expect(courseApi.list).toHaveBeenNthCalledWith(2, { page: 2, pageSize: 1 })
    expect(store.courses.map((item) => item.id)).toEqual([1, 2])
    expect(store.courseTotal).toBe(2)
    expect(store.currentCourse?.id).toBe(2)
  })

  it('preserves the previous complete list when a later page fails', async () => {
    const store = useCourseStore()
    store.courses = [course(9)]
    store.courseTotal = 1
    store.currentCourse = course(9)
    vi.mocked(courseApi.list)
      .mockResolvedValueOnce(page([course(1)], 1, 2))
      .mockRejectedValueOnce(new Error('page two unavailable'))

    await expect(store.loadAllCourses()).rejects.toThrow('page two unavailable')
    expect(store.courses.map((item) => item.id)).toEqual([9])
    expect(store.courseTotal).toBe(1)
    expect(store.currentCourse?.id).toBe(9)
  })

  it('does not publish an obsolete full list after a newer refresh completes', async () => {
    const oldSecondPage = deferred<Page<Course>>()
    vi.mocked(courseApi.list)
      .mockResolvedValueOnce(page([course(1)], 1, 2))
      .mockReturnValueOnce(oldSecondPage.promise)
      .mockResolvedValueOnce(page([course(3)]))
    const store = useCourseStore()
    const old = store.loadAllCourses()
    await vi.waitFor(() => expect(courseApi.list).toHaveBeenCalledTimes(2))
    await store.loadAllCourses()
    oldSecondPage.resolve(page([course(2)], 2, 2))

    expect(await old).toBeNull()
    expect(store.courses.map((item) => item.id)).toEqual([3])
    expect(store.currentCourse?.id).toBe(3)
  })
})
