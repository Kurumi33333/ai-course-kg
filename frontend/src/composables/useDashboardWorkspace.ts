import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { extractionApi, graphApi, resourceApi, reviewApi } from '../api'
import { errorText } from '../lib/apiError'
import { appConfig } from '../config'
import {
  summarizeExtractionTasks,
} from '../domain/extractionTaskModel'
import { groupDashboardTasks, resolveDashboardNextAction } from '../domain/dashboardModel'
import { courseRoutes, routePaths } from '../lib/routes'
import { createLatestRequestScope, withMinDelay } from '../lib/async'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import type {
  DashboardCourseDestination,
  DashboardNextActionView,
  ExtractionTask,
  GraphEdge,
  GraphNode,
  KnowledgeNode,
  Resource,
  ReviewSummary,
} from '../types'

const dashboardCourseRouteBuilders: Record<DashboardCourseDestination, (courseId: number) => string> = {
  review: courseRoutes.review,
  extraction: courseRoutes.extraction,
  resources: courseRoutes.resources,
  course: courseRoutes.detail,
}

export function useDashboardWorkspace() {
  const auth = useAuthStore()
  const courseStore = useCourseStore()
  const router = useRouter()
  const currentCourse = computed(() => courseStore.currentCourse)
  const loading = ref(!currentCourse.value && courseStore.courses.length === 0)
  const error = ref('')
  const graphNodes = ref<GraphNode[]>([])
  const featuredEdges = ref<GraphEdge[]>([])
  const recentNodes = ref<KnowledgeNode[]>([])
  const recentResources = ref<Resource[]>([])
  const recentActivityError = ref(false)
  const extractionTasks = ref<ExtractionTask[]>([])
  const reviewSummary = ref<ReviewSummary | null>(null)

  const requestScope = createLatestRequestScope()
  let initializingCourseList = !courseStore.allCoursesLoaded
  let observedCourseId = currentCourse.value?.id ?? null

  const dashboardTaskGroups = computed(() => groupDashboardTasks(extractionTasks.value))
  const actionableTasks = computed(() => dashboardTaskGroups.value.actionable)
  const recentTasks = computed(() => dashboardTaskGroups.value.recent)
  const taskSummary = computed(() => summarizeExtractionTasks(extractionTasks.value))
  const pendingCandidateCount = computed(() => taskSummary.value.pendingCandidates)
  const dashboardPendingCandidateCount = computed(() => (
    auth.isAdmin && reviewSummary.value ? reviewSummary.value.counts.pending : pendingCandidateCount.value
  ))
  const taskOverview = computed(() => ({
    pending: dashboardPendingCandidateCount.value,
    failed: taskSummary.value.failed,
  }))
  const showConstructionGuide = computed(() => (
    Boolean(currentCourse.value)
    && currentCourse.value!.resource_count === 0
    && currentCourse.value!.node_count === 0
  ))
  const nextAction = computed<DashboardNextActionView>(() => {
    const course = currentCourse.value
    if (!course) {
      return {
        kind: 'link',
        label: '进入课程管理',
        description: '创建课程后开始建设知识图谱。',
        href: routePaths.courses,
        tone: 'primary',
      }
    }

    const action = resolveDashboardNextAction({
      course,
      tasks: extractionTasks.value,
      pendingCandidateCount: dashboardPendingCandidateCount.value,
      isAdmin: auth.isAdmin,
    })

    if (action.kind === 'task') return action

    return {
      kind: 'link',
      label: action.label,
      description: action.description,
      href: dashboardCourseRouteBuilders[action.destination](course.id),
      tone: action.tone,
    }
  })
  async function load() {
    const request = requestScope.begin()
    if (!request) return
    const { signal } = request

    loading.value = true
    error.value = ''
    recentActivityError.value = false
    reviewSummary.value = null

    try {
      await courseStore.ensureAllCoursesLoaded({ signal })
      if (!request.isCurrent()) return

      if (initializingCourseList) {
        initializingCourseList = false
        observedCourseId = currentCourse.value?.id ?? null
      }

      const course = currentCourse.value
      if (!course) {
        graphNodes.value = []
        featuredEdges.value = []
        recentNodes.value = []
        recentResources.value = []
        extractionTasks.value = []
        reviewSummary.value = null
        return
      }

      const recentResourcesPromise = resourceApi.list(course.id, {
        pageSize: appConfig.dashboardActivityLimit,
        signal,
      }).then(
        (resourcePage) => ({ items: resourcePage.items.slice(0, appConfig.dashboardActivityLimit), failed: false }),
        () => ({ items: [], failed: true }),
      )
      const recentNodesPromise = Promise.resolve()
        .then(() => graphApi.nodes(course.id, { pageSize: appConfig.dashboardActivityLimit, signal }))
        .then(
          (nodePage) => ({ items: nodePage.items, failed: false }),
          () => ({ items: [], failed: true }),
        )
      const fetchPromise = Promise.all([
        graphApi.graph(course.id, { signal }),
        extractionApi.list(course.id, { pageSize: appConfig.dashboardExtractionPageSize, signal }),
        auth.isAdmin ? reviewApi.summary(course.id, { signal }) : Promise.resolve(null),
        recentResourcesPromise,
        recentNodesPromise,
      ])
      const [graph, taskPage, summary, resourceResult, nodeResult] = loading.value
        ? await withMinDelay(fetchPromise, 350)
        : await fetchPromise
      if (!request.isCurrent()) return

      graphNodes.value = graph.nodes
      featuredEdges.value = graph.edges
      recentNodes.value = nodeResult.items
      recentResources.value = resourceResult.items
      recentActivityError.value = resourceResult.failed || nodeResult.failed
      extractionTasks.value = taskPage.items
      reviewSummary.value = summary
    } catch (caught) {
      if (request.isCurrent()) error.value = errorText(caught)
    } finally {
      if (request.isCurrent()) {
        loading.value = false
      }
      request.release()
    }
  }

  function handleTaskStarted(task: ExtractionTask) {
    extractionTasks.value = [task, ...extractionTasks.value.filter((item) => item.id !== task.id)]
    const course = currentCourse.value
    if (course) void router.push(courseRoutes.extraction(course.id))
  }

  watch(currentCourse, (course) => {
    const nextCourseId = course?.id ?? null
    if (nextCourseId === observedCourseId) return
    observedCourseId = nextCourseId
    if (!initializingCourseList) void load()
  })

  onBeforeUnmount(requestScope.dispose)

  void load()

  return {
    auth,
    currentCourse,
    loading,
    error,
    graphNodes,
    featuredEdges,
    recentNodes,
    recentResources,
    recentActivityError,
    extractionTasks,
    actionableTasks,
    recentTasks,
    taskOverview,
    showConstructionGuide,
    nextAction,
    load,
    handleTaskStarted,
  }
}
