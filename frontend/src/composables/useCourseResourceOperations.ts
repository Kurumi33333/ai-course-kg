import { ref, type Ref } from 'vue'
import { extractionApi, resourceApi } from '../api'
import { errorText } from '../lib/apiError'
import type { ExtractionTask, Page, Resource } from '../types'

type CourseResourceOperationsOptions = {
  getCourseId: () => number
  getGeneration: () => number
  isCurrentGeneration: (generation: number, courseId: number) => boolean
  hasActiveTask: (
    resourceId: number,
    courseId: number,
    generation: number,
    signal: AbortSignal,
  ) => Promise<boolean>
  operationError: Ref<string>
  loadTaskPage: (page: number, courseId: number, generation: number) => Promise<Page<ExtractionTask> | null>
  reloadWorkspace: () => Promise<void>
}

export function useCourseResourceOperations(options: CourseResourceOperationsOptions) {
  const uploading = ref(false)
  const extractingId = ref<number | null>(null)
  const retryingTaskId = ref<number | null>(null)
  const uploadError = ref('')
  const selectedFile = ref<File | null>(null)
  let operationSequence = 0
  let activeUploadOperationId = 0
  let activeExtractOperationId = 0
  let activeRetryOperationId = 0
  const activeStartOperationByResource = new Map<string, number>()
  const activePreflightControllers = new Map<number, AbortController>()

  function isCurrentUploadOperation(courseId: number, generation: number, operationId: number) {
    return activeUploadOperationId === operationId
      && options.isCurrentGeneration(generation, courseId)
  }

  async function upload(file: File) {
    const courseId = options.getCourseId()
    const generation = options.getGeneration()
    const operationId = ++operationSequence
    activeUploadOperationId = operationId
    selectedFile.value = file
    uploading.value = true
    uploadError.value = ''
    try {
      await resourceApi.upload(courseId, file)
    } catch (cause) {
      if (isCurrentUploadOperation(courseId, generation, operationId)) {
        uploadError.value = errorText(cause)
        uploading.value = false
        activeUploadOperationId = 0
      }
      return
    }

    if (!isCurrentUploadOperation(courseId, generation, operationId)) return
    selectedFile.value = null
    uploading.value = false
    uploadError.value = ''
    activeUploadOperationId = 0
    await options.reloadWorkspace()
  }

  async function startExtraction(action: {
    resourceId: number
    kind: 'extract'
  } | {
    resourceId: number
    kind: 'retry'
    taskId: number
  }) {
    const courseId = options.getCourseId()
    const resourceKey = `${courseId}:${action.resourceId}`
    const sameKindBusy = action.kind === 'extract'
      ? extractingId.value !== null
      : retryingTaskId.value !== null

    if (sameKindBusy || activeStartOperationByResource.has(resourceKey)) {
      options.operationError.value = action.kind === 'extract'
        ? '该资源已有抽取任务正在处理，请等待当前任务完成。'
        : '该资源已有抽取任务正在处理，请勿重复发起。'
      return
    }

    const generation = options.getGeneration()
    const operationId = ++operationSequence
    activeStartOperationByResource.set(resourceKey, operationId)
    if (action.kind === 'extract') {
      activeExtractOperationId = operationId
      extractingId.value = action.resourceId
    } else {
      activeRetryOperationId = operationId
      retryingTaskId.value = action.taskId
    }
    options.operationError.value = ''
    const preflightController = new AbortController()
    activePreflightControllers.set(operationId, preflightController)

    try {
      const hasActiveTask = await options.hasActiveTask(
        action.resourceId,
        courseId,
        generation,
        preflightController.signal,
      )
      if (activePreflightControllers.get(operationId) === preflightController) {
        activePreflightControllers.delete(operationId)
      }
      if (preflightController.signal.aborted || !isCurrentOperation(courseId, generation, operationId, action.kind)) return
      if (hasActiveTask) {
        options.operationError.value = action.kind === 'extract'
          ? '该资源已有抽取任务正在处理，请等待当前任务完成。'
          : '该资源已有抽取任务正在处理，请勿重复发起。'
        return
      }

      await extractionApi.start(action.resourceId)
      if (!isCurrentOperation(courseId, generation, operationId, action.kind)) return
      await options.loadTaskPage(1, courseId, generation)
    } catch (cause) {
      if (isCurrentOperation(courseId, generation, operationId, action.kind)) {
        options.operationError.value = errorText(cause)
      }
    } finally {
      if (activePreflightControllers.get(operationId) === preflightController) {
        activePreflightControllers.delete(operationId)
      }
      if (activeStartOperationByResource.get(resourceKey) === operationId) {
        activeStartOperationByResource.delete(resourceKey)
      }
      if (options.isCurrentGeneration(generation, courseId)) {
        if (action.kind === 'extract' && activeExtractOperationId === operationId) {
          activeExtractOperationId = 0
          extractingId.value = null
        }
        if (action.kind === 'retry' && activeRetryOperationId === operationId) {
          activeRetryOperationId = 0
          retryingTaskId.value = null
        }
      }
    }
  }

  function isCurrentOperation(
    courseId: number,
    generation: number,
    operationId: number,
    kind: 'extract' | 'retry',
  ) {
    return options.isCurrentGeneration(generation, courseId)
      && (kind === 'extract' ? activeExtractOperationId : activeRetryOperationId) === operationId
  }

  function extract(resource: Resource) {
    return startExtraction({ resourceId: resource.id, kind: 'extract' })
  }

  function retry(task: ExtractionTask) {
    return startExtraction({ resourceId: task.resource_id, kind: 'retry', taskId: task.id })
  }

  function cancelExtractionOperations() {
    activePreflightControllers.forEach((controller) => controller.abort())
    activePreflightControllers.clear()
    activeStartOperationByResource.clear()
    activeExtractOperationId = 0
    activeRetryOperationId = 0
    extractingId.value = null
    retryingTaskId.value = null
  }

  function resetUpload() {
    activeUploadOperationId = 0
    uploading.value = false
    uploadError.value = ''
    selectedFile.value = null
  }

  return {
    cancelExtractionOperations,
    extract,
    extractingId,
    retry,
    retryingTaskId,
    resetUpload,
    selectedFile,
    upload,
    uploadError,
    uploading,
  }
}
