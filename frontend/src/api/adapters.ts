import type { components } from '@/types/api.generated'
import type {
  AuthResponse,
  CandidateNode,
  CandidateRelation,
  ExtractionTask,
  Page,
  Resource,
  ReviewSummary,
  User,
} from '@/types'
import { roles } from '@/types/common'
import { extractionTaskStatuses } from '@/types/extraction'
import { resourceParseStatuses } from '@/types/resource'
import { candidateStatuses } from '@/types/review'

// API-facing frontend types intentionally reuse the generated OpenAPI contract.
export type ApiSchemas = components['schemas']

function parseApiValue<T extends string>(value: string, allowed: readonly T[], label: string): T {
  const matched = allowed.find((candidate) => candidate === value)
  if (matched) return matched
  throw new Error(`后端返回了未知的${label}：${value}`)
}

export function mapApiPage<TApi>(page: Page<TApi>): Page<TApi>
export function mapApiPage<TApi, TModel>(
  page: Page<TApi>,
  mapItem: (item: TApi) => TModel,
): Page<TModel>
export function mapApiPage<TApi, TModel>(
  page: Page<TApi>,
  mapItem?: (item: TApi) => TModel,
): Page<TApi | TModel> {
  return {
    items: mapItem ? page.items.map(mapItem) : page.items,
    total: page.total,
    page: page.page,
    page_size: page.page_size,
  }
}

export function toExtractionTask(task: ApiSchemas['ExtractionTaskRead']): ExtractionTask {
  return { ...task, status: parseApiValue(task.status, extractionTaskStatuses, '抽取任务状态') }
}

export function toResource(resource: ApiSchemas['ResourceRead']): Resource {
  return {
    ...resource,
    parse_status: parseApiValue(resource.parse_status, resourceParseStatuses, '资料解析状态'),
  }
}

export function toCandidateNode(candidate: ApiSchemas['CandidateNodeRead']): CandidateNode {
  return { ...candidate, status: parseApiValue(candidate.status, candidateStatuses, '审核状态') }
}

export function toCandidateRelation(candidate: ApiSchemas['CandidateRelationRead']): CandidateRelation {
  return { ...candidate, status: parseApiValue(candidate.status, candidateStatuses, '审核状态') }
}

export function toReviewSummary(summary: ApiSchemas['ReviewSummary']): ReviewSummary {
  return { ...summary, tasks: summary.tasks.map(toExtractionTask) }
}

export function toUser(user: ApiSchemas['UserRead']): User {
  return { ...user, role: parseApiValue(user.role, roles, '用户角色') }
}

export function toAuthResponse(response: ApiSchemas['TokenResponse']): AuthResponse {
  return { ...response, user: toUser(response.user) }
}

