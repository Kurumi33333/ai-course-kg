import { ref, type Ref } from 'vue'
import { reviewApi } from '../api'
import { appConfig } from '../config'
import {
  applyReviewDecisionToCounts,
  candidateValidationMessage,
  canReviewCandidate,
  isCandidateNode,
  type ReviewCandidate,
  type ReviewStatus,
} from '../domain/reviewModel'
import { errorText } from '../lib/apiError'
import { parsePositiveRouteId } from '../lib/routes'
import type { BulkAcceptResponse } from '../types'
import { candidateStatusValues } from '../types/review'

type ReviewDecisionsOptions = {
  error: Ref<string>
  overallCounts: Ref<Record<ReviewStatus, number>>
  load: (withCounts?: boolean) => Promise<void>
  routeContextKey: () => string
  isCurrentRouteContext: (contextKey: string) => boolean
  getTaskId: () => unknown
  canBulkAccept: () => boolean
}

export function useReviewDecisions(options: ReviewDecisionsOptions) {
  const busy = ref<number | null>(null)
  const bulkLoading = ref(false)
  const bulkConfirmOpen = ref(false)
  const bulkResult = ref<BulkAcceptResponse | null>(null)

  async function decide(accepted: boolean, candidate: ReviewCandidate) {
    const contextKey = options.routeContextKey()
    if (accepted && !canReviewCandidate(candidate)) {
      options.error.value = candidateValidationMessage(candidate)
      return
    }

    busy.value = candidate.id
    options.error.value = ''
    try {
      if (isCandidateNode(candidate)) {
        await reviewApi[accepted ? 'acceptNode' : 'rejectNode'](candidate.id)
      } else {
        await reviewApi[accepted ? 'acceptRelation' : 'rejectRelation'](candidate.id)
      }
      if (!options.isCurrentRouteContext(contextKey)) return

      const reviewedStatus = accepted
        ? candidateStatusValues.accepted
        : candidateStatusValues.rejected
      // Keep visible totals current without reloading every status count.
      options.overallCounts.value = applyReviewDecisionToCounts(
        options.overallCounts.value,
        reviewedStatus,
      )

      await options.load(false)
    } catch (cause) {
      if (options.isCurrentRouteContext(contextKey)) options.error.value = errorText(cause)
    } finally {
      if (options.isCurrentRouteContext(contextKey) && busy.value === candidate.id) busy.value = null
    }
  }

  async function bulkAccept() {
    const contextKey = options.routeContextKey()
    const taskId = parsePositiveRouteId(options.getTaskId())
    if (bulkLoading.value) return
    if (!taskId) {
      options.error.value = '请先选择具体审核任务，再批量通过高置信候选。'
      return
    }
    if (!options.canBulkAccept()) return

    bulkLoading.value = true
    options.error.value = ''
    try {
      const result = await reviewApi.bulkAccept(taskId, appConfig.bulkAcceptMinConfidence)
      if (!options.isCurrentRouteContext(contextKey)) return
      bulkResult.value = result
      bulkConfirmOpen.value = false
      await options.load()
    } catch (cause) {
      if (options.isCurrentRouteContext(contextKey)) {
        bulkResult.value = null
        options.error.value = errorText(cause)
      }
    } finally {
      if (options.isCurrentRouteContext(contextKey)) bulkLoading.value = false
    }
  }

  function resetForContextChange() {
    bulkConfirmOpen.value = false
    bulkResult.value = null
    bulkLoading.value = false
    busy.value = null
  }

  return {
    bulkAccept,
    bulkConfirmOpen,
    bulkLoading,
    bulkResult,
    busy,
    decide,
    resetForContextChange,
  }
}
