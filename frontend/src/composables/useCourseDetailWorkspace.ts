import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { courseApi, extractionApi, resourceApi } from '../api'
import { errorText } from '../api/client'
import { openUrlInNewTab } from '../lib/open-url'
import { withMinDelay } from '../lib/utils'
import { isExtractableResource } from '../domain/resourceModel'
import { uiConfig } from '../design/tokens'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import type { Course, ExtractionTask, Resource } from '../types'

export function useCourseDetailWorkspace() {
  const route = useRoute()
  const router = useRouter()
  const auth = useAuthStore()
  const courseStore = useCourseStore()
  const courseId = computed(() => Number(route.params.courseId))
  const isAdmin = computed(() => auth.isAdmin)
  const pageCourse = ref<Course | null>(
    courseStore.courses.find((course) => course.id === Number(route.params.courseId)) || null,
  )
  const activeSection = computed(() => (
    route.path.endsWith('/extraction') ? 'extraction' : 'resources'
  ))
  const resources = ref<Resource[]>([])
  const tasks = ref<ExtractionTask[]>([])
  const loading = ref(!pageCourse.value)
  const uploading = ref(false)
  const openingResourceId = ref<number | null>(null)
  const extractingId = ref<number | null>(null)
  const retryingTaskId = ref<number | null>(null)
  const loadError = ref('')
  const operationError = ref('')
  const uploadError = ref('')
  const selectedFile = ref<File | null>(null)
  const timers = new Map<number, number>()
  const pollControllers = new Map<number, AbortController>()
  const resourcePage = ref(1)
  const resourceTotal = ref(0)
  const resourcePageSize = ref(0)
  const resourceLoading = ref(false)
  const resourcePageError = ref('')
  const resourcePageErrorPage = ref<number | null>(null)
  const taskPage = ref(1)
  const taskTotal = ref(0)
  const taskPageSize = ref(0)
  const taskLoading = ref(false)
  const taskPageError = ref('')
  const taskPageErrorPage = ref<number | null>(null)
  let resourceRequestVersion = 0
  let taskRequestVersion = 0
  let resourceRequestController: AbortController | null = null
  let taskRequestController: AbortController | null = null
  let pollGeneration = 0
  let componentMounted = false
  let operationSequence = 0
  let activeExtractOperationId = 0
  let activeRetryOperationId = 0

  const resourceSummary = computed(() => ({
    total: resources.value.length,
    ready: resources.value.filter(isExtractableResource).length,
    size: formatTotalSize(resources.value.reduce((sum, resource) => sum + resource.file_size, 0)),
  }))
  const taskSummary = computed(() => ({
    total: tasks.value.length,
    running: tasks.value.filter((task) => task.status === 'running' || task.status === 'pending').length,
    completed: tasks.value.filter((task) => task.status === 'completed').length,
  }))
  const resourcePageCount = computed(() => pageCount(resourceTotal.value, resourcePageSize.value))
  const taskPageCount = computed(() => pageCount(taskTotal.value, taskPageSize.value))

  function pageCount(total: number, pageSize: number) {
    return pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1
  }

  function formatTotalSize(bytes: number) {
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  async function openResource(resource: Resource) {
    openingResourceId.value = resource.id
    operationError.value = ''
    try {
      const result = await resourceApi.open(resource)
      if (result.kind === 'external') {
        openUrlInNewTab(result.url)
        return
      }
      const objectUrl = URL.createObjectURL(result.blob)
      openUrlInNewTab(objectUrl)
    } catch (err) {
      operationError.value = errorText(err)
    } finally {
      openingResourceId.value = null
    }
  }

  function isCurrentGeneration(generation: number, requestedCourseId: number) {
    return componentMounted && generation === pollGeneration && requestedCourseId === courseId.value
  }

  async function loadResourcePage(
    requestedPage: number,
    requestedCourseId = courseId.value,
    generation = pollGeneration,
  ) {
    const version = ++resourceRequestVersion
    resourceRequestController?.abort()
    const controller = new AbortController()
    resourceRequestController = controller
    resourceLoading.value = true
    resourcePageError.value = ''
    resourcePageErrorPage.value = null
    const options = {
      page: requestedPage,
      ...(resourcePageSize.value > 0 ? { pageSize: resourcePageSize.value } : {}),
      signal: controller.signal,
    }
    try {
      const response = await resourceApi.list(requestedCourseId, options)
      if (!isCurrentGeneration(generation, requestedCourseId) || version !== resourceRequestVersion || controller.signal.aborted) return
      resources.value = response.items
      resourcePage.value = response.page
      resourceTotal.value = response.total
      resourcePageSize.value = response.page_size
    } catch (err) {
      if (isCurrentGeneration(generation, requestedCourseId) && version === resourceRequestVersion && !controller.signal.aborted) {
        resourcePageError.value = errorText(err)
        resourcePageErrorPage.value = requestedPage
      }
      return null
    } finally {
      if (resourceRequestController === controller) {
        resourceRequestController = null
        if (version === resourceRequestVersion) resourceLoading.value = false
      }
    }
  }

  async function loadTaskPage(
    requestedPage: number,
    requestedCourseId = courseId.value,
    generation = pollGeneration,
  ) {
    const version = ++taskRequestVersion
    taskRequestController?.abort()
    clearTaskPollers()
    const controller = new AbortController()
    taskRequestController = controller
    taskLoading.value = true
    taskPageError.value = ''
    taskPageErrorPage.value = null
    const options = {
      page: requestedPage,
      ...(taskPageSize.value > 0 ? { pageSize: taskPageSize.value } : {}),
      signal: controller.signal,
    }
    try {
      const response = await extractionApi.list(requestedCourseId, options)
      if (!isCurrentGeneration(generation, requestedCourseId) || version !== taskRequestVersion || controller.signal.aborted) return
      tasks.value = response.items
      taskPage.value = response.page
      taskTotal.value = response.total
      taskPageSize.value = response.page_size
      tasks.value
        .filter((task) => task.status === 'running' || task.status === 'pending')
        .forEach((task) => pollTask(task.id, requestedCourseId, generation))
    } catch (err) {
      if (isCurrentGeneration(generation, requestedCourseId) && version === taskRequestVersion && !controller.signal.aborted) {
        taskPageError.value = errorText(err)
        taskPageErrorPage.value = requestedPage
      }
      return null
    } finally {
      if (taskRequestController === controller) {
        taskRequestController = null
        if (version === taskRequestVersion) taskLoading.value = false
      }
    }
  }

  async function load() {
    const requestedCourseId = Number(route.params.courseId)
    clearPollers()
    const generation = pollGeneration
    resourcePage.value = 1
    resourceTotal.value = 0
    resourcePageSize.value = 0
    resourcePageError.value = ''
    resourcePageErrorPage.value = null
    taskPage.value = 1
    taskTotal.value = 0
    taskPageSize.value = 0
    taskPageError.value = ''
    taskPageErrorPage.value = null
    resources.value = []
    tasks.value = []
    if (pageCourse.value?.id !== requestedCourseId) {
      pageCourse.value = courseStore.courses.find((course) => course.id === requestedCourseId) || null
    }
    if (!pageCourse.value) loading.value = true
    loadError.value = ''
    operationError.value = ''
    try {
      const fetchPromise = courseApi.detail(requestedCourseId)
      const course = loading.value ? await withMinDelay(fetchPromise, 350) : await fetchPromise
      if (!isCurrentGeneration(generation, requestedCourseId)) return
      pageCourse.value = course
      courseStore.currentCourse = course
      await Promise.all([
        loadResourcePage(1, requestedCourseId, generation),
        loadTaskPage(1, requestedCourseId, generation),
      ])
    } catch (err) {
      if (isCurrentGeneration(generation, requestedCourseId)) loadError.value = errorText(err)
    } finally {
      if (isCurrentGeneration(generation, requestedCourseId)) loading.value = false
    }
  }

  function changeResourcePage(page: number) {
    if (page < 1 || page > resourcePageCount.value || page === resourcePage.value) return
    void loadResourcePage(page)
  }

  function changeTaskPage(page: number) {
    if (page < 1 || page > taskPageCount.value || page === taskPage.value) return
    void loadTaskPage(page)
  }

  function retryResourcePage() {
    void loadResourcePage(resourcePageErrorPage.value ?? resourcePage.value)
  }

  function retryTaskPage() {
    void loadTaskPage(taskPageErrorPage.value ?? taskPage.value)
  }

  async function upload(file: File) {
    selectedFile.value = file
    uploading.value = true
    uploadError.value = ''
    try {
      await resourceApi.upload(courseId.value, file)
      selectedFile.value = null
      await load()
    } catch (err) {
      uploadError.value = errorText(err)
    } finally {
      uploading.value = false
    }
  }

  async function extract(resource: Resource) {
    if (extractingId.value !== null || tasks.value.some((task) => task.resource_id === resource.id && ['running', 'pending'].includes(task.status))) {
      operationError.value = '该资源已有抽取任务正在处理，请等待当前任务完成。'
      return
    }
    const requestedCourseId = courseId.value
    const generation = pollGeneration
    const operationId = ++operationSequence
    activeExtractOperationId = operationId
    extractingId.value = resource.id
    operationError.value = ''
    try {
      await extractionApi.start(resource.id)
      if (!isCurrentOperation(requestedCourseId, generation, operationId, 'extract')) return
      await loadTaskPage(1, requestedCourseId, generation)
      if (!isCurrentOperation(requestedCourseId, generation, operationId, 'extract')) return
    } catch (err) {
      if (isCurrentOperation(requestedCourseId, generation, operationId, 'extract')) operationError.value = errorText(err)
    } finally {
      if (activeExtractOperationId === operationId && isCurrentGeneration(generation, requestedCourseId)) {
        activeExtractOperationId = 0
        extractingId.value = null
      }
    }
  }

  async function retry(task: ExtractionTask) {
    if (retryingTaskId.value !== null || tasks.value.some((item) => item.resource_id === task.resource_id && ['running', 'pending'].includes(item.status))) {
      operationError.value = '该资源已有抽取任务正在处理，请勿重复发起。'
      return
    }
    const requestedCourseId = courseId.value
    const generation = pollGeneration
    const operationId = ++operationSequence
    activeRetryOperationId = operationId
    retryingTaskId.value = task.id
    operationError.value = ''
    try {
      await extractionApi.start(task.resource_id)
      if (!isCurrentOperation(requestedCourseId, generation, operationId, 'retry')) return
      await loadTaskPage(1, requestedCourseId, generation)
      if (!isCurrentOperation(requestedCourseId, generation, operationId, 'retry')) return
    } catch (err) {
      if (isCurrentOperation(requestedCourseId, generation, operationId, 'retry')) operationError.value = errorText(err)
    } finally {
      if (activeRetryOperationId === operationId && isCurrentGeneration(generation, requestedCourseId)) {
        activeRetryOperationId = 0
        retryingTaskId.value = null
      }
    }
  }

  function isCurrentOperation(
    requestedCourseId: number,
    generation: number,
    operationId: number,
    kind: 'extract' | 'retry',
  ) {
    return isCurrentGeneration(generation, requestedCourseId)
      && (kind === 'extract' ? activeExtractOperationId : activeRetryOperationId) === operationId
  }

  function clearTaskPollers() {
    timers.forEach((timer) => window.clearTimeout(timer))
    timers.clear()
    pollControllers.forEach((controller) => controller.abort())
    pollControllers.clear()
  }

  function clearPollers() {
    pollGeneration += 1
    resourceRequestVersion += 1
    taskRequestVersion += 1
    resourceRequestController?.abort()
    taskRequestController?.abort()
    resourceRequestController = null
    taskRequestController = null
    clearTaskPollers()
    resourceLoading.value = false
    taskLoading.value = false
    activeExtractOperationId = 0
    activeRetryOperationId = 0
    extractingId.value = null
    retryingTaskId.value = null
  }

  function pollTask(taskId: number, requestedCourseId: number, generation = pollGeneration) {
    if (!isCurrentGeneration(generation, requestedCourseId)) return
    if (timers.has(taskId) || pollControllers.has(taskId)) return
    const timer = window.setTimeout(async () => {
      timers.delete(taskId)
      if (!isCurrentGeneration(generation, requestedCourseId) || pollControllers.has(taskId)) return
      const controller = new AbortController()
      pollControllers.set(taskId, controller)
      let shouldContinue = true
      try {
        const task = await extractionApi.task(taskId, { signal: controller.signal })
        if (!isCurrentGeneration(generation, requestedCourseId) || controller.signal.aborted) return
        tasks.value = tasks.value.map((item) => (item.id === task.id ? task : item))
        if (task.status === 'completed' || task.status === 'failed') {
          shouldContinue = false
          if (task.status === 'completed') void router.push(`/courses/${requestedCourseId}/review/${task.id}`)
        }
      } catch (err) {
        shouldContinue = false
        if (isCurrentGeneration(generation, requestedCourseId) && !controller.signal.aborted) operationError.value = errorText(err)
      } finally {
        if (pollControllers.get(taskId) === controller) pollControllers.delete(taskId)
        if (componentMounted && shouldContinue && isCurrentGeneration(generation, requestedCourseId) && !controller.signal.aborted) {
          pollTask(taskId, requestedCourseId, generation)
        }
      }
    }, uiConfig.extractionPollMs)
    timers.set(taskId, timer)
  }

  function goToCourses() {
    void router.push('/courses')
  }

  watch(() => route.params.courseId, load)
  onMounted(() => {
    componentMounted = true
    void load()
  })
  onUnmounted(() => {
    componentMounted = false
    clearPollers()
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
    uploading,
    openingResourceId,
    extractingId,
    retryingTaskId,
    loadError,
    operationError,
    uploadError,
    selectedFile,
    resourceSummary,
    taskSummary,
    resourcePage,
    resourceTotal,
    resourcePageCount,
    resourceLoading,
    resourcePageError,
    taskPage,
    taskTotal,
    taskPageCount,
    taskLoading,
    taskPageError,
    load,
    upload,
    openResource,
    extract,
    retry,
    retryResourcePage,
    retryTaskPage,
    changeResourcePage,
    changeTaskPage,
    goToCourses,
  }
}
