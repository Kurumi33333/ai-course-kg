import { computed, ref } from 'vue'
import type { PageRequestOptions } from '../api'
import { errorText } from '../lib/apiError'
import { createLatestRequestScope } from '../lib/async'
import type { Page } from '../types'

type CoursePageOptions = PageRequestOptions & { page: number; signal: AbortSignal }

type CoursePageLoader<T> = (
  courseId: number,
  options: CoursePageOptions,
) => Promise<Page<T>>

type CourseDetailCollectionOptions<T> = {
  loadPage: CoursePageLoader<T>
  isCurrentGeneration: (generation: number, courseId: number) => boolean
}

export function useCourseDetailCollection<T>(options: CourseDetailCollectionOptions<T>) {
  const items = ref<T[]>([])
  const page = ref(1)
  const total = ref(0)
  const pageSize = ref(0)
  const loading = ref(true)
  const error = ref('')
  const errorPage = ref<number | null>(null)
  const pageCount = computed(() => (
    pageSize.value > 0 ? Math.max(1, Math.ceil(total.value / pageSize.value)) : 1
  ))
  const requestScope = createLatestRequestScope()

  async function load(
    requestedPage: number,
    requestedCourseId: number,
    generation: number,
  ) {
    const request = requestScope.begin()
    if (!request) return null
    loading.value = true
    error.value = ''
    errorPage.value = null

    try {
      const response = await options.loadPage(requestedCourseId, {
        page: requestedPage,
        ...(pageSize.value > 0 ? { pageSize: pageSize.value } : {}),
        signal: request.signal,
      })
      if (
        !options.isCurrentGeneration(generation, requestedCourseId)
        || !request.isCurrent()
      ) return null

      items.value = response.items
      page.value = response.page
      total.value = response.total
      pageSize.value = response.page_size
      return response
    } catch (cause) {
      if (
        options.isCurrentGeneration(generation, requestedCourseId)
        && request.isCurrent()
      ) {
        error.value = errorText(cause)
        errorPage.value = requestedPage
      }
      return null
    } finally {
      if (request.isCurrent()) loading.value = false
      request.release()
    }
  }

  function cancel() {
    requestScope.cancel()
    loading.value = false
  }

  function reset() {
    cancel()
    items.value = []
    page.value = 1
    total.value = 0
    pageSize.value = 0
    error.value = ''
    errorPage.value = null
    loading.value = true
  }

  return {
    items,
    page,
    total,
    pageSize,
    pageCount,
    loading,
    error,
    errorPage,
    load,
    cancel,
    reset,
  }
}
