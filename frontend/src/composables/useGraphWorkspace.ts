import { computed, ref, type ComputedRef } from 'vue'
import { courseApi, graphApi } from '../api'
import { errorText } from '../lib/apiError'
import { createLatestRequestScope, withMinDelay, type LatestRequest } from '../lib/async'
import { useCourseStore } from '../stores/course.store'
import type { GraphNodeDetail, GraphResponse } from '../types'

const emptyGraph: GraphResponse = { nodes: [], edges: [] }

export function useGraphWorkspace(courseId: ComputedRef<number>) {
  const courseStore = useCourseStore()
  const graph = ref<GraphResponse>(emptyGraph)
  const loading = ref(true)
  const error = ref('')
  const detailError = ref('')
  const detailLoading = ref(false)
  const selectedNodeDetail = ref<GraphNodeDetail | null>(null)
  const currentCourse = computed(() => (
    courseStore.currentCourse?.id === courseId.value ? courseStore.currentCourse : null
  ))

  const courseRequestScope = createLatestRequestScope()
  const nodeDetailRequestScope = createLatestRequestScope()
  let courseLoadVersion = 0

  function isCurrentCourseLoad(request: LatestRequest, requestedCourseId: number) {
    return request.isCurrent() && requestedCourseId === courseId.value
  }

  function isCurrentNodeDetail(request: LatestRequest, requestedCourseId: number, courseVersion: number) {
    return request.isCurrent()
      && courseVersion === courseLoadVersion
      && requestedCourseId === courseId.value
  }

  function cancelNodeDetail() {
    nodeDetailRequestScope.cancel()
    detailLoading.value = false
  }

  function clearNodeDetail() {
    cancelNodeDetail()
    selectedNodeDetail.value = null
    detailError.value = ''
  }

  async function load() {
    const request = courseRequestScope.begin()
    if (!request) return null
    const requestedCourseId = courseId.value
    courseLoadVersion += 1
    clearNodeDetail()
    loading.value = true
    error.value = ''
    courseStore.setCurrentCourse(null)
    graph.value = emptyGraph

    try {
      const [allCourses, course] = await Promise.all([
        courseStore.loadAllCourses({ signal: request.signal }),
        courseApi.detail(requestedCourseId, { signal: request.signal }),
      ])
      if (!allCourses || !isCurrentCourseLoad(request, requestedCourseId)) return null
      courseStore.setCurrentCourse(course)

      const graphResponse = await withMinDelay(
        graphApi.graph(requestedCourseId, { signal: request.signal }),
        350,
      )
      if (!isCurrentCourseLoad(request, requestedCourseId)) return null
      graph.value = graphResponse
      return graphResponse
    } catch (cause) {
      if (isCurrentCourseLoad(request, requestedCourseId)) {
        error.value = errorText(cause)
      }
      return null
    } finally {
      if (isCurrentCourseLoad(request, requestedCourseId)) loading.value = false
      request.release()
    }
  }

  async function loadNodeDetail(nodeId: number) {
    const request = nodeDetailRequestScope.begin()
    if (!request) return
    const requestedCourseId = courseId.value
    const courseVersion = courseLoadVersion
    selectedNodeDetail.value = null
    detailError.value = ''
    detailLoading.value = true

    try {
      const detail = await graphApi.node(nodeId, { signal: request.signal })
      if (!isCurrentNodeDetail(request, requestedCourseId, courseVersion)) return
      selectedNodeDetail.value = detail
    } catch (cause) {
      if (isCurrentNodeDetail(request, requestedCourseId, courseVersion)) {
        detailError.value = errorText(cause)
      }
    } finally {
      if (isCurrentNodeDetail(request, requestedCourseId, courseVersion)) detailLoading.value = false
      request.release()
    }
  }

  function dispose() {
    courseLoadVersion += 1
    courseRequestScope.dispose()
    nodeDetailRequestScope.dispose()
    detailLoading.value = false
  }

  return {
    currentCourse,
    detailError,
    detailLoading,
    error,
    graph,
    load,
    loadNodeDetail,
    loading,
    selectedNodeDetail,
    clearNodeDetail,
    dispose,
  }
}
