<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { IconFileDescription } from '@tabler/icons-vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import DashboardActivityTable from '../components/dashboard/DashboardActivityTable.vue'
import DashboardBottomSection from '../components/dashboard/DashboardBottomSection.vue'
import DashboardCourseInformation from '../components/dashboard/DashboardCourseInformation.vue'
import DashboardCourseOverview from '../components/dashboard/DashboardCourseOverview.vue'
import DashboardGraphPreview from '../components/dashboard/DashboardGraphPreview.vue'
import DashboardSectionCards from '../components/dashboard/DashboardSectionCards.vue'
import DashboardTaskDialog from '../components/dashboard/DashboardTaskDialog.vue'
import DashboardWelcome from '../components/dashboard/DashboardWelcome.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import WorkspaceColumns from '../components/layout/WorkspaceColumns.vue'
import { usePageEntryMotion } from '../composables/usePageEntryMotion'
import { extractionApi, graphApi, resourceApi, reviewApi } from '../api'
import { errorText } from '../api/client'
import { resolveDashboardNextAction } from '../lib/dashboardState'
import { uiConfig } from '../design/tokens'
import { withMinDelay } from '../lib/utils'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import type { DashboardMetricItem, DashboardNextAction, ExtractionTask, GraphEdge, GraphNode, KnowledgeNode, Resource, ReviewSummary } from '../types'

const auth = useAuthStore()
const courseStore = useCourseStore()
const router = useRouter()
const loading = ref(!courseStore.currentCourse && courseStore.courses.length === 0)
const { scope: pageContentScope, enter: enterPageContent } = usePageEntryMotion()
let hasAnimatedInitialContent = false
const error = ref('')
const featuredNodes = ref<GraphNode[]>([])
const graphNodes = ref<GraphNode[]>([])
const featuredEdges = ref<GraphEdge[]>([])
const recentNodes = ref<KnowledgeNode[]>([])
const recentResources = ref<Resource[]>([])
const recentActivityError = ref(false)
const extractionTasks = ref<ExtractionTask[]>([])
const reviewSummary = ref<ReviewSummary | null>(null)
const taskDialogOpen = ref(false)
let isLoadingDashboard = false

const currentCourse = computed(() => courseStore.currentCourse)
const actionableTasks = computed(() => extractionTasks.value
  .filter((task) => (
    task.status === 'pending'
    || task.status === 'running'
    || task.status === 'failed'
    || Boolean(task.pending_candidate_node_count || task.pending_candidate_relation_count)
  )))
const actionableTaskIds = computed(() => new Set(actionableTasks.value.map((task) => task.id)))
const recentTasks = computed(() => extractionTasks.value.filter((task) => !actionableTaskIds.value.has(task.id)))
const pendingCandidateCount = computed(() => extractionTasks.value.reduce(
  (sum, task) => sum + (task.pending_candidate_node_count || 0) + (task.pending_candidate_relation_count || 0),
  0,
))
const dashboardPendingCandidateCount = computed(() => (
  auth.isAdmin && reviewSummary.value ? reviewSummary.value.counts.pending : pendingCandidateCount.value
))
const taskOverview = computed(() => ({
  pending: dashboardPendingCandidateCount.value,
  failed: extractionTasks.value.filter((task) => task.status === 'failed').length,
}))
const latestTask = computed(() => extractionTasks.value[0])
const showConstructionGuide = computed(() => (
  Boolean(currentCourse.value)
  && currentCourse.value!.resource_count === 0
  && currentCourse.value!.node_count === 0
))

const recentExtractionStatus = computed(() => {
  const task = latestTask.value
  if (!task) return '暂无记录'
  if (task.status === 'failed' && (task.pending_candidate_node_count || task.pending_candidate_relation_count)) return '失败 · 待审核'
  if (task.status === 'failed') return '失败'
  if (task.pending_candidate_node_count || task.pending_candidate_relation_count) return '待审核'
  if (task.status === 'running') return '识别中'
  if (task.status === 'pending') return '排队中'
  return '已完成'
})

