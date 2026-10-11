import { onBeforeUnmount, onMounted, ref, watch, type ComputedRef } from 'vue'
import { courseApi, graphApi, resourceApi } from '../api'
import { errorText } from '../lib/apiError'
import { createLatestRequestScope, withMinDelay } from '../lib/async'
import type { Course, GraphNodeDetail, Resource } from '../types'

export function useNodeDetailWorkspace(nodeId: ComputedRef<number>) {
  const loading = ref(true)
  const error = ref('')
  const node = ref<GraphNodeDetail | null>(null)
  const course = ref<Course | null>(null)
  const resources = ref<Resource[]>([])
  const requestScope = createLatestRequestScope()

  function isCurrentRequest(requestedNodeId: number, isRequestCurrent: () => boolean) {
    return isRequestCurrent() && requestedNodeId === nodeId.value
  }

  async function load() {
    const request = requestScope.begin()
    if (!request) return
    loading.value = true
    error.value = ''
    node.value = null
    course.value = null
    resources.value = []

    const requestedNodeId = nodeId.value
    if (!Number.isFinite(requestedNodeId) || requestedNodeId <= 0) {
      loading.value = false
      request.release()
      return
    }

    try {
      const nodeData = await withMinDelay(
        graphApi.node(requestedNodeId, { signal: request.signal }),
        350,
      )
      if (!isCurrentRequest(requestedNodeId, request.isCurrent)) return

      const [courseData, resourceData] = await Promise.all([
        courseApi.detail(nodeData.course_id, { signal: request.signal }),
        resourceApi.list(nodeData.course_id, { signal: request.signal }),
      ])
      if (!isCurrentRequest(requestedNodeId, request.isCurrent)) return

      node.value = nodeData
      course.value = courseData
      resources.value = resourceData.items
    } catch (cause) {
      if (isCurrentRequest(requestedNodeId, request.isCurrent)) error.value = errorText(cause)
    } finally {
      if (isCurrentRequest(requestedNodeId, request.isCurrent)) {
        loading.value = false
      }
      request.release()
    }
  }

  watch(nodeId, load)
  onMounted(load)
  onBeforeUnmount(requestScope.dispose)

  return { course, error, load, loading, node, resources }
}
