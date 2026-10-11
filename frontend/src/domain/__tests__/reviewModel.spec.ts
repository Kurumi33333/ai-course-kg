import { describe, expect, it } from 'vitest'
import {
  applyReviewDecisionToCounts,
  canReviewCandidate,
  createEmptyReviewCounts,
  validateNodeEdit,
  validateRelationEdit,
} from '../reviewModel'
import { candidateNodeFixture } from '../../__tests__/apiFixtures'

describe('reviewModel', () => {
  it('blocks invalid node candidates before approval', () => {
    expect(validateNodeEdit({ name: ' ', type: '概念' })).not.toBe('')
    expect(validateNodeEdit({ name: '神经网络', type: '未知类型' })).toContain('不受支持')
    expect(canReviewCandidate(candidateNodeFixture({
      id: 1,
      task_id: 1,
      course_id: 1,
      resource_id: 1,
      name: '神经网络',
      type: '未知类型',
      confidence: 0.9,
      status: 'pending',
    }))).toBe(false)
  })

  it('requires distinct nodes and a supported relation type', () => {
    expect(validateRelationEdit({
      source_name: '神经网络',
      target_name: '神经网络',
      relation_type: '前置关系',
      confidence: 0.9,
    })).toContain('不能相同')
    expect(validateRelationEdit({
      source_name: '神经网络',
      target_name: '深度学习',
      relation_type: '未知关系',
      confidence: 1.2,
    })).toContain('不受支持')
  })

  it('updates review totals through one shared decision rule', () => {
    const counts = { ...createEmptyReviewCounts(), pending: 2, accepted: 3, rejected: 1 }

    expect(applyReviewDecisionToCounts(counts, 'accepted')).toEqual({
      pending: 1,
      accepted: 4,
      rejected: 1,
    })
    expect(applyReviewDecisionToCounts({ ...counts, pending: 0 }, 'rejected')).toEqual({
      pending: 0,
      accepted: 3,
      rejected: 2,
    })
    expect(counts).toEqual({ pending: 2, accepted: 3, rejected: 1 })
  })
})
