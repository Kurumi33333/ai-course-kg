import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../lib/apiError'
import { createLatestRequestScope, type LatestRequest } from '../lib/async'
import { useCourseStore } from '../stores/course.store'
import { learningPathRoutes, parsePositiveRouteId } from '../lib/routes'
import type { GraphResponse, LearningPathResponse } from '../types'

// With no node in the route, aim at the knowledge point that depends on the most
// prerequisites, so the default page shows a real multi-step path, not a lone root.
function deepestPrerequisiteTarget(graph: GraphResponse) {
  const prerequisitesOf = new Map<string, string[]>()
  graph.edges.forEach((edge) => {
    if (edge.relation_type !== '前置关系') return
    prerequisitesOf.set(edge.target, [...(prerequisitesOf.get(edge.target) ?? []), edge.source])
  })
  const countAncestors = (start: string) => {
    const seen = new Set<string>()
    const stack = [...(prerequisitesOf.get(start) ?? [])]
    while (stack.length) {
      const id = stack.pop()!
      if (id === start || seen.has(id)) continue
      seen.add(id)
      stack.push(...(prerequisitesOf.get(id) ?? []))
    }
    return seen.size
  }
  let best = graph.nodes[0] ?? null
  let bestCount = best ? countAncestors(best.id) : 0
  graph.nodes.forEach((node) => {
    const count = countAncestors(node.id)
    if (count > bestCount) { best = node; bestCount = count }
  })
  return best?.node_id ?? null
}

export function useLearningPathWorkspace() {
  const route = useRoute()
  const router = useRouter()
  const courseStore = useCourseStore()
  const loading = ref(true)
  const error = ref('')
  const selectedNodeId = ref<number | null>(null)
  const courseId = ref<number | null>(null)
  const pathResult = ref<LearningPathResponse | null>(null)
  const requestScope = createLatestRequestScope()

  async function resolveNodeId(request: LatestRequest) {
    const routeNodeId = parsePositiveRouteId(route.params.nodeId)
    if (routeNodeId !== null) return { nodeId: routeNodeId, courseId: null }
    if (courseStore.courseTotal === 0 || courseStore.courses.length < courseStore.courseTotal) {
      await courseStore.loadAllCourses({ signal: request.signal })
    }
    if (!request.isCurrent()) return { nodeId: null, courseId: null }
    const course = [...courseStore.courses].sort((a, b) => b.node_count - a.node_count || a.id - b.id)[0]
    if (!course) return { nodeId: null, courseId: null }
    const graph = await graphApi.graph(course.id, { signal: request.signal })
    if (!request.isCurrent()) return { nodeId: null, courseId: null }
    return { nodeId: deepestPrerequisiteTarget(graph), courseId: course.id }
  }

  async function load() {
    const request = requestScope.begin()
    if (!request) return
    loading.value = true
    error.value = ''
    courseId.value = null
    pathResult.value = null

    try {
      const resolved = await resolveNodeId(request)
      if (!request.isCurrent()) return
      const nodeId = resolved.nodeId
      courseId.value = resolved.courseId
      selectedNodeId.value = nodeId
      if (!nodeId) return

      const nextPath = await graphApi.path(nodeId, { signal: request.signal })
      if (!request.isCurrent()) return
      const pathTarget = nextPath.path.at(-1)
      if (nextPath.path.length > 0 && pathTarget?.node_id !== nextPath.target_node_id) {
        throw new Error('学习路径顺序异常，请重试。')
      }
      pathResult.value = nextPath

      if (!courseId.value && pathResult.value.path[0]) {
        const detail = await graphApi.node(pathResult.value.path[0].node_id, { signal: request.signal })
        if (!request.isCurrent()) return
        courseId.value = detail.course_id
      }
      if (parsePositiveRouteId(route.params.nodeId) === null && request.isCurrent()) {
        await router.replace(learningPathRoutes.detail(nodeId))
      }
    } catch (cause) {
      if (request.isCurrent()) error.value = errorText(cause)
    } finally {
      if (request.isCurrent()) loading.value = false
      request.release()
    }
  }

  watch(() => route.params.nodeId, (nodeId) => {
    if (parsePositiveRouteId(nodeId) === selectedNodeId.value) return
    void load()
  })
  onMounted(load)
  onBeforeUnmount(requestScope.dispose)

  return { courseId, error, load, loading, pathResult, selectedNodeId }
}
