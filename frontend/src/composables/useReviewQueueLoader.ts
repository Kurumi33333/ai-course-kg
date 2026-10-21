import { onBeforeUnmount, ref, watch, type ComputedRef, type Ref } from 'vue'
import { reviewApi } from '../api'
import { reviewStatuses, type ReviewStatus } from '../domain/reviewModel'
import { errorText } from '../lib/apiError'
import { createLatestRequestScope, type LatestRequest } from '../lib/async'
import type { CandidateNode, CandidateRelation } from '../types'
import type { ReviewCounts } from '../types/review'

type ReviewQueueRouteContext = {
  courseId: number
  taskId: number | null
  revision: number
}

type QueueSnapshot = ReviewQueueRouteContext & {
  page: number
}

type ReviewQueueLoaderOptions = {
  courseId: ComputedRef<number>
  taskId: Ref<number | null>
  page: Ref<number>
  pageSize: number
  status: ReviewStatus
  contextLoading: Ref<boolean>
  summaryCounts: ComputedRef<ReviewCounts | null>
  overallCounts: Ref<Record<ReviewStatus, number>>
  getRouteContext: () => ReviewQueueRouteContext
}

export function useReviewQueueLoader(options: ReviewQueueLoaderOptions) {
  const nodes = ref<CandidateNode[]>([])
  const relations = ref<CandidateRelation[]>([])
  const total = ref(0)
  const nodeTotal = ref(0)
  const relationTotal = ref(0)
  const loading = ref(true)
  const loadError = ref('')
  const requestScope = createLatestRequestScope()

  function matchesSnapshot(request: LatestRequest, snapshot: QueueSnapshot) {
    const routeContext = options.getRouteContext()
    return request.isCurrent()
      && snapshot.courseId === options.courseId.value
      && snapshot.courseId === routeContext.courseId
      && snapshot.taskId === options.taskId.value
      && snapshot.taskId === routeContext.taskId
      && snapshot.page === options.page.value
      && snapshot.revision === routeContext.revision
  }

  async function refreshCounts(snapshot: QueueSnapshot, request: LatestRequest) {
    if (snapshot.taskId === null) return

    const result = await Promise.all(reviewStatuses.map(async (item) => {
      const [nodeData, relationData] = await Promise.all([
        reviewApi.courseNodes(snapshot.courseId, {
          taskId: snapshot.taskId,
          status: item.value,
          page: 1,
          pageSize: 1,
          signal: request.signal,
        }),
        reviewApi.courseRelations(snapshot.courseId, {
          taskId: snapshot.taskId,
          status: item.value,
          page: 1,
          pageSize: 1,
          signal: request.signal,
        }),
      ])
      return [item.value, nodeData.total, relationData.total] as const
    }))

    if (!matchesSnapshot(request, snapshot)) return
    options.overallCounts.value = Object.fromEntries(result.map(([status, nodeCount, relationCount]) => [
      status,
      nodeCount + relationCount,
    ])) as Record<ReviewStatus, number>
  }

  function waitForSummaryCounts(snapshot: QueueSnapshot, request: LatestRequest) {
    if (snapshot.taskId !== null || options.summaryCounts.value || !options.contextLoading.value) {
      return Promise.resolve()
    }

    return new Promise<void>((resolve) => {
      let stopWatching = () => {}
      const finish = () => {
        stopWatching()
        request.signal.removeEventListener('abort', finish)
        resolve()
      }
      stopWatching = watch([options.contextLoading, options.summaryCounts], ([isLoading, counts]) => {
        if (!isLoading || counts || !matchesSnapshot(request, snapshot)) finish()
      })
      request.signal.addEventListener('abort', finish, { once: true })
      if (!request.isCurrent() || !options.contextLoading.value || options.summaryCounts.value) finish()
    })
  }

  async function load(withCounts = true) {
    const request = requestScope.begin()
    if (!request) return
    const snapshot: QueueSnapshot = {
      ...options.getRouteContext(),
      courseId: options.courseId.value,
      taskId: options.taskId.value,
      page: options.page.value,
    }
    // Refreshing after a single decision keeps the desk mounted and only swaps the data.
    const silent = nodes.value.length + relations.value.length > 0
    if (!silent) loading.value = true
    loadError.value = ''

    try {
      const [nodeData, relationData] = await Promise.all([
        reviewApi.courseNodes(snapshot.courseId, {
          taskId: snapshot.taskId,
          status: options.status,
          page: snapshot.page,
          pageSize: options.pageSize,
          signal: request.signal,
        }),
        reviewApi.courseRelations(snapshot.courseId, {
          taskId: snapshot.taskId,
          status: options.status,
          page: snapshot.page,
          pageSize: options.pageSize,
          signal: request.signal,
        }),
      ])
      if (!matchesSnapshot(request, snapshot)) return
      nodes.value = nodeData.items
      relations.value = relationData.items

      if (withCounts) {
        await waitForSummaryCounts(snapshot, request)
        if (!matchesSnapshot(request, snapshot)) return
        await refreshCounts(snapshot, request)
      }
      if (!matchesSnapshot(request, snapshot)) return

      nodeTotal.value = nodeData.total
      relationTotal.value = relationData.total
      total.value = nodeData.total + relationData.total
    } catch (cause) {
      if (matchesSnapshot(request, snapshot)) loadError.value = errorText(cause)
    } finally {
      if (matchesSnapshot(request, snapshot)) loading.value = false
      request.release()
    }
  }

  function reset() {
    requestScope.cancel()
    nodes.value = []
    relations.value = []
    total.value = 0
    nodeTotal.value = 0
    relationTotal.value = 0
    loading.value = true
    loadError.value = ''
  }

  onBeforeUnmount(requestScope.dispose)

  return { load, loadError, loading, nodeTotal, nodes, relationTotal, relations, reset, total }
}