const nextAction = computed<DashboardNextAction>(() => {
  const course = currentCourse.value
  if (!course) {
    return {
      kind: 'link',
      label: '进入课程管理',
      description: '创建课程后开始建设知识图谱。',
      href: '/courses',
      tone: 'primary',
    }
  }

  return resolveDashboardNextAction({
    course,
    tasks: extractionTasks.value,
    pendingCandidateCount: dashboardPendingCandidateCount.value,
    isAdmin: auth.isAdmin,
  })
})

const sectionCards = computed<DashboardMetricItem[]>(() => [
  {
    icon: 'resource',
    label: '资源',
    value: currentCourse.value?.resource_count || 0,
    note: '当前课程',
    tone: 'primary',
  },
  {
    icon: 'relation',
    label: '知识点',
    value: currentCourse.value?.node_count || 0,
    note: '已确认',
    tone: 'success',
  },
  {
    icon: 'link',
    label: '关系',
    value: currentCourse.value?.relation_count || 0,
    note: '已建立',
    tone: 'info',
  },
])

async function load() {
  if (isLoadingDashboard) return
  isLoadingDashboard = true
  loading.value = true
  error.value = ''
  recentActivityError.value = false
  reviewSummary.value = null
  try {
    await courseStore.ensureAllCoursesLoaded()
    const course = courseStore.currentCourse
    if (!course) {
      featuredNodes.value = []
      graphNodes.value = []
      featuredEdges.value = []
      recentNodes.value = []
      recentResources.value = []
      recentActivityError.value = false
      extractionTasks.value = []
      reviewSummary.value = null
      return
    }

    const recentResourcesPromise = resourceApi.list(course.id, { pageSize: uiConfig.dashboardActivityLimit })
      .then(
        (resourcePage) => ({ items: resourcePage.items.slice(0, uiConfig.dashboardActivityLimit), failed: false }),
        () => ({ items: [] as Resource[], failed: true }),
      )
    const recentNodesPromise = Promise.resolve()
      .then(() => graphApi.nodes(course.id, { pageSize: uiConfig.dashboardActivityLimit }))
      .then(
        (nodePage) => ({ items: nodePage.items, failed: false }),
        () => ({ items: [] as KnowledgeNode[], failed: true }),
      )
    const fetchPromise = Promise.all([
      graphApi.graph(course.id),
      extractionApi.list(course.id, { pageSize: uiConfig.dashboardExtractionPageSize }),
      auth.isAdmin ? reviewApi.summary(course.id) : Promise.resolve(null),
      recentResourcesPromise,
      recentNodesPromise,
    ])
    const [graph, taskPage, summary, resourceResult, nodeResult] = loading.value ? await withMinDelay(fetchPromise, 350) : await fetchPromise
    featuredNodes.value = graph.nodes.slice(0, uiConfig.dashboardNodeLimit)
    graphNodes.value = graph.nodes
    featuredEdges.value = graph.edges
    recentNodes.value = nodeResult.items
    recentResources.value = resourceResult.items
    recentActivityError.value = resourceResult.failed || nodeResult.failed
    extractionTasks.value = taskPage.items
    reviewSummary.value = summary
  } catch (caught) {
    error.value = errorText(caught)
  } finally {
    loading.value = false
    isLoadingDashboard = false
  }
}

watch(loading, async (isLoading, wasLoading) => {
  if (isLoading || !wasLoading || hasAnimatedInitialContent) return
  hasAnimatedInitialContent = true
  await nextTick()
  enterPageContent(pageContentScope.value as HTMLElement | undefined)
}, { flush: 'post' })

function handleTaskStarted(task: ExtractionTask) {
  extractionTasks.value = [task, ...extractionTasks.value.filter((item) => item.id !== task.id)]
  const course = currentCourse.value
  if (course) void router.push(`/courses/${course.id}/extraction`)
}

