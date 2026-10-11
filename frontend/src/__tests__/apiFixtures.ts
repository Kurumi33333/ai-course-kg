import type {
  CandidateNode,
  Course,
  ExtractionTask,
  GraphNodeDetail,
  KnowledgeNode,
  Resource,
} from '../types'

const fixtureTimestamp = '2026-01-01T00:00:00Z'

export function courseFixture(overrides: Partial<Course> = {}): Course {
  return {
    id: 1,
    name: '示例课程',
    code: null,
    description: null,
    cover_url: null,
    created_by: null,
    created_at: fixtureTimestamp,
    updated_at: fixtureTimestamp,
    resource_count: 0,
    node_count: 0,
    relation_count: 0,
    ...overrides,
  }
}

export function extractionTaskFixture(overrides: Partial<ExtractionTask> = {}): ExtractionTask {
  return {
    id: 1,
    course_id: 1,
    resource_id: 1,
    mode: 'hybrid',
    status: 'pending',
    prompt_version: null,
    model_name: null,
    error_message: null,
    candidate_node_count: 0,
    candidate_relation_count: 0,
    pending_candidate_node_count: 0,
    pending_candidate_relation_count: 0,
    created_at: fixtureTimestamp,
    updated_at: fixtureTimestamp,
    ...overrides,
  }
}

export function resourceFixture(overrides: Partial<Resource> = {}): Resource {
  return {
    id: 1,
    course_id: 1,
    filename: 'source.pdf',
    original_filename: 'source.pdf',
    file_type: 'pdf',
    file_size: 0,
    parse_status: 'parsed',
    uploaded_by: null,
    created_at: fixtureTimestamp,
    updated_at: fixtureTimestamp,
    ...overrides,
  }
}

export function knowledgeNodeFixture(overrides: Partial<KnowledgeNode> = {}): KnowledgeNode {
  return {
    id: 1,
    course_id: 1,
    name: '示例知识点',
    type: '概念',
    keywords_text: null,
    source_resource_id: null,
    source_candidate_id: null,
    created_by_ai: false,
    created_by: null,
    updated_by: null,
    created_at: fixtureTimestamp,
    updated_at: fixtureTimestamp,
    ...overrides,
  }
}

export function graphNodeDetailFixture(
  overrides: Partial<GraphNodeDetail> = {},
): GraphNodeDetail {
  return {
    ...knowledgeNodeFixture(overrides),
    ...overrides,
    prerequisites: overrides.prerequisites ?? [],
    successors: overrides.successors ?? [],
    related: overrides.related ?? [],
    applications: overrides.applications ?? [],
    contains: overrides.contains ?? [],
    contained_by: overrides.contained_by ?? [],
  }
}

export function candidateNodeFixture(overrides: Partial<CandidateNode> = {}): CandidateNode {
  return {
    id: 1,
    task_id: 1,
    course_id: 1,
    resource_id: 1,
    source_segment_id: null,
    name: '示例知识点',
    type: '概念',
    chapter: null,
    description: null,
    keywords: null,
    keywords_text: null,
    confidence: 0.9,
    evidence_text: null,
    status: 'pending',
    final_node_id: null,
    reviewed_by: null,
    reviewed_at: null,
    edited_payload: null,
    review_note: null,
    created_at: fixtureTimestamp,
    ...overrides,
  }
}
