import { api } from './client'
import type { CandidateNode, CandidateNodeEdit, CandidateRelation, CandidateRelationEdit, Course, ExtractionTask, GraphResponse, KnowledgeNode, KnowledgeRelation, LearningPathResponse, NodePayload, NodeUpdate, Page, RelationPayload, RelationUpdate, Resource, SearchResult, User } from '../types'

export const courseApi = {
  list: () => api.get<Page<Course>>('/courses').then((r) => r.data),
  create: (payload: Partial<Course>) => api.post<Course>('/courses', payload).then((r) => r.data),
  detail: (id: number) => api.get<Course>(`/courses/${id}`).then((r) => r.data),
}

export const resourceApi = {
  list: (courseId: number) => api.get<Page<Resource>>(`/courses/${courseId}/resources`).then((r) => r.data),
  upload: (courseId: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post<Resource>(`/courses/${courseId}/resources`, form).then((r) => r.data)
  },
}

export const extractionApi = {
  start: (resourceId: number, mode = 'hybrid') => api.post<ExtractionTask>(`/resources/${resourceId}/extract`, { mode }).then((r) => r.data),
  task: (taskId: number) => api.get<ExtractionTask>(`/extraction-tasks/${taskId}`).then((r) => r.data),
  list: (courseId: number) => api.get<Page<ExtractionTask>>(`/courses/${courseId}/extraction-tasks`).then((r) => r.data),
}

export const reviewApi = {
  nodes: (taskId: number, options: { status?: string; page?: number; pageSize?: number } = {}) => api.get<Page<CandidateNode>>(`/extraction-tasks/${taskId}/candidate-nodes`, { params: { status: options.status ?? 'pending', page: options.page ?? 1, page_size: options.pageSize ?? 50 } }).then((r) => r.data),
  relations: (taskId: number, options: { status?: string; page?: number; pageSize?: number } = {}) => api.get<Page<CandidateRelation>>(`/extraction-tasks/${taskId}/candidate-relations`, { params: { status: options.status ?? 'pending', page: options.page ?? 1, page_size: options.pageSize ?? 50 } }).then((r) => r.data),
  acceptNode: (id: number) => api.post<CandidateNode>(`/candidate-nodes/${id}/accept`).then((r) => r.data),
  acceptNodeEdit: (id: number, payload: CandidateNodeEdit) => api.post<CandidateNode>(`/candidate-nodes/${id}/accept-with-edit`, payload).then((r) => r.data),
  rejectNode: (id: number) => api.post<CandidateNode>(`/candidate-nodes/${id}/reject`, {}).then((r) => r.data),
  acceptRelation: (id: number) => api.post<CandidateRelation>(`/candidate-relations/${id}/accept`).then((r) => r.data),
  acceptRelationEdit: (id: number, payload: CandidateRelationEdit) => api.post<CandidateRelation>(`/candidate-relations/${id}/accept-with-edit`, payload).then((r) => r.data),
  rejectRelation: (id: number) => api.post<CandidateRelation>(`/candidate-relations/${id}/reject`, {}).then((r) => r.data),
  bulkAccept: (taskId: number, min_confidence = 0.85) => api.post(`/extraction-tasks/${taskId}/bulk-accept`, { min_confidence, include_nodes: true, include_relations: true }).then((r) => r.data),
}

export const graphApi = {
  graph: (courseId: number) => api.get<GraphResponse>(`/courses/${courseId}/graph`).then((r) => r.data),
  node: (nodeId: number) => api.get<KnowledgeNode & Record<string, KnowledgeNode[]>>(`/nodes/${nodeId}`).then((r) => r.data),
  path: (nodeId: number) => api.get<LearningPathResponse>(`/nodes/${nodeId}/learning-path`).then((r) => r.data),
  nodes: (courseId: number, pageSize: number) => api.get<Page<KnowledgeNode>>(`/courses/${courseId}/nodes`, { params: { page_size: pageSize } }).then((r) => r.data),
  relations: (courseId: number, pageSize: number) => api.get<Page<KnowledgeRelation>>(`/courses/${courseId}/relations`, { params: { page_size: pageSize } }).then((r) => r.data),
  createNode: (courseId: number, payload: NodePayload) => api.post<KnowledgeNode>(`/courses/${courseId}/nodes`, payload).then((r) => r.data),
  updateNode: (nodeId: number, payload: NodeUpdate) => api.patch<KnowledgeNode>(`/nodes/${nodeId}`, payload).then((r) => r.data),
  deleteNode: (nodeId: number) => api.delete<{ ok: boolean }>(`/nodes/${nodeId}`).then((r) => r.data),
  createRelation: (courseId: number, payload: RelationPayload) => api.post<KnowledgeRelation>(`/courses/${courseId}/relations`, payload).then((r) => r.data),
  updateRelation: (relationId: number, payload: RelationUpdate) => api.patch<KnowledgeRelation>(`/relations/${relationId}`, payload).then((r) => r.data),
  deleteRelation: (relationId: number) => api.delete<{ ok: boolean }>(`/relations/${relationId}`).then((r) => r.data),
  search: (courseId: number, keyword: string) => api.get<SearchResult[]>(`/courses/${courseId}/search`, { params: { keyword } }).then((r) => r.data),
  intent: (courseId: number, query: string) => api.post<{ intent: string; keyword: string; results: SearchResult[] }>(`/courses/${courseId}/search/intent`, { query }).then((r) => r.data),
}

export const userApi = {
  list: (page = 1, pageSize = 20) => api.get<Page<User>>('/users', { params: { page, page_size: pageSize } }).then((r) => r.data),
  role: (id: number, role: string) => api.patch<User>(`/users/${id}/role`, { role }).then((r) => r.data),
}
