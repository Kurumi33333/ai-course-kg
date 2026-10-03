import { api } from './client'
import axios from 'axios'
import type { BulkAcceptResponse, CandidateNode, CandidateNodeEdit, CandidateRelation, CandidateRelationEdit, Course, ExtractionTask, GraphResponse, KnowledgeNode, KnowledgeRelation, LearningPathResponse, NodePayload, NodeUpdate, Page, RelationPayload, RelationUpdate, Resource, ResourceSegment, ReviewSummary, SearchResult, User } from '../types'

export type PageRequestOptions = {
  page?: number
  pageSize?: number
  signal?: AbortSignal
}

export type ResourceOpenResult =
  | { kind: 'external'; url: string }
  | { kind: 'file'; blob: Blob }

async function throwResourceOpenError(error: unknown): Promise<never> {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    const payload = await error.response.data.text().then((value) => {
      try {
        return JSON.parse(value) as { detail?: string | { detail?: string } }
      } catch {
        return undefined
      }
    })
    const detail = payload?.detail
    const message = typeof detail === 'string' ? detail : detail?.detail
    if (message === 'Resource file is unavailable') throw new Error('该资源文件当前不可用，请重新上传后再试。')
    if (message === 'Resource link is invalid') throw new Error('该网页链接无效，请检查资源地址。')
    if (message) throw new Error(message)
  }
  throw error
}

function requestConfig(options: PageRequestOptions = {}) {
  const params = {
    ...(options.page === undefined ? {} : { page: options.page }),
    ...(options.pageSize === undefined ? {} : { page_size: options.pageSize }),
  }
  return {
    ...(Object.keys(params).length ? { params } : {}),
    ...(options.signal ? { signal: options.signal } : {}),
  }
}

export const courseApi = {
  list: (options: PageRequestOptions = {}) => api.get<Page<Course>>('/courses', requestConfig(options)).then((r) => r.data),
  create: (payload: Partial<Course>) => api.post<Course>('/courses', payload).then((r) => r.data),
  detail: (id: number, options: PageRequestOptions = {}) => api.get<Course>(`/courses/${id}`, requestConfig(options)).then((r) => r.data),
}

export const resourceApi = {
  list: (courseId: number, options: PageRequestOptions = {}) => api.get<Page<Resource>>(`/courses/${courseId}/resources`, requestConfig(options)).then((r) => r.data),
  segments: (resourceId: number) => api.get<ResourceSegment[]>(`/resources/${resourceId}/segments`).then((r) => r.data),
  upload: (courseId: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post<Resource>(`/courses/${courseId}/resources`, form).then((r) => r.data)
  },
  open: async (resource: Resource): Promise<ResourceOpenResult> => {
    if (resource.file_type === 'link') {
      const response = await api.get<{ kind: 'external'; url: string }>(`/resources/${resource.id}/open`)
      return response.data
    }
    try {
      const response = await api.get<Blob>(`/resources/${resource.id}/open`, { responseType: 'blob' })
      return { kind: 'file', blob: response.data }
    } catch (error) {
      return throwResourceOpenError(error)
    }
  },
}

export const extractionApi = {
  start: (resourceId: number, mode = 'hybrid') => api.post<ExtractionTask>(`/resources/${resourceId}/extract`, { mode }).then((r) => r.data),
  task: (taskId: number, options: { signal?: AbortSignal } = {}) => api.get<ExtractionTask>(`/extraction-tasks/${taskId}`, { signal: options.signal }).then((r) => r.data),
  list: (courseId: number, options: PageRequestOptions = {}) => api.get<Page<ExtractionTask>>(`/courses/${courseId}/extraction-tasks`, requestConfig(options)).then((r) => r.data),
}

