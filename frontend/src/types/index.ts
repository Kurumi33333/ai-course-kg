export type Role = 'user' | 'admin'
export type Page<T> = { items: T[]; total: number; page: number; page_size: number }

export type User = { id: number; username: string; email: string; role: Role; is_active: boolean; created_at: string }
export type AuthResponse = { access_token: string; token_type: string; user: User }
export type Course = { id: number; name: string; code?: string | null; description?: string | null; cover_url?: string | null; created_at?: string; updated_at?: string; resource_count: number; node_count: number; relation_count: number }
export type Resource = { id: number; course_id: number; filename?: string; original_filename: string; file_type: string; file_size: number; parse_status: string; uploaded_by?: number | null; created_at: string; updated_at?: string; preview_text?: string | null }
export type ResourceSegment = { id: number; course_id: number; resource_id: number; segment_index: number; title?: string | null; content: string; position_label?: string | null; char_count: number }
export type ExtractionTask = { id: number; course_id: number; resource_id: number; mode: string; status: string; error_message?: string | null; candidate_node_count: number; candidate_relation_count: number; pending_candidate_node_count?: number; pending_candidate_relation_count?: number; created_at?: string; updated_at?: string }
export type ReviewCounts = { pending: number; accepted: number; rejected: number }
export type ReviewSummary = {
  course_id: number
  counts: ReviewCounts
  node_counts: ReviewCounts
  relation_counts: ReviewCounts
  tasks: ExtractionTask[]
}
export type BulkAcceptResponse = { accepted_nodes: number; accepted_relations: number; failed_nodes: Array<{ candidate_id: number; reason: string }>; failed_relations: Array<{ candidate_id: number; reason: string }> }
export type CandidateNode = { id: number; task_id: number; course_id: number; resource_id: number; source_segment_id?: number | null; name: string; type: string; chapter?: string | null; description?: string | null; keywords?: string[] | null; confidence: number; evidence_text?: string | null; status: string }
export type CandidateRelation = { id: number; task_id: number; course_id: number; resource_id: number; source_segment_id?: number | null; source_name: string; target_name: string; relation_type: string; confidence: number; evidence_text?: string | null; status: string; auto_created_nodes?: Array<{ id: number; name: string; type: string }> | null }
export type CandidateNodeEdit = { name: string; type: string; chapter?: string | null; description?: string | null; keywords?: string[] | null; evidence_text?: string | null; review_note?: string | null }
export type CandidateRelationEdit = { source_name: string; target_name: string; relation_type: string; confidence?: number | null; evidence_text?: string | null; review_note?: string | null }
export type NodePayload = { name: string; type: string; chapter?: string | null; description?: string | null; keywords?: string[] | null; evidence_text?: string | null }
export type KnowledgeNode = NodePayload & { id: number; course_id: number; keywords_text?: string | null; source_resource_id?: number | null; source_candidate_id?: number | null; created_by_ai: boolean; created_by?: number | null; updated_by?: number | null; created_at?: string; updated_at?: string }
export type NodeUpdate = Partial<NodePayload>
export type RelationPayload = { source_node_id: number; target_node_id: number; relation_type: string; confidence?: number | null; evidence_text?: string | null }
export type KnowledgeRelation = RelationPayload & { id: number; course_id: number }
export type RelationUpdate = Partial<RelationPayload>
export type GraphNode = { id: string; node_id: number; label: string; type: string; chapter?: string | null; description?: string | null }
export type GraphEdge = { id: string; relation_id: number; source: string; target: string; label: string; relation_type: string }
export type GraphResponse = { nodes: GraphNode[]; edges: GraphEdge[] }
export type LearningPathResponse = { target_node_id: number; path: GraphNode[] }
export type SearchResult = { node_id: number; name: string; type: string; chapter?: string | null; relation_type?: string | null }

export type DashboardMetricItem = {
  icon: string
  label: string
  value: number | string
  note?: string
  tone?: 'primary' | 'success' | 'warning' | 'info'
}

export type DashboardNextAction = {
  kind: 'link' | 'task'
  label: string
  description: string
  href?: string
  tone: 'primary' | 'success' | 'warning' | 'info'
}

export type DashboardReportSnapshot = {
  course: Course
  totals: {
    nodes: number
    relations: number
    resources: number
  }
  nodes: GraphNode[]
  tasks: ExtractionTask[]
}
