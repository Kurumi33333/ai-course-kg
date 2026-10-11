import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { appConfig } from '../config'
import { parsePositiveRouteId } from '../lib/routes'
import {
  applyReviewDecisionToCounts,
  createEmptyReviewCounts,
  defaultReviewStatus,
  reviewStatuses,
  type ReviewCandidate,
  type ReviewStatus,
} from '../domain/reviewModel'
import { createResourceNameIndex } from '../domain/resourceModel'
import { candidateStatusValues } from '../types/review'
import { useCandidateReviewEditor } from './useCandidateReviewEditor'
import { useReviewDecisions } from './useReviewDecisions'
import { useReviewContext } from './useReviewContext'
import { useReviewQueueLoader } from './useReviewQueueLoader'

export function useReviewQueue() {
  const route = useRoute()
  const courseId = computed(() => parsePositiveRouteId(route.params.courseId) ?? 0)
  const routeTaskId = computed(() => parsePositiveRouteId(route.params.taskId))
  const taskId = ref<number | null>(routeTaskId.value)
  const pageSize = appConfig.reviewPageSize

  const {
    contextError,
    contextLoading,
    course,
    load: loadContext,
    resources,
    summaryCounts,
  } = useReviewContext(courseId, taskId)
  const overallCounts = ref<Record<ReviewStatus, number>>(createEmptyReviewCounts())
  const status: ReviewStatus = defaultReviewStatus
  const page = ref(1)
  const error = ref('')
  let disposed = false
  let routeContextRevision = 0
  let skipNextPageLoad = false

  const queue = useReviewQueueLoader({
    courseId,
    taskId,
    page,
    pageSize,
    status,
    contextLoading,
    summaryCounts,
    overallCounts,
    getRouteContext: () => ({
      courseId: courseId.value,
      taskId: routeTaskId.value,
      revision: routeContextRevision,
    }),
  })

  const rows = computed<ReviewCandidate[]>(() => [...queue.nodes.value, ...queue.relations.value])
  const pageCount = computed(() => {
    const nodePages = Math.ceil(queue.nodeTotal.value / pageSize)
    const relationPages = Math.ceil(queue.relationTotal.value / pageSize)
    return Math.max(1, nodePages, relationPages)
  })
  const pageOffset = computed(() => {
    const previousPagesItemCount = (count: number) => Math.min(count, (page.value - 1) * pageSize)
    return previousPagesItemCount(queue.nodeTotal.value) + previousPagesItemCount(queue.relationTotal.value)
  })
  const resourceMap = computed(() => createResourceNameIndex(resources.value))
  const isAggregate = computed(() => taskId.value === null)
  const reviewTotal = computed(() => (
    reviewStatuses.reduce((sum, item) => sum + overallCounts.value[item.value], 0)
  ))
  const reviewedCount = computed(() => overallCounts.value.accepted + overallCounts.value.rejected)
  const reviewProgress = computed(() => (
    reviewTotal.value ? Math.round((reviewedCount.value / reviewTotal.value) * 100) : 0
  ))
  function routeContextKey() {
    return `${courseId.value}:${routeTaskId.value ?? 'all'}:${routeContextRevision}`
  }

  function isCurrentRouteContext(contextKey: string) {
    return !disposed && routeContextKey() === contextKey
  }

  function canStartBulkAccept() {
    return !queue.loading.value
      && !contextLoading.value
      && !contextError.value
      && routeTaskId.value === taskId.value
      && taskId.value !== null
      && overallCounts.value.pending > 0
  }

  const decisions = useReviewDecisions({
    error,
    overallCounts,
    load: queue.load,
    routeContextKey,
    isCurrentRouteContext,
    getTaskId: () => routeTaskId.value,
    canBulkAccept: canStartBulkAccept,
  })

  const bulkActionDisabled = computed(() => !canStartBulkAccept()
    || decisions.bulkLoading.value
    || decisions.busy.value !== null)

  function openBulkConfirm() {
    if (bulkActionDisabled.value) return
    decisions.bulkConfirmOpen.value = true
  }

  async function reloadAfterEdit() {
    if (taskId.value === null) {
      overallCounts.value = applyReviewDecisionToCounts(
        overallCounts.value,
        candidateStatusValues.accepted,
      )
      await queue.load(false)
      return
    }
    await queue.load()
  }

  const editor = useCandidateReviewEditor({
    busy: decisions.busy,
    error,
    reload: reloadAfterEdit,
    isActive: () => !disposed,
    getContextKey: routeContextKey,
  })

  function setPage(nextPage: number) {
    page.value = Math.min(pageCount.value, Math.max(1, nextPage))
  }

  watch(pageCount, (maxPage) => {
    if (page.value > maxPage) setPage(maxPage)
  })
  watch(page, () => {
    if (skipNextPageLoad) {
      skipNextPageLoad = false
      return
    }
    void queue.load(false)
  })
  watch([isAggregate, courseId, summaryCounts], ([aggregate, , counts]) => {
    if (!aggregate) return
    overallCounts.value = counts ? { ...counts } : createEmptyReviewCounts()
  }, { immediate: true })
  watch([courseId, routeTaskId], ([nextCourseId, nextTaskId], [previousCourseId]) => {
    const courseChanged = nextCourseId !== previousCourseId
    if (!courseChanged && nextTaskId === taskId.value) return
    routeContextRevision += 1
    taskId.value = nextTaskId
    decisions.resetForContextChange()
    editor.closeDetail()
    queue.reset()
    overallCounts.value = createEmptyReviewCounts()
    error.value = ''
    if (page.value !== 1) {
      skipNextPageLoad = true
      page.value = 1
    }
    void queue.load()
  })
  onMounted(queue.load)
  onBeforeUnmount(() => { disposed = true })

  return {
    bulkConfirmOpen: decisions.bulkConfirmOpen,
    bulkResult: decisions.bulkResult,
    bulkLoading: decisions.bulkLoading,
    bulkAccept: decisions.bulkAccept,
    bulkActionDisabled,
    busy: decisions.busy,
    closeDetail: editor.closeDetail,
    course,
    courseId,
    decide: decisions.decide,
    detailOpen: editor.detailOpen,
    editingNode: editor.editingNode,
    editingRelation: editor.editingRelation,
    error,
    loadError: queue.loadError,
    contextError,
    contextLoading,
    isAggregate,
    loading: queue.loading,
    reloadQueue: queue.load,
    reloadContext: loadContext,
    nodeEdit: editor.nodeEdit,
    nodeEditError: editor.nodeEditError,
    nodeFieldErrors: editor.nodeFieldErrors,
    openDetail: editor.openDetail,
    openBulkConfirm,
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
    setPage,
    status,
    taskId,
    total: queue.total,
  }
}
