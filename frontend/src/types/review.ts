import type { components } from './api.generated'
import { candidateStatusValues } from './backendVocabulary.generated'
export { candidateStatusValues }

export type ReviewCounts = components['schemas']['ReviewCounts']

type ApiCandidateNode = components['schemas']['CandidateNodeRead']
type ApiCandidateRelation = components['schemas']['CandidateRelationRead']

export type CandidateStatus = ApiCandidateNode['status']
export type ReviewQueueStatus = components['schemas']['ReviewCandidateFilterStatus']

export const candidateStatuses = Object.values(candidateStatusValues) satisfies CandidateStatus[]

export type ReviewSummary = components['schemas']['ReviewSummary']

export type BulkAcceptResponse = components['schemas']['BulkAcceptResponse']

export type CandidateNode = ApiCandidateNode

export type CandidateRelation = ApiCandidateRelation

export type CandidateNodeEdit = components['schemas']['CandidateNodeEdit']

export type CandidateRelationEdit = components['schemas']['CandidateRelationEdit']
