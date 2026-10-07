import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { courseApi, resourceApi, reviewApi } from '../api'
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
  ExtractionTask,
  Resource,
} from '../types'
import { useCandidateReviewEditor } from './useCandidateReviewEditor'

function routeTaskId(value: unknown) {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

export function useReviewQueue() {
  const route = useRoute()
  const router = useRouter()
  const courseId = Number(route.params.courseId)
  const taskId = ref<number | null>(routeTaskId(route.params.taskId))
  const pageSize = uiConfig.reviewPageSize

  const course = ref<Course | null>(null)
  const resources = ref<Resource[]>([])
  const tasks = ref<ExtractionTask[]>([])
  const nodes = ref<CandidateNode[]>([])
  const relations = ref<CandidateRelation[]>([])
  const counts = ref<Record<ReviewStatus, number>>({ pending: 0, accepted: 0, rejected: 0 })
  const overallCounts = ref<Record<ReviewStatus, number>>({ pending: 0, accepted: 0, rejected: 0 })
  const status = ref<ReviewStatus>('pending')
  const kind = ref<ReviewKind>('all')
  const page = ref(1)
  const total = ref(0)
  const nodeTotal = ref(0)
  const relationTotal = ref(0)
  const loading = ref(true)
  const busy = ref<number | null>(null)
  const bulkLoading = ref(false)
  const bulkConfirmOpen = ref(false)
  const bulkResult = ref<BulkAcceptResponse | null>(null)
  const error = ref('')
  const loadError = ref('')
  const contextError = ref('')

  const rows = computed<ReviewCandidate[]>(() => {
    if (kind.value === 'nodes') return nodes.value
    if (kind.value === 'relations') return relations.value
    return [...nodes.value, ...relations.value]
  })
  const pageCount = computed(() => {
    const nodePages = Math.ceil(nodeTotal.value / pageSize)
    const relationPages = Math.ceil(relationTotal.value / pageSize)
    if (kind.value === 'nodes') return Math.max(1, nodePages)
    if (kind.value === 'relations') return Math.max(1, relationPages)
    return Math.max(1, nodePages, relationPages)
  })
  const pageOffset = computed(() => {
    const previousPagesItemCount = (count: number) => Math.min(count, (page.value - 1) * pageSize)
    if (kind.value === 'nodes') return previousPagesItemCount(nodeTotal.value)
    if (kind.value === 'relations') return previousPagesItemCount(relationTotal.value)
    return previousPagesItemCount(nodeTotal.value) + previousPagesItemCount(relationTotal.value)
  })
  const resourceMap = computed(() => new Map(
    resources.value.map((resource) => [resource.id, resource.original_filename]),
  ))
  const kindLabel = computed(() => {
    if (kind.value === 'nodes') return '知识点候选'
    if (kind.value === 'relations') return '关系候选'
    return '候选知识'
  })
  const isAggregate = computed(() => taskId.value === null)
  const reviewTotal = computed(() => (
    reviewStatuses.reduce((sum, item) => sum + overallCounts.value[item.value], 0)
  ))
  const reviewedCount = computed(() => overallCounts.value.accepted + overallCounts.value.rejected)
  const reviewProgress = computed(() => (
    reviewTotal.value ? Math.round((reviewedCount.value / reviewTotal.value) * 100) : 0
  ))
  let loadVersion = 0
  let activeController: AbortController | null = null

  type QueueSnapshot = { taskId: number | null; kind: ReviewKind; status: ReviewStatus; page: number }

  function matchesSnapshot(version: number, snapshot: QueueSnapshot) {
    return version === loadVersion
      && snapshot.taskId === taskId.value
      && snapshot.kind === kind.value
      && snapshot.status === status.value
      && snapshot.page === page.value
  }

  async function refreshCounts(snapshot: QueueSnapshot, version: number, signal: AbortSignal) {
    const result = await Promise.all(reviewStatuses.map(async (item) => {
      const [nodeData, relationData] = await Promise.all([
        reviewApi.courseNodes(courseId, { taskId: snapshot.taskId, status: item.value, pageSize: 1, signal }),
        reviewApi.courseRelations(courseId, { taskId: snapshot.taskId, status: item.value, pageSize: 1, signal }),
      ])
      return [item.value, nodeData.total, relationData.total] as const
    }))
    if (!matchesSnapshot(version, snapshot)) return
    counts.value = Object.fromEntries(result.map(([statusValue, nodeTotal, relationTotal]) => [
      statusValue,
      snapshot.kind === 'nodes' ? nodeTotal : snapshot.kind === 'relations' ? relationTotal : nodeTotal + relationTotal,
    ])) as Record<ReviewStatus, number>
    overallCounts.value = Object.fromEntries(result.map(([statusValue, nodeTotal, relationTotal]) => [
      statusValue,
      nodeTotal + relationTotal,
    ])) as Record<ReviewStatus, number>
  }

  async function load(withCounts = true) {
    const version = ++loadVersion
    activeController?.abort()
    const controller = new AbortController()
    activeController = controller
    const snapshot: QueueSnapshot = { taskId: taskId.value, kind: kind.value, status: status.value, page: page.value }
    loading.value = true
    error.value = ''
    loadError.value = ''
    try {
      if (snapshot.kind === 'all') {
        const [nodeData, relationData] = await Promise.all([
          reviewApi.courseNodes(courseId, { taskId: snapshot.taskId, status: snapshot.status, page: snapshot.page, pageSize, signal: controller.signal }),
          reviewApi.courseRelations(courseId, { taskId: snapshot.taskId, status: snapshot.status, page: snapshot.page, pageSize, signal: controller.signal }),
        ])
        if (!matchesSnapshot(version, snapshot)) return
        nodes.value = nodeData.items as CandidateNode[]
        relations.value = relationData.items as CandidateRelation[]
        nodeTotal.value = nodeData.total
        relationTotal.value = relationData.total
        total.value = nodeData.total + relationData.total
      } else {
        const data = snapshot.kind === 'nodes'
          ? await reviewApi.courseNodes(courseId, { taskId: snapshot.taskId, status: snapshot.status, page: snapshot.page, pageSize, signal: controller.signal })
          : await reviewApi.courseRelations(courseId, { taskId: snapshot.taskId, status: snapshot.status, page: snapshot.page, pageSize, signal: controller.signal })

        if (!matchesSnapshot(version, snapshot)) return
        if (snapshot.kind === 'nodes') {
          nodes.value = data.items as CandidateNode[]
          relations.value = []
          nodeTotal.value = data.total
          relationTotal.value = 0
        } else {
          relations.value = data.items as CandidateRelation[]
          nodes.value = []
          nodeTotal.value = 0
          relationTotal.value = data.total
        }
        total.value = data.total
      }

      if (withCounts) {
        await refreshCounts(snapshot, version, controller.signal)
      }
    } catch (caught) {
      if (matchesSnapshot(version, snapshot) && !controller.signal.aborted) loadError.value = errorText(caught)
    } finally {
      if (matchesSnapshot(version, snapshot)) loading.value = false
    }
  }

  async function loadContext() {
    contextError.value = ''
    try {
      const [courseData, resourceData, summary] = await Promise.all([
        courseApi.detail(courseId),
        resourceApi.list(courseId).then((data) => data.items),
        reviewApi.summary(courseId),
      ])
      course.value = courseData
      resources.value = resourceData
      tasks.value = summary.tasks
      if (taskId.value && !tasks.value.some((task) => task.id === taskId.value)) {
        contextError.value = '该审核任务不属于当前课程。'
      }
    } catch (caught) {
      contextError.value = errorText(caught)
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

      // Optimistically update counts to avoid 6 redundant network round-trips
      if (counts.value.pending > 0) counts.value.pending -= 1
      if (accepted) counts.value.accepted += 1
      else counts.value.rejected += 1

      if (overallCounts.value.pending > 0) overallCounts.value.pending -= 1
      if (accepted) overallCounts.value.accepted += 1
      else overallCounts.value.rejected += 1

      await load(false)
    } catch (caught) {
      error.value = errorText(caught)
    } finally {
      busy.value = null
    }
  }

  const editor = useCandidateReviewEditor({ busy, error, reload: load })

  async function bulkAccept() {
    if (!taskId.value) {
      error.value = '请先选择具体审核任务，再批量通过高置信候选。'
      return
    }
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

  function selectTask(value: unknown) {
    const nextTaskId = value === 'all' ? null : routeTaskId(value)
    if (nextTaskId === taskId.value) return
    void router.push(nextTaskId
      ? `/courses/${courseId}/review/${nextTaskId}`
      : `/courses/${courseId}/review`)
  }

  function setPage(nextPage: number) {
    page.value = Math.min(pageCount.value, Math.max(1, nextPage))
  }

  watch(pageCount, (maxPage) => {
    if (page.value > maxPage) setPage(maxPage)
  })
  watch([status, kind], () => {
    editor.closeDetail()
    if (page.value !== 1) page.value = 1
    else void load()
  })
  watch(page, () => void load())
  watch(() => route.params.taskId, (value) => {
    const nextTaskId = routeTaskId(value)
    if (nextTaskId === taskId.value) return
    taskId.value = nextTaskId
    editor.closeDetail()
    page.value = 1
    void load()
  })
  onMounted(async () => {
    await loadContext()
    await load()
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
    loadError,
    contextError,
    isAggregate,
    kind,
    kindLabel,
    loading,
    reloadQueue: load,
    reloadContext: loadContext,
    nodeEdit: editor.nodeEdit,
    nodeEditError: editor.nodeEditError,
    nodeFieldErrors: editor.nodeFieldErrors,
    openDetail: editor.openDetail,
    overallCounts,
    page,
    pageCount,
    pageOffset,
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
    selectTask,
    setPage,
    status,
    taskId,
    tasks,
    total,
  }
}
