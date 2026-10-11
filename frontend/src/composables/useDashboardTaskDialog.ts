import { computed, onBeforeUnmount, ref, toValue, type MaybeRefOrGetter } from 'vue'
import { extractionApi, resourceApi } from '../api'
import { errorText } from '../lib/apiError'
import { appConfig } from '../config'
import { createLatestRequestScope } from '../lib/async'
import { isExtractableResource } from '../domain/resourceModel'
import { isExtractionTaskInProgress } from '../domain/extractionTaskModel'
import type { ExtractionTask, Resource } from '../types'

export function useDashboardTaskDialog(courseId: MaybeRefOrGetter<number>) {
  const resources = ref<Resource[]>([])
  const tasks = ref<ExtractionTask[]>([])
  const selectedResourceId = ref('')
  const loading = ref(false)
  const submitting = ref(false)
  const error = ref('')
  const submitError = ref('')
  const requestScope = createLatestRequestScope()

  const activeResourceIds = computed(() => new Set(
    tasks.value
      .filter((task) => isExtractionTaskInProgress(task.status))
      .map((task) => task.resource_id),
  ))
  const availableResources = computed(() => (
    resources.value
      .filter(isExtractableResource)
      .filter((resource) => !activeResourceIds.value.has(resource.id))
  ))

  async function loadResources() {
    const request = requestScope.begin()
    if (!request) return
    const requestedCourseId = toValue(courseId)
    loading.value = true
    error.value = ''
    submitError.value = ''
    selectedResourceId.value = ''
    try {
      const [resourcePage, taskPage] = await Promise.all([
        resourceApi.list(requestedCourseId, { pageSize: appConfig.dashboardResourcePageSize, signal: request.signal }),
        extractionApi.list(requestedCourseId, { pageSize: appConfig.dashboardExtractionPageSize, signal: request.signal }),
      ])
      if (!request.isCurrent() || requestedCourseId !== toValue(courseId)) return
      resources.value = resourcePage.items
      tasks.value = taskPage.items
    } catch (caught) {
      if (request.isCurrent() && requestedCourseId === toValue(courseId)) error.value = errorText(caught)
    } finally {
      if (request.isCurrent()) loading.value = false
      request.release()
    }
  }

  async function startTask(): Promise<ExtractionTask | null> {
    submitError.value = ''
    const resourceId = Number(selectedResourceId.value)
    if (!resourceId) {
      submitError.value = '请选择一份可用于识别的课程资料。'
      return null
    }

    submitting.value = true
    try {
      return await extractionApi.start(resourceId)
    } catch (caught) {
      submitError.value = errorText(caught)
      return null
    } finally {
      submitting.value = false
    }
  }

  onBeforeUnmount(requestScope.dispose)

  return {
    resources,
    selectedResourceId,
    loading,
    submitting,
    error,
    submitError,
    availableResources,
    loadResources,
    startTask,
  }
}
