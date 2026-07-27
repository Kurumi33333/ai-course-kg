import { computed, ref, type Ref } from 'vue'
import { reviewApi } from '../api'
import { errorText } from '../api/client'
import { isCandidateNode, type ReviewCandidate } from '../domain/reviewModel'
import type {
  CandidateNode,
  CandidateNodeEdit,
  CandidateRelation,
  CandidateRelationEdit,
} from '../types'

type NodeEditDraft = CandidateNodeEdit & { keywordsText: string }

type CandidateReviewEditorOptions = {
  busy: Ref<number | null>
  error: Ref<string>
  reload: () => Promise<void>
}

export function useCandidateReviewEditor(options: CandidateReviewEditorOptions) {
  const editingNode = ref<CandidateNode | null>(null)
  const editingRelation = ref<CandidateRelation | null>(null)
  const nodeEdit = ref<NodeEditDraft>({ name: '', type: '概念', keywordsText: '' })
  const relationEdit = ref<CandidateRelationEdit>({
    source_name: '',
    target_name: '',
    relation_type: '相关关系',
  })
  const detailOpen = computed(() => Boolean(editingNode.value || editingRelation.value))

  function openDetail(candidate: ReviewCandidate) {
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
  }

  async function saveNode() {
    if (!editingNode.value) return

    options.busy.value = editingNode.value.id
    options.error.value = ''
    try {
      const { keywordsText, ...payload } = nodeEdit.value
      await reviewApi.acceptNodeEdit(editingNode.value.id, {
        ...payload,
        keywords: keywordsText
          .split(/[，,]/)
          .map((keyword) => keyword.trim())
          .filter(Boolean),
      })
      closeDetail()
      await options.reload()
    } catch (caught) {
      options.error.value = errorText(caught)
    } finally {
      options.busy.value = null
    }
  }

  async function saveRelation() {
    if (!editingRelation.value) return

    options.busy.value = editingRelation.value.id
    options.error.value = ''
    try {
      await reviewApi.acceptRelationEdit(editingRelation.value.id, relationEdit.value)
      closeDetail()
      await options.reload()
    } catch (caught) {
      options.error.value = errorText(caught)
    } finally {
      options.busy.value = null
    }
  }

  return {
    closeDetail,
    detailOpen,
    editingNode,
    editingRelation,
    nodeEdit,
    openDetail,
    relationEdit,
    saveNode,
    saveRelation,
  }
}
