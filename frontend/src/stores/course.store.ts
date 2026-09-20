import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { courseApi } from '../api'
import type { PageRequestOptions } from '../api'
import type { Course, Page } from '../types'

export const useCourseStore = defineStore('course', () => {
  const currentCourseStorageKey = 'kg.currentCourseId'
  const courses = ref<Course[]>([])
  const courseTotal = ref(0)
  const currentCourse = ref<Course | null>(null)
  const allCoursesLoaded = ref(false)
  let allCoursesRequestVersion = 0
  let coursePageRequestVersion = 0
  let courseRequestVersion = 0
  let allCoursesPromise: Promise<Page<Course> | null> | null = null
  const coursesByKnowledgeSize = computed(() => [...courses.value].sort(
    (a, b) => b.node_count - a.node_count
      || b.resource_count - a.resource_count
      || b.relation_count - a.relation_count
      || a.id - b.id,
  ))
  const featuredCourse = computed(() => currentCourse.value || courses.value[0] || null)

  function storedCourseId() {
    if (typeof window === 'undefined') return null
    const value = Number(window.localStorage.getItem(currentCourseStorageKey))
    return Number.isInteger(value) && value > 0 ? value : null
  }

  function persistCurrentCourse(course: Course | null) {
    if (typeof window === 'undefined') return
    if (course) window.localStorage.setItem(currentCourseStorageKey, String(course.id))
    else window.localStorage.removeItem(currentCourseStorageKey)
  }

  watch(currentCourse, persistCurrentCourse)

  async function loadAllCourses(options: PageRequestOptions = {}): Promise<Page<Course> | null> {
    if (!options.signal && allCoursesPromise) return allCoursesPromise

    const version = ++allCoursesRequestVersion
    allCoursesLoaded.value = false
    const request = (async () => {
      const firstPage = await courseApi.list({ ...options, page: 1 })
      if (version !== allCoursesRequestVersion || options.signal?.aborted) return null

      const pages = [firstPage]
      const pageSize = firstPage.page_size
      const pageCount = pageSize > 0 ? Math.ceil(firstPage.total / pageSize) : 1
      for (let page = 2; page <= pageCount; page += 1) {
        const nextPage = await courseApi.list({
          ...options,
          page,
          ...(pageSize > 0 ? { pageSize } : {}),
        })
        if (version !== allCoursesRequestVersion || options.signal?.aborted) return null
        pages.push(nextPage)
      }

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
      currentCourse.value = selectedCourse || populatedCourses[0] || result.items[0] || null
      allCoursesLoaded.value = true
      return result
    })()

    if (!options.signal) allCoursesPromise = request
    try {
      return await request
    } finally {
      if (allCoursesPromise === request) allCoursesPromise = null
    }
  }

  async function ensureAllCoursesLoaded(options: PageRequestOptions = {}) {
    if (allCoursesLoaded.value) return null
    return loadAllCourses(options)
  }

  async function loadCoursePage(page: number, options: PageRequestOptions = {}): Promise<Page<Course> | null> {
    const version = ++coursePageRequestVersion
    const response = await courseApi.list({ ...options, page })
    if (version !== coursePageRequestVersion || options.signal?.aborted) return null
    return response
  }

  const courseCache = ref<Map<number, Course>>(new Map())

  async function loadCourse(id: number, options: PageRequestOptions = {}): Promise<Course | null> {
    const version = ++courseRequestVersion
    // SWR: If already in memory cache or current, don't clear to avoid flashing skeleton
    const cached = courseCache.value.get(id) || (currentCourse.value?.id === id ? currentCourse.value : null)
    if (cached) {
      currentCourse.value = cached
    } else {
      currentCourse.value = null
    }

    try {
      const course = await courseApi.detail(id, options)
      if (version !== courseRequestVersion || options.signal?.aborted) return null
      currentCourse.value = course
      courseCache.value.set(id, course)
      return course
    } catch (err) {
      if (version !== courseRequestVersion || options.signal?.aborted) return null
      throw err
    }
  }

  return {
    courses,
    courseTotal,
    allCoursesLoaded,
    currentCourse,
    courseCache,
    coursesByKnowledgeSize,
    featuredCourse,
    loadAllCourses,
    ensureAllCoursesLoaded,
    loadCoursePage,
    loadCourse,
  }
})
