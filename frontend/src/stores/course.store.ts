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
  let allCoursesRequestVersion = 0
  let coursePageRequestVersion = 0
  let courseRequestVersion = 0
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
    const version = ++allCoursesRequestVersion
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
    currentCourse.value = result.items.find((course) => course.id === activeCourseId)
      || result.items[0]
      || null
    return result
  }

  async function loadCoursePage(page: number, options: PageRequestOptions = {}): Promise<Page<Course> | null> {
    const version = ++coursePageRequestVersion
    const response = await courseApi.list({ ...options, page })
    if (version !== coursePageRequestVersion || options.signal?.aborted) return null
    return response
  }

  async function loadCourse(id: number, options: PageRequestOptions = {}): Promise<Course | null> {
    const version = ++courseRequestVersion
    const course = await courseApi.detail(id, options)
    if (version !== courseRequestVersion || options.signal?.aborted) return null
    currentCourse.value = course
    return course
  }

  return {
    courses,
    courseTotal,
    currentCourse,
    coursesByKnowledgeSize,
    featuredCourse,
    loadAllCourses,
    loadCoursePage,
    loadCourse,
  }
})
