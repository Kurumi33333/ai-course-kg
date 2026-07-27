import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { courseApi, resourceApi, reviewApi } from '../api'
import { errorText } from '../api/client'
import { uiConfig } from '../design/tokens'
import {
  candidateEvidence,
  candidateName,
  candidateType,
  confidencePercent,
  isCandidateNode,
  reviewStatuses,
  type ReviewCandidate,
  type ReviewKind,
  type ReviewStatus,
} from '../domain/reviewModel'
import type {
  CandidateNode,
  CandidateRelation,
  Course,
  Resource,
} from '../types'
import { useCandidateReviewEditor } from './useCandidateReviewEditor'

export function useReviewQueue() {
  const route = useRoute()
  const courseId = Number(route.params.courseId)
  const taskId = Number(route.params.taskId)
  const pageSize = uiConfig.reviewPageSize

  const course = ref<Course | null>(null)
  const resources = ref<Resource[]>([])
  const nodes = ref<CandidateNode[]>([])
  const relations = ref<CandidateRelation[]>([])
  const counts = ref<Record<ReviewStatus, number>>({ pending: 0, accepted: 0, rejected: 0 })
  const status = ref<ReviewStatus>('pending')
  const kind = ref<ReviewKind>('nodes')
  const page = ref(1)
  const total = ref(0)
  const loading = ref(true)
  const busy = ref<number | null>(null)
  const bulkLoading = ref(false)
  const bulkConfirmOpen = ref(false)
  const error = ref('')

  const rows = computed<ReviewCandidate[]>(() => (
    kind.value === 'nodes' ? nodes.value : relations.value
  ))
  const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
  const resourceMap = computed(() => new Map(
    resources.value.map((resource) => [resource.id, resource.original_filename]),
  ))
  const kindLabel = computed(() => kind.value === 'nodes' ? '知识点候选' : '关系候选')
  const reviewTotal = computed(() => (
    reviewStatuses.reduce((sum, item) => sum + counts.value[item.value], 0)
  ))
  const reviewedCount = computed(() => counts.value.accepted + counts.value.rejected)
  const reviewProgress = computed(() => (
    reviewTotal.value ? Math.round((reviewedCount.value / reviewTotal.value) * 100) : 0
  ))

  async function refreshCounts() {
    const result = await Promise.all(reviewStatuses.map(async (item) => {
      const data = kind.value === 'nodes'
        ? await reviewApi.nodes(taskId, { status: item.value, pageSize: 1 })
        : await reviewApi.relations(taskId, { status: item.value, pageSize: 1 })
      return [item.value, data.total] as const
    }))
    counts.value = Object.fromEntries(result) as Record<ReviewStatus, number>
  }

  async function load() {
    loading.value = true
    error.value = ''
    try {
      const data = kind.value === 'nodes'
        ? await reviewApi.nodes(taskId, { status: status.value, page: page.value, pageSize })
        : await reviewApi.relations(taskId, { status: status.value, page: page.value, pageSize })

      if (kind.value === 'nodes') nodes.value = data.items as CandidateNode[]
      else relations.value = data.items as CandidateRelation[]

      total.value = data.total
      await refreshCounts()
    } catch (caught) {
      error.value = errorText(caught)
    } finally {
      loading.value = false
    }
  }

  async function loadContext() {
    try {
      [course.value, resources.value] = await Promise.all([
        courseApi.detail(courseId),
        resourceApi.list(courseId).then((data) => data.items),
      ])
    } catch (caught) {
      error.value = errorText(caught)
    }
  }

  async function decide(accepted: boolean, candidate: ReviewCandidate) {
    if (status.value !== 'pending') return

    busy.value = candidate.id
    error.value = ''
    try {
      if (isCandidateNode(candidate)) {
        await reviewApi[accepted ? 'acceptNode' : 'rejectNode'](candidate.id)
      } else {
        await reviewApi[accepted ? 'acceptRelation' : 'rejectRelation'](candidate.id)
      }
      await load()
    } catch (caught) {
      error.value = errorText(caught)
    } finally {
      busy.value = null
    }
  }

  const editor = useCandidateReviewEditor({ busy, error, reload: load })

  async function bulkAccept() {
    bulkLoading.value = true
    error.value = ''
    try {
      await reviewApi.bulkAccept(taskId, uiConfig.bulkAcceptMinConfidence)
      bulkConfirmOpen.value = false
      await load()
    } catch (caught) {
      error.value = errorText(caught)
    } finally {
      bulkLoading.value = false
    }
  }

  function selectKind(nextKind: ReviewKind) {
    if (kind.value !== nextKind) kind.value = nextKind
  }

  function selectStatus(nextStatus: ReviewStatus) {
    if (status.value !== nextStatus) status.value = nextStatus
  }

  function setPage(nextPage: number) {
    page.value = Math.min(pageCount.value, Math.max(1, nextPage))
  }

  watch([status, kind], () => {
    editor.closeDetail()
    if (page.value !== 1) page.value = 1
    else void load()
  })
  watch(page, () => void load())
  onMounted(() => Promise.all([loadContext(), load()]))

  return {
    bulkConfirmOpen,
    bulkLoading,
    bulkAccept,
    busy,
    candidateEvidence,
    candidateName,
    candidateType,
    closeDetail: editor.closeDetail,
    confidencePercent,
    counts,
    course,
    courseId,
    decide,
    detailOpen: editor.detailOpen,
    editingNode: editor.editingNode,
    editingRelation: editor.editingRelation,
    error,
    kind,
    kindLabel,
    loading,
    nodeEdit: editor.nodeEdit,
    openDetail: editor.openDetail,
    page,
    pageCount,
    relationEdit: editor.relationEdit,
    resourceMap,
    resources,
    reviewedCount,
    reviewProgress,
    reviewTotal,
    rows,
    saveNode: editor.saveNode,
    saveRelation: editor.saveRelation,
    selectKind,
    selectStatus,
    setPage,
    status,
    taskId,
    total,
  }
}
