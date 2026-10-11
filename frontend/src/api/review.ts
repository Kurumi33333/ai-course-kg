import { apiRequest, requestConfig, type ApiQueryParameters, type RequestOptions } from './request'
import type { CandidateNodeEdit, CandidateRelationEdit } from '../types'
import {
  mapApiPage,
  toCandidateNode,
  toCandidateRelation,
  toReviewSummary,
} from './adapters'

type CourseCandidateQuery = ApiQueryParameters<
  '/api/courses/{course_id}/review-candidates/nodes',
  'get'
>

type CandidateListRequestOptions = RequestOptions & {
  status: NonNullable<CourseCandidateQuery['status']>
  page: number
  pageSize: number
}

type CourseCandidateListRequestOptions = CandidateListRequestOptions & {
  taskId?: number | null
}

function candidateListRequestConfig(options: CourseCandidateListRequestOptions) {
  const request = requestConfig(options)
  return {
    ...request,
    params: {
      ...request.params,
      status: options.status,
      ...(options.taskId === undefined ? {} : { task_id: options.taskId ?? undefined }),
    },
  }
}

export const reviewApi = {
  summary: async (courseId: number, options: RequestOptions = {}) => {
    const response = await apiRequest({
      path: '/api/courses/{course_id}/review-summary',
      method: 'get',
      pathParams: { course_id: courseId },
      signal: options.signal,
    })
    return toReviewSummary(response.data)
  },
  courseNodes: async (courseId: number, options: CourseCandidateListRequestOptions) => {
    const response = await apiRequest({
      path: '/api/courses/{course_id}/review-candidates/nodes',
      method: 'get',
      pathParams: { course_id: courseId },
      ...candidateListRequestConfig(options),
    })
    return mapApiPage(response.data, toCandidateNode)
  },
  courseRelations: async (courseId: number, options: CourseCandidateListRequestOptions) => {
    const response = await apiRequest({
      path: '/api/courses/{course_id}/review-candidates/relations',
      method: 'get',
      pathParams: { course_id: courseId },
      ...candidateListRequestConfig(options),
    })
    return mapApiPage(response.data, toCandidateRelation)
  },
  acceptNode: async (id: number) => {
    const response = await apiRequest({
      path: '/api/candidate-nodes/{candidate_id}/accept',
      method: 'post',
      pathParams: { candidate_id: id },
    })
    return toCandidateNode(response.data)
  },
  acceptNodeEdit: async (id: number, payload: CandidateNodeEdit) => {
    const response = await apiRequest({
      path: '/api/candidate-nodes/{candidate_id}/accept-with-edit',
      method: 'post',
      pathParams: { candidate_id: id },
      data: payload,
    })
    return toCandidateNode(response.data)
  },
  rejectNode: async (id: number) => {
    const response = await apiRequest({
      path: '/api/candidate-nodes/{candidate_id}/reject',
      method: 'post',
      pathParams: { candidate_id: id },
      data: {},
    })
    return toCandidateNode(response.data)
  },
  acceptRelation: async (id: number) => {
    const response = await apiRequest({
      path: '/api/candidate-relations/{candidate_id}/accept',
      method: 'post',
      pathParams: { candidate_id: id },
    })
    return toCandidateRelation(response.data)
  },
  acceptRelationEdit: async (id: number, payload: CandidateRelationEdit) => {
    const response = await apiRequest({
      path: '/api/candidate-relations/{candidate_id}/accept-with-edit',
      method: 'post',
      pathParams: { candidate_id: id },
      data: payload,
    })
    return toCandidateRelation(response.data)
  },
  rejectRelation: async (id: number) => {
    const response = await apiRequest({
      path: '/api/candidate-relations/{candidate_id}/reject',
      method: 'post',
      pathParams: { candidate_id: id },
      data: {},
    })
    return toCandidateRelation(response.data)
  },
  bulkAccept: (taskId: number, minConfidence: number) => apiRequest({
    path: '/api/extraction-tasks/{task_id}/bulk-accept',
    method: 'post',
    pathParams: { task_id: taskId },
    data: { min_confidence: minConfidence, include_nodes: true, include_relations: true },
  }).then((r) => r.data),
}
