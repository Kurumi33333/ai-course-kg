import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { courseApi, extractionApi, resourceApi } from '../api'
import { errorText } from '../lib/apiError'
import { createLatestRequestScope, withMinDelay } from '../lib/async'
import { formatResourceSize, isExtractableResource } from '../domain/resourceModel'
import { isExtractionTaskInProgress, summarizeExtractionTasks } from '../domain/extractionTaskModel'
import { courseRouteSections, getCourseRouteKind, parsePositiveRouteId, routePaths } from '../lib/routes'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import { useCourseDetailCollection } from './useCourseDetailCollection'
import { useExtractionTaskPolling } from './useExtractionTaskPolling'
import { useCourseResourceOperations } from './useCourseResourceOperations'
import { useResourceOpening } from './useResourceOpening'
import type { ExtractionTask, Resource } from '../types'

export function useCourseDetailWorkspace() {
  const route = useRoute()
  const router = useRouter()
  const auth = useAuthStore()
  const courseStore = useCourseStore()
  const courseId = computed(() => parsePositiveRouteId(route.params.courseId) ?? 0)
  const isAdmin = computed(() => auth.isAdmin)
  const pageCourse = computed(() => (
    courseStore.currentCourse?.id === courseId.value
      ? courseStore.currentCourse
      : courseStore.courses.find((course) => course.id === courseId.value) ?? null
  ))
  const activeSection = computed(() => (
    getCourseRouteKind(route.path) === courseRouteSections.extraction ? 'extraction' : 'resources'
  ))
  const loading = ref(!pageCourse.value)
  const loadError = ref('')
  const operationError = ref('')
  const { openingResourceId, open: openResource } = useResourceOpening(operationError)
  const courseDetailRequestScope = createLatestRequestScope()
  let pollGeneration = 0
  let componentMounted = false

  function isCurrentGeneration(generation: number, requestedCourseId: number) {
    return componentMounted && generation === pollGeneration && requestedCourseId === courseId.value
  }

  const resourceCollection = useCourseDetailCollection<Resource>({
    loadPage: resourceApi.list,
    isCurrentGeneration,
  })
  const taskCollection = useCourseDetailCollection<ExtractionTask>({
    loadPage: extractionApi.list,
    isCurrentGeneration,
  })
  const resources = resourceCollection.items
  const tasks = taskCollection.items
  const taskPolling = useExtractionTaskPolling({
    isCurrentGeneration,
    isMounted: () => componentMounted,
    onTask: (task) => {
      tasks.value = tasks.value.map((item) => (item.id === task.id ? task : item))
    },
    onError: (error) => {
      operationError.value = errorText(error)
    },
  })

  const resourceSummary = computed(() => ({
    total: resources.value.length,
    ready: resources.value.filter(isExtractableResource).length,
    size: formatResourceSize(resources.value.reduce((sum, resource) => sum + resource.file_size, 0)),
  }))
  const taskSummary = computed(() => {
    const summary = summarizeExtractionTasks(tasks.value)
    return {
      total: summary.total,
      running: summary.inProgress,
      completed: summary.completed,
    }
  })
  const resourcePageCount = resourceCollection.pageCount
  const taskPageCount = taskCollection.pageCount

  async function loadResourcePage(
    requestedPage: number,
    requestedCourseId = courseId.value,
    generation = pollGeneration,
  ) {
    return resourceCollection.load(requestedPage, requestedCourseId, generation)
  }

  async function loadTaskPage(
    requestedPage: number,
    requestedCourseId = courseId.value,
    generation = pollGeneration,
  ) {
    taskPolling.clear()
    const response = await taskCollection.load(requestedPage, requestedCourseId, generation)
    if (!response) return null

    response.items
      .filter((task) => isExtractionTaskInProgress(task.status))
      .forEach((task) => taskPolling.schedule(task.id, requestedCourseId, generation))
    return response
  }

  async function hasActiveTaskForResource(
    resourceId: number,
    requestedCourseId: number,
    generation: number,
    signal: AbortSignal,
  ) {
    if (signal.aborted) return false
    if (tasks.value.some((task) => (
      task.resource_id === resourceId && isExtractionTaskInProgress(task.status)
    ))) return true

    const pageSize = taskCollection.pageSize.value
    if (pageSize === 0) {
      throw new Error('抽取任务列表尚未就绪，请稍后重试。')
    }

    for (let page = 1; page <= taskCollection.pageCount.value; page += 1) {
      const response = await extractionApi.list(requestedCourseId, { page, pageSize, signal })
      if (signal.aborted || !isCurrentGeneration(generation, requestedCourseId)) return false
      if (response.items.some((task) => (
        task.resource_id === resourceId && isExtractionTaskInProgress(task.status)
      ))) return true
    }

    return false
  }

  const resourceOperations = useCourseResourceOperations({
    getCourseId: () => courseId.value,
    getGeneration: () => pollGeneration,
    isCurrentGeneration,
    hasActiveTask: hasActiveTaskForResource,
    operationError,
    loadTaskPage,
    reloadWorkspace: load,
  })

  async function load() {
    const requestedCourseId = courseId.value
    clearPollers()
    const request = courseDetailRequestScope.begin()
    if (!request) return
    const generation = pollGeneration
    resourceCollection.reset()
    taskCollection.reset()
    if (!pageCourse.value) loading.value = true
    loadError.value = ''
    operationError.value = ''
    try {
      const fetchPromise = courseApi.detail(requestedCourseId, { signal: request.signal })
      const course = loading.value ? await withMinDelay(fetchPromise, 350) : await fetchPromise
      if (!request.isCurrent() || !isCurrentGeneration(generation, requestedCourseId)) return
      courseStore.setCurrentCourse(course)
      await Promise.all([
        loadResourcePage(1, requestedCourseId, generation),
        loadTaskPage(1, requestedCourseId, generation),
      ])
    } catch (err) {
      if (request.isCurrent() && isCurrentGeneration(generation, requestedCourseId)) {
        loadError.value = errorText(err)
        resourceCollection.loading.value = false
        taskCollection.loading.value = false
      }
    } finally {
      if (request.isCurrent() && isCurrentGeneration(generation, requestedCourseId)) loading.value = false
      request.release()
    }
  }

  function changeResourcePage(page: number) {
    if (page < 1 || page > resourcePageCount.value || page === resourceCollection.page.value) return
    void loadResourcePage(page)
  }

  function changeTaskPage(page: number) {
    if (page < 1 || page > taskPageCount.value || page === taskCollection.page.value) return
    void loadTaskPage(page)
  }

  function retryResourcePage() {
    void loadResourcePage(resourceCollection.errorPage.value ?? resourceCollection.page.value)
  }

  function retryTaskPage() {
    void loadTaskPage(taskCollection.errorPage.value ?? taskCollection.page.value)
  }

  function clearPollers() {
    pollGeneration += 1
    courseDetailRequestScope.cancel()
    resourceCollection.cancel()
    taskCollection.cancel()
    taskPolling.clear()
    resourceOperations.cancelExtractionOperations()
  }

  function goToCourses() {
    void router.push(routePaths.courses)
  }

  watch(courseId, (nextCourseId, previousCourseId) => {
    if (nextCourseId !== previousCourseId) {
      resourceOperations.resetUpload()
    }
    void load()
  })
  onMounted(() => {
    componentMounted = true
    void load()
  })
  onUnmounted(() => {
    componentMounted = false
    clearPollers()
    courseDetailRequestScope.dispose()
  })

  return {
    auth,
    isAdmin,
    courseId,
    activeSection,
    pageCourse,
    resources,
    tasks,
    loading,
    uploading: resourceOperations.uploading,
    openingResourceId,
    extractingId: resourceOperations.extractingId,
    retryingTaskId: resourceOperations.retryingTaskId,
    loadError,
    operationError,
    uploadError: resourceOperations.uploadError,
    selectedFile: resourceOperations.selectedFile,
    resourceSummary,
    taskSummary,
    resourcePage: resourceCollection.page,
    resourceTotal: resourceCollection.total,
    resourcePageCount,
    resourceLoading: resourceCollection.loading,
    resourcePageError: resourceCollection.error,
    taskPage: taskCollection.page,
    taskTotal: taskCollection.total,
    taskPageCount,
    taskLoading: taskCollection.loading,
    taskPageError: taskCollection.error,
    load,
    upload: resourceOperations.upload,
    openResource,
    extract: resourceOperations.extract,
    retry: resourceOperations.retry,
    retryResourcePage,
    retryTaskPage,
    changeResourcePage,
    changeTaskPage,
    goToCourses,
  }
}
