import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../lib/apiError'
import { createLatestRequestScope, type LatestRequest } from '../lib/async'
import { nodeRoutes } from '../lib/routes'
import { useCourseStore } from '../stores/course.store'
import type { SearchResult } from '../types'
import { appConfig } from '../config'
import { useSearchHistory } from './useSearchHistory'

const SEARCH_DEBOUNCE_MS = 300

export function useKnowledgeSearch(initialCourseId?: number | null) {
  const router = useRouter()
  const courseStore = useCourseStore()
  const query = ref('')
  const loading = ref(false)
  const error = ref('')
  const searched = ref(false)
  const results = ref<SearchResult[]>([])
  const selectedCourseId = ref<number | null>(initialCourseId ?? null)
  const { addRecentSearch, searchSuggestions } = useSearchHistory(appConfig.recentSearchLimit)
  const searchRequestScope = createLatestRequestScope()
  const courseRequestScope = createLatestRequestScope()
  let activeSearchKey = ''
  let activeSearchPromise: Promise<void> | null = null
  let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null
  let disposed = false

  const currentCourse = computed(() => {
    if (selectedCourseId.value !== null) {
      return courseStore.courses.find((course) => course.id === selectedCourseId.value)
        || (courseStore.currentCourse?.id === selectedCourseId.value ? courseStore.currentCourse : null)
    }

    return courseStore.currentCourse || [...courseStore.courses].sort(
      (left, right) => right.node_count - left.node_count || left.id - right.id,
    )[0] || null
  })

  async function ensureCourses(signal?: AbortSignal) {
    if (courseStore.courseTotal === 0 || courseStore.courses.length < courseStore.courseTotal) {
      await courseStore.loadAllCourses(signal ? { signal } : {})
    }
    if (disposed || signal?.aborted) return
    if (selectedCourseId.value === null && currentCourse.value) {
      selectedCourseId.value = currentCourse.value.id
    }
  }

  function invalidateActiveSearch() {
    searchRequestScope.cancel()
    activeSearchKey = ''
    activeSearchPromise = null
  }

  function isActiveSearch(request: LatestRequest) {
    return !disposed && request.isCurrent()
  }

  function clearSearchDebounce() {
    if (searchDebounceTimer !== null) clearTimeout(searchDebounceTimer)
    searchDebounceTimer = null
  }

  async function search() {
    clearSearchDebounce()
    if (disposed) return

    const keyword = query.value.trim()
    error.value = ''
    if (!keyword) {
      invalidateActiveSearch()
      results.value = []
      searched.value = false
      loading.value = false
      return
    }

    searched.value = true
    const key = `${currentCourse.value?.id ?? 'none'}:${keyword}`
    if (activeSearchKey === key && activeSearchPromise) {
      await activeSearchPromise
      return
    }

    const requestContext = searchRequestScope.begin()
    if (!requestContext) return
    activeSearchKey = key
    results.value = []
    loading.value = true

    const request = (async () => {
      try {
        await ensureCourses(requestContext.signal)
        if (!isActiveSearch(requestContext)) return

        const course = currentCourse.value
        activeSearchKey = `${course?.id ?? 'none'}:${keyword}`
        if (course) {
          results.value = await graphApi.search(course.id, keyword, {
            signal: requestContext.signal,
          })
          if (!isActiveSearch(requestContext)) return
        }

        addRecentSearch(keyword)
      } catch (caught) {
        if (isActiveSearch(requestContext)) error.value = errorText(caught)
      } finally {
        if (isActiveSearch(requestContext)) {
          loading.value = false
          activeSearchKey = ''
          activeSearchPromise = null
        }
        requestContext.release()
      }
    })()
    activeSearchPromise = request
    await request
  }

  watch(query, (value) => {
    clearSearchDebounce()
    if (!value.trim()) {
      void search()
      return
    }

    invalidateActiveSearch()
    error.value = ''
    loading.value = true
    searchDebounceTimer = setTimeout(() => {
      searchDebounceTimer = null
      void search()
    }, SEARCH_DEBOUNCE_MS)
  }, { flush: 'sync' })

  async function changeCourseScope() {
    if (query.value.trim()) {
      await search()
      return
    }

    invalidateActiveSearch()
    results.value = []
    error.value = ''
    loading.value = false
    searched.value = false
  }

  async function applySuggestion(value: string) {
    query.value = value
    await search()
  }

  function openNode(nodeId: number) {
    void router.push(nodeRoutes.detail(nodeId))
  }

  onMounted(async () => {
    const request = courseRequestScope.begin()
    if (!request) return
    try {
      await ensureCourses(request.signal)
    } catch (caught) {
      if (!disposed && request.isCurrent()) error.value = errorText(caught)
    } finally {
      request.release()
    }
  })

  onBeforeUnmount(() => {
    disposed = true
    clearSearchDebounce()
    invalidateActiveSearch()
    searchRequestScope.dispose()
    courseRequestScope.dispose()
  })

  return {
    applySuggestion,
    changeCourseScope,
    currentCourse,
    error,
    loading,
    openNode,
    query,
    results,
    searched,
    search,
    searchSuggestions,
    selectedCourseId,
  }
}
