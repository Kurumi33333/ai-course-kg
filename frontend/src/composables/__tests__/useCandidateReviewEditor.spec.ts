import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { reviewApi } from '../../api'
import { deferred } from '../../test/deferred'
import type { CandidateNode, CandidateRelation } from '../../types'
import { useCandidateReviewEditor } from '../useCandidateReviewEditor'

vi.mock('../../api', () => ({
  reviewApi: { acceptNodeEdit: vi.fn(), acceptRelationEdit: vi.fn() },
}))

function node(): CandidateNode {
  return {
    id: 9, task_id: 2, course_id: 1, resource_id: 3,
    name: '梯度下降', type: '算法', description: '原始描述',
    keywords: ['优化'], evidence_text: '梯度下降是一种优化算法。', confidence: 0.9, status: 'pending',
  }
}

function relation(): CandidateRelation {
  return {
    id: 10, task_id: 2, course_id: 1, resource_id: 3,
    source_name: '梯度下降', target_name: '神经网络', relation_type: '前置关系',
    evidence_text: '理解神经网络之前需要掌握梯度下降。', confidence: 0.9, status: 'pending',
  }
}

function editor() {
  const busy = ref<number | null>(null)
  const error = ref('')
  const reload = vi.fn<() => Promise<void>>().mockResolvedValue(undefined)
  return { ...useCandidateReviewEditor({ busy, error, reload }), busy, error, reload }
}

describe('candidate review editor', () => {
  beforeEach(() => vi.resetAllMocks())

  it.each([
    { name: ' ', type: '算法', field: 'name' },
    { name: '梯度下降', type: '未知类型', field: 'type' },
  ])('blocks invalid node edits: $field', async ({ name, type, field }) => {
    const state = editor()
    state.openDetail(node())
    Object.assign(state.nodeEdit.value, { name, type })
    await state.saveNode()

    expect(state.nodeFieldErrors.value[field]).toBeTruthy()
    expect(reviewApi.acceptNodeEdit).not.toHaveBeenCalled()
    expect(state.reload).not.toHaveBeenCalled()
    expect(state.detailOpen.value).toBe(true)
    expect(state.busy.value).toBeNull()
  })

  it('submits edited evidence and split keywords without mutating the candidate', async () => {
    const original = node()
    const state = editor()
    const response = deferred<CandidateNode>()
    vi.mocked(reviewApi.acceptNodeEdit).mockReturnValue(response.promise)
    state.openDetail(original)
    state.nodeEdit.value.description = '人工核对后的描述'
    state.nodeEdit.value.evidence_text = '人工核对的原文证据'
    state.nodeEdit.value.keywordsText = ' 优化，迭代, , 梯度 '
    const saving = state.saveNode()

    expect(state.busy.value).toBe(original.id)
    expect(state.detailOpen.value).toBe(true)
    expect(state.reload).not.toHaveBeenCalled()
    expect(reviewApi.acceptNodeEdit).toHaveBeenCalledWith(original.id, expect.objectContaining({
      description: '人工核对后的描述', evidence_text: '人工核对的原文证据', keywords: ['优化', '迭代', '梯度'],
    }))
    expect(reviewApi.acceptNodeEdit).not.toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ keywordsText: expect.anything() }))
    expect(original.description).toBe('原始描述')
    expect(original.keywords).toEqual(['优化'])

    response.resolve({ ...original, status: 'edited' })
    await saving
    expect(state.detailOpen.value).toBe(false)
    expect(state.reload).toHaveBeenCalledTimes(1)
    expect(state.busy.value).toBeNull()
  })

  it('retains the node draft after a failed save and allows retry', async () => {
    const state = editor()
    state.openDetail(node())
    state.nodeEdit.value.description = '不要丢失的审核内容'
    vi.mocked(reviewApi.acceptNodeEdit)
      .mockRejectedValueOnce(new Error('保存失败'))
      .mockResolvedValueOnce({ ...node(), status: 'edited' })
    await state.saveNode()

    expect(state.error.value).toBe('保存失败')
    expect(state.detailOpen.value).toBe(true)
    expect(state.nodeEdit.value.description).toBe('不要丢失的审核内容')
    expect(state.reload).not.toHaveBeenCalled()
    expect(state.busy.value).toBeNull()

    await state.saveNode()
    expect(reviewApi.acceptNodeEdit).toHaveBeenCalledTimes(2)
    expect(state.error.value).toBe('')
    expect(state.detailOpen.value).toBe(false)
    expect(state.reload).toHaveBeenCalledTimes(1)
  })

  it.each([
    { edit: { target_name: '梯度下降' }, field: 'target_name' },
    { edit: { confidence: 1.1 }, field: 'confidence' },
    { edit: { relation_type: '未知关系' }, field: 'relation_type' },
  ])('blocks invalid relation edits: $field', async ({ edit, field }) => {
    const state = editor()
    state.openDetail(relation())
    Object.assign(state.relationEdit.value, edit)
    await state.saveRelation()

    expect(state.relationFieldErrors.value[field]).toBeTruthy()
    expect(reviewApi.acceptRelationEdit).not.toHaveBeenCalled()
    expect(state.reload).not.toHaveBeenCalled()
    expect(state.detailOpen.value).toBe(true)
  })

  it('preserves a failed relation edit and sends the correct endpoints on retry', async () => {
    const state = editor()
    state.openDetail(relation())
    state.relationEdit.value.confidence = 0.85
    vi.mocked(reviewApi.acceptRelationEdit)
      .mockRejectedValueOnce(new Error('关系保存失败'))
      .mockResolvedValueOnce({ ...relation(), status: 'edited' })
    await state.saveRelation()
    expect(state.error.value).toBe('关系保存失败')
    expect(state.detailOpen.value).toBe(true)
    expect(state.relationEdit.value.confidence).toBe(0.85)
    expect(state.busy.value).toBeNull()
    expect(state.reload).not.toHaveBeenCalled()

    await state.saveRelation()
    expect(reviewApi.acceptRelationEdit).toHaveBeenLastCalledWith(10, expect.objectContaining({
      source_name: '梯度下降', target_name: '神经网络', relation_type: '前置关系', confidence: 0.85,
    }))
    expect(reviewApi.acceptNodeEdit).not.toHaveBeenCalled()
    expect(state.detailOpen.value).toBe(false)
    expect(state.reload).toHaveBeenCalledTimes(1)
  })

  it('clears previous validation errors and drafts when opening another candidate kind', async () => {
    const state = editor()
    state.openDetail(node())
    state.nodeEdit.value.name = ''
    await state.saveNode()
    expect(state.nodeEditError.value).toBeTruthy()

    state.openDetail(relation())
    expect(state.editingNode.value).toBeNull()
    expect(state.editingRelation.value?.id).toBe(10)
    expect(state.nodeEditError.value).toBe('')
    expect(state.nodeFieldErrors.value).toEqual({})
    state.closeDetail()
    expect(state.detailOpen.value).toBe(false)
  })
})
