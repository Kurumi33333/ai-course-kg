import { apiRequest, requestConfig, type PageRequestOptions, type RequestOptions } from './request'
import { mapApiPage } from './adapters'

export const graphApi = {
  graph: (courseId: number, options: RequestOptions = {}) => apiRequest({
    path: '/api/courses/{course_id}/graph',
    method: 'get',
    pathParams: { course_id: courseId },
    signal: options.signal,
  }).then((r) => r.data),
  node: async (nodeId: number, options: RequestOptions = {}) => {
    const response = await apiRequest({
      path: '/api/nodes/{node_id}',
      method: 'get',
      pathParams: { node_id: nodeId },
      signal: options.signal,
    })
    return response.data
  },
  path: (nodeId: number, options: RequestOptions = {}) => apiRequest({
    path: '/api/nodes/{node_id}/learning-path',
    method: 'get',
    pathParams: { node_id: nodeId },
    signal: options.signal,
  }).then((r) => r.data),
  nodes: async (courseId: number, options: PageRequestOptions = {}) => {
    const response = await apiRequest({
      path: '/api/courses/{course_id}/nodes',
      method: 'get',
      pathParams: { course_id: courseId },
      ...requestConfig(options),
    })
    return mapApiPage(response.data)
  },
  search: (courseId: number, keyword: string, options: RequestOptions = {}) => apiRequest({
    path: '/api/courses/{course_id}/search',
    method: 'get',
    pathParams: { course_id: courseId },
    params: { keyword },
    signal: options.signal,
  }).then((r) => r.data),
}