watch(
  [currentCourse, () => courseStore.allCoursesLoaded],
  ([course, coursesLoaded]) => {
    if (course) void load()
    else if (coursesLoaded) loading.value = false
  },
  { immediate: true, flush: 'post' },
)
</script>

<template>
  <MotionPage>
    <main
      ref="pageContentScope"
      class="workspace-page"
    >
      <span
        data-page-large-title
        class="sr-only"
      >工作台</span>

      <Alert
        v-if="error"
        variant="destructive"
        class="mb-6"
      >
        <AlertTitle>工作台加载失败</AlertTitle>
        <AlertDescription class="flex items-center justify-between gap-4">
          <span>{{ error }}</span>
          <Button
            variant="secondary"
            size="sm"
            @click="load"
          >
            重试
          </Button>
        </AlertDescription>
      </Alert>

      <LoadingState
        v-if="loading"
        placement="page"
        label="正在加载工作台..."
      />

      <template v-else-if="currentCourse">
        <DashboardWelcome
          :course="currentCourse"
          :next-action="nextAction"
          @create-task="taskDialogOpen = true"
        />

        <WorkspaceColumns
          class="dashboard-workbench-layout relative isolate w-full min-w-0"
          main-class="dashboard-workbench-primary"
          context-class="dashboard-workbench-context"
          context-label="课程上下文"
          :data-dashboard-guidance="showConstructionGuide ? 'true' : 'false'"
        >
          <div class="dashboard-workbench-tasks">
            <DashboardActivityTable
              variant="sidebar"
              :nodes="featuredNodes"
              :tasks="actionableTasks"
              :resources="recentResources"
              :course-id="currentCourse.id"
              :course-node-count="currentCourse.node_count"
              :course-resource-count="currentCourse.resource_count"
              :can-review="auth.isAdmin"
              :pending-candidate-count="taskOverview.pending"
              :failed-task-count="taskOverview.failed"
            />
            <DashboardBottomSection
              :course="currentCourse"
              :resources="recentResources"
              :nodes="recentNodes"
              :tasks="recentTasks"
              :load-error="recentActivityError"
              @retry="load"
            />
          </div>

          <template #context>
            <div class="dashboard-workbench-overview">
              <DashboardCourseOverview
                :course="currentCourse"
              />
            </div>
            <div
              v-if="showConstructionGuide"
              class="dashboard-workbench-flow"
            >
              <DashboardSectionCards
                :course="currentCourse"
                :items="sectionCards"
                :extraction-status="recentExtractionStatus"
                :next-action="nextAction"
                @open-task="taskDialogOpen = true"
              />
            </div>
            <DashboardGraphPreview
              v-if="currentCourse.node_count > 0"
              :course-id="currentCourse.id"
              :nodes="graphNodes"
              :edges="featuredEdges"
              :node-count="currentCourse.node_count"
              :relation-count="currentCourse.relation_count"
              compact
            />
            <DashboardCourseInformation :course="currentCourse" />
          </template>
        </WorkspaceColumns>
      </template>

      <Empty
        v-else-if="!error"
        class="dashboard-home-empty text-center"
      >
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <IconFileDescription class="size-8 text-muted-foreground" />
          </EmptyMedia>
          <EmptyTitle>还没有课程</EmptyTitle>
          <EmptyDescription>创建课程并上传资源后，这里会显示真实的课程建设数据。</EmptyDescription>
        </EmptyHeader>
        <Button
          size="sm"
          @click="router.push('/courses')"
        >
          进入课程管理
        </Button>
      </Empty>

      <DashboardTaskDialog
        v-if="currentCourse"
        v-model:open="taskDialogOpen"
        :course-id="currentCourse.id"
        @started="handleTaskStarted"
      />
    </main>
  </MotionPage>
</template>
