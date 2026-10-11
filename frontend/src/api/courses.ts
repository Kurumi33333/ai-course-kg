import { apiRequest, requestConfig, type PageRequestOptions, type RequestOptions } from './request'
import type { CourseCreatePayload } from '../types'
import { mapApiPage } from './adapters'

export const courseApi = {
  list: async (options: PageRequestOptions = {}) => {
    const response = await apiRequest({ path: '/api/courses', method: 'get', ...requestConfig(options) })
    return mapApiPage(response.data)
  },
  create: async (payload: CourseCreatePayload) => {
    const response = await apiRequest({ path: '/api/courses', method: 'post', data: payload })
    return response.data
  },
  detail: async (id: number, options: RequestOptions = {}) => {
    const response = await apiRequest({
      path: '/api/courses/{course_id}',
      method: 'get',
      pathParams: { course_id: id },
      signal: options.signal,
    })
    return response.data
  },
}
