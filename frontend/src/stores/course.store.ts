import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { courseApi, type PageRequestOptions } from '../api'
import { createLatestRequestScope, type LatestRequest } from '../lib/async'
import { STORAGE_KEYS } from '../lib/storageKeys'
import type { Course, Page } from '../types'

export const useCourseStore = defineStore('course', () => {
  const courses = ref<Course[]>([])
  const courseTotal = ref(0)
  const currentCourse = ref<Course | null>(null)
  const courseCache = new Map<number, Course>()
  const allCoursesLoaded = ref(false)
  const allCoursesRequestScope = createLatestRequestScope()
  const courseRequestScope = createLatestRequestScope()
  let allCoursesRequest: {
    request: LatestRequest
    promise: Promise<Page<Course> | null>
  } | null = null
  const coursesByKnowledgeSize = computed(() => [...courses.value].sort(
    (a, b) => b.node_count - a.node_count
      || b.resource_count - a.resource_count
      || b.relation_count - a.relation_count
      || a.id - b.id,
  ))
  const featuredCourse = computed(() => currentCourse.value || courses.value[0] || null)

  function cacheCourse(course: Course) {
    courseCache.set(course.id, course)
    const cachedCourseIndex = courses.value.findIndex((item) => item.id === course.id)
    if (cachedCourseIndex >= 0) courses.value[cachedCourseIndex] = course
  }

  function setCurrentCourse(course: Course | null) {
    currentCourse.value = course
    if (!course) return

    cacheCourse(course)
  }

  function addCourse(course: Course) {
    const alreadyListed = courses.value.some((item) => item.id === course.id)
    cacheCourse(course)
    if (alreadyListed) return

    courses.value = [...courses.value, course]
    if (allCoursesLoaded.value) {
      courseTotal.value += 1
      return
    }

    courseTotal.value = 0
    allCoursesRequestScope.cancel()
    allCoursesRequest = null
  }

  function removeCourse(id: number) {
    courseCache.delete(id)
    const before = courses.value.length
    courses.value = courses.value.filter((item) => item.id !== id)
    if (courses.value.length < before && courseTotal.value > 0) courseTotal.value -= 1
    if (currentCourse.value?.id === id) setCurrentCourse(courses.value[0] ?? null)
  }

  function storedCourseId() {
    if (typeof window === 'undefined') return null
    const value = Number(window.localStorage.getItem(STORAGE_KEYS.currentCourseId))
    return Number.isInteger(value) && value > 0 ? value : null
  }

  function persistCurrentCourse(course: Course | null) {
    if (typeof window === 'undefined') return
    if (course) window.localStorage.setItem(STORAGE_KEYS.currentCourseId, String(course.id))
    else window.localStorage.removeItem(STORAGE_KEYS.currentCourseId)
  }

  watch(currentCourse, persistCurrentCourse)

  async function loadAllCourses(options: PageRequestOptions = {}): Promise<Page<Course> | null> {
    if (!options.signal && allCoursesRequest?.request.isCurrent()) {
      return allCoursesRequest.promise
    }

    const requestContext = allCoursesRequestScope.begin()
    if (!requestContext) return null
    const isCurrent = () => requestContext.isCurrent() && !options.signal?.aborted
    const requestOptions = options.signal ? options : { ...options, signal: requestContext.signal }
    allCoursesLoaded.value = false
    const request = (async () => {
      try {
        const firstPage = await courseApi.list({ ...requestOptions, page: 1 })
        if (!isCurrent()) return null

        const pages = [firstPage]
        const pageSize = firstPage.page_size
        const pageCount = pageSize > 0 ? Math.ceil(firstPage.total / pageSize) : 1
        for (let page = 2; page <= pageCount; page += 1) {
          const nextPage = await courseApi.list({
            ...requestOptions,
            page,
            ...(pageSize > 0 ? { pageSize } : {}),
          })
          if (!isCurrent()) return null
          pages.push(nextPage)
        }

        if (!isCurrent()) return null
        const result = {
          ...firstPage,
          items: pages.flatMap((page) => page.items),
        }
        courses.value = result.items
        courseTotal.value = firstPage.total
        const activeCourseId = currentCourse.value?.id ?? storedCourseId()
        const selectedCourse = result.items.find((course) => course.id === activeCourseId)
        const populatedCourses = result.items
          .filter((course) => course.resource_count > 0 || course.node_count > 0 || course.relation_count > 0)
          .sort((a, b) => (
            (b.updated_at || '').localeCompare(a.updated_at || '')
            || b.id - a.id
          ))
        setCurrentCourse(selectedCourse || populatedCourses[0] || result.items[0] || null)
        allCoursesLoaded.value = true
        return result
      } catch (caught) {
        if (!isCurrent()) return null
        throw caught
      }
    })()

    if (!options.signal) allCoursesRequest = { request: requestContext, promise: request }
    try {
      return await request
    } finally {
      requestContext.release()
      if (allCoursesRequest?.promise === request) allCoursesRequest = null
    }
  }

  async function ensureAllCoursesLoaded(options: PageRequestOptions = {}) {
    if (allCoursesLoaded.value) return null
    return loadAllCourses(options)
  }

  async function loadCoursePage(page: number, options: PageRequestOptions = {}): Promise<Page<Course> | null> {
    const response = await courseApi.list({ ...options, page })
    return options.signal?.aborted ? null : response
  }

  async function loadCourse(id: number, options: PageRequestOptions = {}): Promise<Course | null> {
    const request = courseRequestScope.begin()
    if (!request) return null
    const isCurrent = () => request.isCurrent() && !options.signal?.aborted
    const requestOptions = options.signal ? options : { ...options, signal: request.signal }
    // SWR: Keep the current course visible while refreshing cached data.
    const cached = courseCache.get(id) || (currentCourse.value?.id === id ? currentCourse.value : null)
    setCurrentCourse(cached)

    try {
      const course = await courseApi.detail(id, requestOptions)
      if (!isCurrent()) return null
      setCurrentCourse(course)
      return course
    } catch (caught) {
      if (!isCurrent()) return null
      throw caught
    } finally {
      request.release()
    }
  }

  return {
    courses,
    courseTotal,
    allCoursesLoaded,
    currentCourse,
    setCurrentCourse,
    addCourse,
    removeCourse,
    coursesByKnowledgeSize,
    featuredCourse,
    loadAllCourses,
    ensureAllCoursesLoaded,
    loadCoursePage,
    loadCourse,
  }
})
