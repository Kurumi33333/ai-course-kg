import { apiRequest, requestConfig, type PageRequestOptions, type RequestOptions } from './request'
import { mapApiPage, toExtractionTask } from './adapters'
import { defaultExtractionMode, type ExtractionMode } from '../types/extraction'

export const extractionApi = {
  start: async (resourceId: number, mode: ExtractionMode = defaultExtractionMode) => {
    const response = await apiRequest({
      path: '/api/resources/{resource_id}/extract',
      method: 'post',
      pathParams: { resource_id: resourceId },
      data: { mode },
    })
    return toExtractionTask(response.data)
  },
  task: async (taskId: number, options: RequestOptions = {}) => {
    const response = await apiRequest({
      path: '/api/extraction-tasks/{task_id}',
      method: 'get',
      pathParams: { task_id: taskId },
      signal: options.signal,
    })
    return toExtractionTask(response.data)
  },
  list: async (courseId: number, options: PageRequestOptions = {}) => {
    const response = await apiRequest({
      path: '/api/courses/{course_id}/extraction-tasks',
      method: 'get',
      pathParams: { course_id: courseId },
      ...requestConfig(options),
    })
    return mapApiPage(response.data, toExtractionTask)
  },
  llmStatus: async (options: RequestOptions = {}) => {
    const response = await apiRequest({ path: '/api/extraction/llm', method: 'get', signal: options.signal })
    return response.data
  },
  testLlm: async () => {
    const response = await apiRequest({ path: '/api/extraction/llm/test', method: 'post' })
    return response.data
  },
}