export const reviewApi = {
  summary: (courseId: number, options: { signal?: AbortSignal } = {}) => api.get<ReviewSummary>(`/courses/${courseId}/review-summary`, { signal: options.signal }).then((r) => r.data),
  courseNodes: (courseId: number, options: { taskId?: number | null; status?: string; page?: number; pageSize?: number; signal?: AbortSignal } = {}) => api.get<Page<CandidateNode>>(`/courses/${courseId}/review-candidates/nodes`, { params: { status: options.status ?? 'pending', task_id: options.taskId ?? undefined, page: options.page ?? 1, page_size: options.pageSize ?? 50 }, signal: options.signal }).then((r) => r.data),
  courseRelations: (courseId: number, options: { taskId?: number | null; status?: string; page?: number; pageSize?: number; signal?: AbortSignal } = {}) => api.get<Page<CandidateRelation>>(`/courses/${courseId}/review-candidates/relations`, { params: { status: options.status ?? 'pending', task_id: options.taskId ?? undefined, page: options.page ?? 1, page_size: options.pageSize ?? 50 }, signal: options.signal }).then((r) => r.data),
  nodes: (taskId: number, options: { status?: string; page?: number; pageSize?: number; signal?: AbortSignal } = {}) => api.get<Page<CandidateNode>>(`/extraction-tasks/${taskId}/candidate-nodes`, { params: { status: options.status ?? 'pending', page: options.page ?? 1, page_size: options.pageSize ?? 50 }, signal: options.signal }).then((r) => r.data),
  relations: (taskId: number, options: { status?: string; page?: number; pageSize?: number; signal?: AbortSignal } = {}) => api.get<Page<CandidateRelation>>(`/extraction-tasks/${taskId}/candidate-relations`, { params: { status: options.status ?? 'pending', page: options.page ?? 1, page_size: options.pageSize ?? 50 }, signal: options.signal }).then((r) => r.data),
  acceptNode: (id: number) => api.post<CandidateNode>(`/candidate-nodes/${id}/accept`).then((r) => r.data),
  acceptNodeEdit: (id: number, payload: CandidateNodeEdit) => api.post<CandidateNode>(`/candidate-nodes/${id}/accept-with-edit`, payload).then((r) => r.data),
  rejectNode: (id: number) => api.post<CandidateNode>(`/candidate-nodes/${id}/reject`, {}).then((r) => r.data),
  acceptRelation: (id: number) => api.post<CandidateRelation>(`/candidate-relations/${id}/accept`).then((r) => r.data),
  acceptRelationEdit: (id: number, payload: CandidateRelationEdit) => api.post<CandidateRelation>(`/candidate-relations/${id}/accept-with-edit`, payload).then((r) => r.data),
  rejectRelation: (id: number) => api.post<CandidateRelation>(`/candidate-relations/${id}/reject`, {}).then((r) => r.data),
  bulkAccept: (taskId: number, min_confidence = 0.85) => api.post<BulkAcceptResponse>(`/extraction-tasks/${taskId}/bulk-accept`, { min_confidence, include_nodes: true, include_relations: true }).then((r) => r.data),
}

export const graphApi = {
  graph: (courseId: number, options: PageRequestOptions = {}) => api.get<GraphResponse>(`/courses/${courseId}/graph`, requestConfig(options)).then((r) => r.data),
  node: (nodeId: number, options: PageRequestOptions = {}) => api.get<KnowledgeNode & { prerequisites?: KnowledgeNode[]; successors?: KnowledgeNode[] }>(`/nodes/${nodeId}`, requestConfig(options)).then((r) => r.data),
  path: (nodeId: number, options: PageRequestOptions = {}) => api.get<LearningPathResponse>(`/nodes/${nodeId}/learning-path`, requestConfig(options)).then((r) => r.data),
  nodes: (courseId: number, options: PageRequestOptions | number = {}) => {
    const normalizedOptions = typeof options === 'number' ? { pageSize: options } : options
    return api.get<Page<KnowledgeNode>>(`/courses/${courseId}/nodes`, requestConfig(normalizedOptions)).then((r) => r.data)
  },
  relations: (courseId: number, options: PageRequestOptions | number = {}) => {
    const normalizedOptions = typeof options === 'number' ? { pageSize: options } : options
    return api.get<Page<KnowledgeRelation>>(`/courses/${courseId}/relations`, requestConfig(normalizedOptions)).then((r) => r.data)
  },
  createNode: (courseId: number, payload: NodePayload) => api.post<KnowledgeNode>(`/courses/${courseId}/nodes`, payload).then((r) => r.data),
  updateNode: (nodeId: number, payload: NodeUpdate) => api.patch<KnowledgeNode>(`/nodes/${nodeId}`, payload).then((r) => r.data),
  deleteNode: (nodeId: number) => api.delete<{ ok: boolean }>(`/nodes/${nodeId}`).then((r) => r.data),
  createRelation: (courseId: number, payload: RelationPayload) => api.post<KnowledgeRelation>(`/courses/${courseId}/relations`, payload).then((r) => r.data),
  updateRelation: (relationId: number, payload: RelationUpdate) => api.patch<KnowledgeRelation>(`/relations/${relationId}`, payload).then((r) => r.data),
  deleteRelation: (relationId: number) => api.delete<{ ok: boolean }>(`/relations/${relationId}`).then((r) => r.data),
  search: (courseId: number, keyword: string, options: { signal?: AbortSignal } = {}) => api.get<SearchResult[]>(`/courses/${courseId}/search`, { params: { keyword }, signal: options.signal }).then((r) => r.data),
  intent: (courseId: number, query: string) => api.post<{ intent: string; keyword: string; results: SearchResult[] }>(`/courses/${courseId}/search/intent`, { query }).then((r) => r.data),
}

export const userApi = {
  list: (page = 1, pageSize = 20) => api.get<Page<User>>('/users', { params: { page, page_size: pageSize } }).then((r) => r.data),
  role: (id: number, role: string) => api.patch<User>(`/users/${id}/role`, { role }).then((r) => r.data),
  status: (id: number, isActive: boolean) => api.patch<User>(`/users/${id}/status`, { is_active: isActive }).then((r) => r.data),
}
