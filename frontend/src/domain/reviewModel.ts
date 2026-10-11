import type { CandidateNode, CandidateNodeEdit, CandidateRelation, CandidateRelationEdit, ReviewQueueStatus } from '../types'
import { candidateStatusValues } from '../types/review'
import { knowledgeNodeTypes, knowledgeRelationTypes } from './graphModel'

export type ReviewStatus = ReviewQueueStatus
export type ReviewKind = 'all' | 'nodes' | 'relations'
export type ReviewDecisionStatus = typeof candidateStatusValues.accepted | typeof candidateStatusValues.rejected
export type ReviewCandidate = CandidateNode | CandidateRelation
export type CandidateNodeEditDraft = CandidateNodeEdit & { keywordsText: string }

export const reviewStatuses: Array<{
  value: ReviewStatus
  label: string
  tone: 'warning' | 'success' | 'danger'
}> = [
  { value: candidateStatusValues.pending, label: '待审核', tone: 'warning' },
  { value: candidateStatusValues.accepted, label: '已通过', tone: 'success' },
  { value: candidateStatusValues.rejected, label: '已拒绝', tone: 'danger' },
]

export const defaultReviewStatus = candidateStatusValues.pending

export function createEmptyReviewCounts(): Record<ReviewStatus, number> {
  return Object.fromEntries(reviewStatuses.map(({ value }) => [value, 0])) as Record<ReviewStatus, number>
}

export function applyReviewDecisionToCounts(
  counts: Record<ReviewStatus, number>,
  status: ReviewDecisionStatus,
): Record<ReviewStatus, number> {
  const nextCounts = { ...counts }
  nextCounts[candidateStatusValues.pending] = Math.max(
    0,
    nextCounts[candidateStatusValues.pending] - 1,
  )
  nextCounts[status] += 1
  return nextCounts
}

export type ReviewFieldErrors = Record<string, string>

export function validateNodeEditFields(edit: CandidateNodeEdit): ReviewFieldErrors {
  const errors: ReviewFieldErrors = {}
  if (!edit.name.trim()) errors.name = '知识点名称不能为空。'
  if (!knowledgeNodeTypes.some((type) => type === edit.type)) errors.type = '知识点类型不受支持。'
  return errors
}

export function validateRelationEditFields(edit: CandidateRelationEdit): ReviewFieldErrors {
  const errors: ReviewFieldErrors = {}
  const source = edit.source_name.trim()
  const target = edit.target_name.trim()
  if (!source) errors.source_name = '源节点不能为空。'
  if (!target) errors.target_name = '目标节点不能为空。'
  if (source && target && source === target) {
    errors.source_name = '源节点和目标节点不能相同。'
    errors.target_name = '源节点和目标节点不能相同。'
  }
  if (!knowledgeRelationTypes.some((type) => type === edit.relation_type)) errors.relation_type = '关系类型不受支持。'
  if (edit.confidence !== null && edit.confidence !== undefined && (edit.confidence < 0 || edit.confidence > 1)) {
    errors.confidence = '置信度必须在 0 到 1 之间。'
  }
  return errors
}

export function validateNodeEdit(edit: CandidateNodeEdit) {
  return Object.values(validateNodeEditFields(edit))[0] || ''
}

export function validateRelationEdit(edit: CandidateRelationEdit) {
  return Object.values(validateRelationEditFields(edit))[0] || ''
}

export function candidateValidationMessage(candidate: ReviewCandidate) {
  if (isCandidateNode(candidate)) {
    return validateNodeEdit({
      name: candidate.name,
      type: candidate.type,
      chapter: candidate.chapter,
      description: candidate.description,
      keywords: candidate.keywords,
      evidence_text: candidate.evidence_text,
    })
  }
  return validateRelationEdit({
    source_name: candidate.source_name,
    target_name: candidate.target_name,
    relation_type: candidate.relation_type,
    confidence: Number(candidate.confidence),
    evidence_text: candidate.evidence_text,
  })
}

export function canReviewCandidate(candidate: ReviewCandidate) {
  return !candidateValidationMessage(candidate)
}

export function isCandidateNode(candidate: ReviewCandidate): candidate is CandidateNode {
  return 'name' in candidate
}

export function candidateName(candidate: ReviewCandidate) {
  return isCandidateNode(candidate)
    ? candidate.name
    : `${candidate.source_name} → ${candidate.target_name}`
}

export function candidateType(candidate: ReviewCandidate) {
  return isCandidateNode(candidate) ? candidate.type : candidate.relation_type
}

export function candidateEvidence(candidate: ReviewCandidate) {
  return candidate.evidence_text || '打开详情核对抽取证据与原文。'
}

export function confidencePercent(confidence: number | string | null | undefined) {
  return Math.round(Number(confidence) * 100)
}
