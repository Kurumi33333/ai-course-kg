import type { CandidateNode, CandidateRelation } from '../types'

export type ReviewStatus = 'pending' | 'accepted' | 'rejected'
export type ReviewKind = 'nodes' | 'relations'
export type ReviewCandidate = CandidateNode | CandidateRelation

export const reviewStatuses: Array<{
  value: ReviewStatus
  label: string
  tone: 'warning' | 'success' | 'danger'
}> = [
  { value: 'pending', label: '待审核', tone: 'warning' },
  { value: 'accepted', label: '已通过', tone: 'success' },
  { value: 'rejected', label: '已拒绝', tone: 'danger' },
]

export const candidateNodeTypes = ['概念', '算法', '模型', '应用', '章节']
export const candidateRelationTypes = ['包含关系', '前置关系', '相关关系', '应用关系']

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

export function confidencePercent(candidate: ReviewCandidate) {
  return Math.round(Number(candidate.confidence) * 100)
}
