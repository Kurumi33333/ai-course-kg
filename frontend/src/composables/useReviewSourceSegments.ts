import { computed, ref, watch, type ComputedRef } from 'vue'
import { resourceApi } from '../api'
import { errorText } from '../lib/apiError'
import type { Resource, ResourceSegment } from '../types'

export function useReviewSourceSegments(selectedResource: ComputedRef<Resource | null>) {
  const segmentsByResourceId = ref<Record<number, ResourceSegment[]>>({})
  const loadingResourceIds = ref(new Set<number>())
  const errorsByResourceId = ref<Record<number, string>>({})
  const requestsByResourceId = new Map<number, Promise<ResourceSegment[]>>()

  const selectedSourceSegments = computed(() => (
    selectedResource.value ? segmentsByResourceId.value[selectedResource.value.id] ?? [] : []
  ))
  const selectedSourceLoading = computed(() => (
    selectedResource.value ? loadingResourceIds.value.has(selectedResource.value.id) : false
  ))
  const selectedSourceError = computed(() => (
    selectedResource.value ? errorsByResourceId.value[selectedResource.value.id] ?? '' : ''
  ))

  async function loadResourceSegments(resourceId: number, force = false) {
    if (!force && Object.hasOwn(segmentsByResourceId.value, resourceId)) {
      return segmentsByResourceId.value[resourceId] ?? []
    }

    let request = requestsByResourceId.get(resourceId)
    if (!request) {
      const nextLoadingIds = new Set(loadingResourceIds.value)
      nextLoadingIds.add(resourceId)
      loadingResourceIds.value = nextLoadingIds

      const nextErrors = { ...errorsByResourceId.value }
      delete nextErrors[resourceId]
      errorsByResourceId.value = nextErrors

      request = resourceApi.segments(resourceId)
        .then((segments) => {
          segmentsByResourceId.value = { ...segmentsByResourceId.value, [resourceId]: segments }
          return segments
        })
        .catch((caught: unknown) => {
          errorsByResourceId.value = {
            ...errorsByResourceId.value,
            [resourceId]: errorText(caught),
          }
          return []
        })
        .finally(() => {
          requestsByResourceId.delete(resourceId)
          const updatedLoadingIds = new Set(loadingResourceIds.value)
          updatedLoadingIds.delete(resourceId)
          loadingResourceIds.value = updatedLoadingIds
        })
      requestsByResourceId.set(resourceId, request)
    }

    return request
  }

  function retrySelectedSourceSegments() {
    const resourceId = selectedResource.value?.id
    if (resourceId !== undefined) void loadResourceSegments(resourceId, true)
  }

  watch(() => selectedResource.value?.id ?? null, (resourceId) => {
    if (resourceId !== null) void loadResourceSegments(resourceId)
  }, { immediate: true })

  return {
    selectedSourceSegments,
    selectedSourceLoading,
    selectedSourceError,
    retrySelectedSourceSegments,
  }
}
