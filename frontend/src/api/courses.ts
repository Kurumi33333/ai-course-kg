import { apiRequest, requestConfig, type PageRequestOptions, type RequestOptions } from './request'
import type { CourseCreatePayload, CourseUpdatePayload } from '../types'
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
  update: async (id: number, payload: CourseUpdatePayload) => {
    const response = await apiRequest({
      path: '/api/courses/{course_id}',
      method: 'patch',
      pathParams: { course_id: id },
      data: payload,
    })
    return response.data
  },
  remove: async (id: number) => {
    await apiRequest({
      path: '/api/courses/{course_id}',
      method: 'delete',
      pathParams: { course_id: id },
    })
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
