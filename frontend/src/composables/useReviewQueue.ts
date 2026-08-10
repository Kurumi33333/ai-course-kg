import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { courseApi, extractionApi, resourceApi, reviewApi } from '../api'
import { errorText } from '../api/client'
import { uiConfig } from '../design/tokens'
import {
  candidateEvidence,
  candidateName,
  candidateType,
  confidencePercent,
  candidateValidationMessage,
  canReviewCandidate,
  isCandidateNode,
  reviewStatuses,
  type ReviewCandidate,
  type ReviewKind,
  type ReviewStatus,
} from '../domain/reviewModel'
import type {
  BulkAcceptResponse,
  CandidateNode,
  CandidateRelation,
  Course,
  Resource,
} from '../types'
import { useCandidateReviewEditor } from './useCandidateReviewEditor'

export function useReviewQueue() {
  const route = useRoute()
  const router = useRouter()
  const courseId = Number(route.params.courseId)
  const taskId = ref<number | null>(Number(route.params.taskId) > 0 ? Number(route.params.taskId) : null)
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
  const bulkResult = ref<BulkAcceptResponse | null>(null)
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
  let loadVersion = 0
  let activeController: AbortController | null = null

  type QueueSnapshot = { taskId: number; kind: ReviewKind; status: ReviewStatus; page: number }

  function matchesSnapshot(version: number, snapshot: QueueSnapshot) {
    return version === loadVersion
      && snapshot.taskId === taskId.value
      && snapshot.kind === kind.value
      && snapshot.status === status.value
      && snapshot.page === page.value
  }

  async function refreshCounts(snapshot: QueueSnapshot, version: number, signal: AbortSignal) {
    const result = await Promise.all(reviewStatuses.map(async (item) => {
      const data = snapshot.kind === 'nodes'
        ? await reviewApi.nodes(snapshot.taskId, { status: item.value, pageSize: 1, signal })
        : await reviewApi.relations(snapshot.taskId, { status: item.value, pageSize: 1, signal })
      return [item.value, data.total] as const
    }))
    if (!matchesSnapshot(version, snapshot)) return
    counts.value = Object.fromEntries(result) as Record<ReviewStatus, number>
  }

  async function load() {
    if (!taskId.value) {
      loading.value = false
      return
    }
    const version = ++loadVersion
    activeController?.abort()
    const controller = new AbortController()
    activeController = controller
    const snapshot: QueueSnapshot = { taskId: taskId.value, kind: kind.value, status: status.value, page: page.value }
    loading.value = true
    error.value = ''
    try {
      const data = snapshot.kind === 'nodes'
        ? await reviewApi.nodes(snapshot.taskId, { status: snapshot.status, page: snapshot.page, pageSize, signal: controller.signal })
        : await reviewApi.relations(snapshot.taskId, { status: snapshot.status, page: snapshot.page, pageSize, signal: controller.signal })

      if (!matchesSnapshot(version, snapshot)) return

      if (snapshot.kind === 'nodes') nodes.value = data.items as CandidateNode[]
      else relations.value = data.items as CandidateRelation[]

      total.value = data.total
      await refreshCounts(snapshot, version, controller.signal)
    } catch (caught) {
      if (matchesSnapshot(version, snapshot) && !controller.signal.aborted) error.value = errorText(caught)
    } finally {
      if (matchesSnapshot(version, snapshot)) loading.value = false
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
    if (accepted && !canReviewCandidate(candidate)) {
      error.value = candidateValidationMessage(candidate)
      return
    }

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
    if (!taskId.value) return
    bulkLoading.value = true
    error.value = ''
    try {
      bulkResult.value = await reviewApi.bulkAccept(taskId.value, uiConfig.bulkAcceptMinConfidence)
      bulkConfirmOpen.value = false
      await load()
    } catch (caught) {
      bulkResult.value = null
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

  async function resolveTask() {
    if (taskId.value) return true
    try {
      const response = await extractionApi.list(courseId, { page: 1, pageSize: 1 })
      const latestTask = response.items[0]
      if (!latestTask) {
        error.value = '当前课程暂无可审核任务，请先在资源与抽取中发起抽取。'
        loading.value = false
        return false
      }
      taskId.value = latestTask.id
      await router.replace(`/courses/${courseId}/review/${latestTask.id}`)
      return true
    } catch (caught) {
      error.value = errorText(caught)
      loading.value = false
      return false
    }
  }

  watch([status, kind], () => {
    editor.closeDetail()
    if (page.value !== 1) page.value = 1
    else void load()
  })
  watch(page, () => void load())
  onMounted(async () => {
    if (await resolveTask()) await Promise.all([loadContext(), load()])
  })

  return {
    bulkConfirmOpen,
    bulkResult,
    bulkLoading,
    bulkAccept,
    busy,
    candidateEvidence,
    candidateName,
    candidateType,
    candidateValidationMessage,
    canReviewCandidate,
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
    nodeEditError: editor.nodeEditError,
    nodeFieldErrors: editor.nodeFieldErrors,
    openDetail: editor.openDetail,
    page,
    pageCount,
    relationEdit: editor.relationEdit,
    relationEditError: editor.relationEditError,
    relationFieldErrors: editor.relationFieldErrors,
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
