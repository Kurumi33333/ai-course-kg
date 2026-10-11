import { computed, ref, watch, type ComputedRef, type Ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import {
  canReviewCandidate,
  type ReviewCandidate,
} from '../domain/reviewModel'
import { motionTokens } from '../design/motion'
import { useReducedMotion } from '../design/useReducedMotion'

type ReviewCandidateNavigationOptions = {
  rows: ComputedRef<ReviewCandidate[]>
  taskId: Ref<number | null>
  loading: Ref<boolean>
  page: Ref<number>
  pageCount: ComputedRef<number>
  pageOffset: ComputedRef<number>
  busy: Ref<number | null>
  setPage: (page: number) => void
  getShortcutCandidate: () => ReviewCandidate | null
  decide: (accepted: boolean, candidate: ReviewCandidate) => Promise<void>
}

export function useReviewCandidateNavigation({
  rows,
  taskId,
  loading,
  page,
  pageCount,
  pageOffset,
  busy,
  setPage,
  getShortcutCandidate,
  decide,
}: ReviewCandidateNavigationOptions) {
  const selectedIndex = ref(0)
  const candidateDirection = ref<-1 | 1>(1)
  const pendingPageDirection = ref<-1 | 1 | null>(null)
  const reducedMotion = useReducedMotion()
  const activeIndex = computed(() => Math.min(selectedIndex.value, Math.max(rows.value.length - 1, 0)))
  const currentPosition = computed(() => (
    rows.value.length ? pageOffset.value + activeIndex.value + 1 : 0
  ))
  const selectedCandidate = computed(() => rows.value[activeIndex.value] ?? null)

  watch(taskId, () => {
    selectedIndex.value = 0
    pendingPageDirection.value = null
  })
  watch([page, loading], ([, isLoading]) => {
    if (isLoading || pendingPageDirection.value === null) return
    selectedIndex.value = pendingPageDirection.value < 0 ? Math.max(0, rows.value.length - 1) : 0
    pendingPageDirection.value = null
  }, { flush: 'post' })

  function moveCandidate(direction: -1 | 1) {
    if (loading.value || !rows.value.length) return
    candidateDirection.value = direction
    const nextIndex = activeIndex.value + direction
    if (nextIndex >= 0 && nextIndex < rows.value.length) {
      selectedIndex.value = nextIndex
      return
    }

    const nextPage = page.value + direction
    if (nextPage < 1 || nextPage > pageCount.value) return
    pendingPageDirection.value = direction
    setPage(nextPage)
  }

  const candidateVariants = {
    enter: (custom: unknown) => {
      const direction = typeof custom === 'number' ? custom : 1
      return {
        opacity: 0,
        ...(reducedMotion.value ? {} : { x: direction * motionTokens.distance.surfaceEnter * 2 }),
      }
    },
    center: () => reducedMotion.value ? { opacity: 1 } : { opacity: 1, x: 0 },
    exit: (custom: unknown) => {
      const direction = typeof custom === 'number' ? custom : 1
      return {
        opacity: 0,
        ...(reducedMotion.value ? {} : { x: -direction * motionTokens.distance.surfaceEnter * 2 }),
      }
    },
  }
  const candidateTransition = computed(() => reducedMotion.value
    ? { duration: 0 }
    : { duration: motionTokens.duration.quick, ease: motionTokens.easing.out })

  useEventListener(window, 'keydown', (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return

    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      moveCandidate(-1)
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault()
      moveCandidate(1)
    }

    if ((event.key === 'a' || event.key === 'A') && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const candidate = getShortcutCandidate() ?? selectedCandidate.value
      if (candidate && canReviewCandidate(candidate) && busy.value !== candidate.id) {
        event.preventDefault()
        void decide(true, candidate)
      }
    }

    if ((event.key === 'r' || event.key === 'R') && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const candidate = getShortcutCandidate() ?? selectedCandidate.value
      if (candidate && busy.value !== candidate.id) {
        event.preventDefault()
        void decide(false, candidate)
      }
    }
  })

  return {
    activeIndex,
    candidateDirection,
    candidateTransition,
    candidateVariants,
    currentPosition,
    moveCandidate,
    reducedMotion,
    selectedCandidate,
    selectedIndex,
  }
}
