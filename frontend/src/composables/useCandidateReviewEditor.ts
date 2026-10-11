import { computed, ref, type Ref } from 'vue'
import { reviewApi } from '../api'
import { errorText } from '../lib/apiError'
import {
  type CandidateNodeEditDraft,
  isCandidateNode,
  type ReviewCandidate,
  validateNodeEditFields,
  validateRelationEditFields,
} from '../domain/reviewModel'
import type {
  CandidateNode,
  CandidateNodeEdit,
  CandidateRelation,
  CandidateRelationEdit,
} from '../types'

type CandidateReviewEditorOptions = {
  busy: Ref<number | null>
  error: Ref<string>
  reload: () => Promise<void>
  isActive: () => boolean
  getContextKey: () => string
}

export function useCandidateReviewEditor(options: CandidateReviewEditorOptions) {
  const editingNode = ref<CandidateNode | null>(null)
  const editingRelation = ref<CandidateRelation | null>(null)
  const nodeEdit = ref<CandidateNodeEditDraft>({ name: '', type: '概念', keywordsText: '' })
  const relationEdit = ref<CandidateRelationEdit>({
    source_name: '',
    target_name: '',
    relation_type: '相关关系',
  })
  const nodeEditError = ref('')
  const relationEditError = ref('')
  const nodeFieldErrors = ref<Record<string, string>>({})
  const relationFieldErrors = ref<Record<string, string>>({})
  const detailOpen = computed(() => Boolean(editingNode.value || editingRelation.value))

  function isContextActive(contextKey: string) {
    return options.isActive() && options.getContextKey() === contextKey
  }

  function openDetail(candidate: ReviewCandidate) {
    nodeEditError.value = ''
    relationEditError.value = ''
    nodeFieldErrors.value = {}
    relationFieldErrors.value = {}
    if (isCandidateNode(candidate)) {
      editingNode.value = candidate
      editingRelation.value = null
      nodeEdit.value = {
        name: candidate.name,
        type: candidate.type,
        chapter: candidate.chapter,
        description: candidate.description,
        keywords: candidate.keywords,
        keywordsText: (candidate.keywords || []).join('，'),
        evidence_text: candidate.evidence_text,
        review_note: '',
      }
      return
    }

    editingRelation.value = candidate
    editingNode.value = null
    relationEdit.value = {
      source_name: candidate.source_name,
      target_name: candidate.target_name,
      relation_type: candidate.relation_type,
      confidence: Number(candidate.confidence),
      evidence_text: candidate.evidence_text,
      review_note: '',
    }
  }

  function closeDetail() {
    editingNode.value = null
    editingRelation.value = null
    nodeEditError.value = ''
    relationEditError.value = ''
    nodeFieldErrors.value = {}
    relationFieldErrors.value = {}
  }

  async function saveNode() {
    if (!editingNode.value) return
    const contextKey = options.getContextKey()

    const { keywordsText, ...payload } = nodeEdit.value
    const nodePayload: CandidateNodeEdit = {
      ...payload,
      keywords: keywordsText
        .split(/[，,]/)
        .map((keyword) => keyword.trim())
        .filter(Boolean),
    }
    nodeFieldErrors.value = validateNodeEditFields(nodePayload)
    nodeEditError.value = Object.values(nodeFieldErrors.value)[0] || ''
    if (nodeEditError.value) return

    options.busy.value = editingNode.value.id
    options.error.value = ''
    try {
      await reviewApi.acceptNodeEdit(editingNode.value.id, nodePayload)
      if (!isContextActive(contextKey)) return
      closeDetail()
      await options.reload()
    } catch (caught) {
      if (isContextActive(contextKey)) options.error.value = errorText(caught)
    } finally {
      if (isContextActive(contextKey)) options.busy.value = null
    }
  }

  async function saveRelation() {
    if (!editingRelation.value) return
    const contextKey = options.getContextKey()

    relationFieldErrors.value = validateRelationEditFields(relationEdit.value)
    relationEditError.value = Object.values(relationFieldErrors.value)[0] || ''
    if (relationEditError.value) return

    options.busy.value = editingRelation.value.id
    options.error.value = ''
    try {
      await reviewApi.acceptRelationEdit(editingRelation.value.id, relationEdit.value)
      if (!isContextActive(contextKey)) return
      closeDetail()
      await options.reload()
    } catch (caught) {
      if (isContextActive(contextKey)) options.error.value = errorText(caught)
    } finally {
      if (isContextActive(contextKey)) options.busy.value = null
    }
  }

  return {
    closeDetail,
    detailOpen,
    editingNode,
    editingRelation,
    nodeEdit,
    nodeEditError,
    nodeFieldErrors,
    openDetail,
    relationEdit,
    relationEditError,
    relationFieldErrors,
    saveNode,
    saveRelation,
  }
}
