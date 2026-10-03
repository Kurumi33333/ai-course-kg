<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { IconFileDescription } from '@tabler/icons-vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import DashboardActivityTable from '../components/dashboard/DashboardActivityTable.vue'
import DashboardBottomSection from '../components/dashboard/DashboardBottomSection.vue'
import DashboardCourseOverview from '../components/dashboard/DashboardCourseOverview.vue'
import DashboardGraphPreview from '../components/dashboard/DashboardGraphPreview.vue'
import DashboardProcessSummary from '../components/dashboard/DashboardProcessSummary.vue'
import DashboardSectionCards from '../components/dashboard/DashboardSectionCards.vue'
import DashboardSkeleton from '../components/dashboard/DashboardSkeleton.vue'
import DashboardTaskDialog from '../components/dashboard/DashboardTaskDialog.vue'
import DashboardWelcome from '../components/dashboard/DashboardWelcome.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import { extractionApi, graphApi, resourceApi, reviewApi } from '../api'
import { errorText } from '../api/client'
import { exportDashboardReport } from '../lib/dashboardReport'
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
const error = ref('')
const featuredNodes = ref<GraphNode[]>([])
const graphNodes = ref<GraphNode[]>([])
const featuredEdges = ref<GraphEdge[]>([])
const recentNodes = ref<KnowledgeNode[]>([])
const recentResources = ref<Resource[]>([])
const extractionTasks = ref<ExtractionTask[]>([])
const reviewSummary = ref<ReviewSummary | null>(null)
const taskDialogOpen = ref(false)

const currentCourse = computed(() => courseStore.currentCourse)
const actionableTasks = computed(() => extractionTasks.value
  .filter((task) => (
    task.status === 'pending'
    || task.status === 'running'
    || Boolean(task.pending_candidate_node_count || task.pending_candidate_relation_count)
  )))
const pendingCandidateCount = computed(() => extractionTasks.value.reduce(
  (sum, task) => sum + (task.pending_candidate_node_count || 0) + (task.pending_candidate_relation_count || 0),
  0,
))
const dashboardPendingCandidateCount = computed(() => (
  auth.isAdmin && reviewSummary.value ? reviewSummary.value.counts.pending : pendingCandidateCount.value
))
const taskOverview = computed(() => ({
  pending: dashboardPendingCandidateCount.value,
  processing: extractionTasks.value.filter((task) => task.status === 'pending' || task.status === 'running').length,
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
  if (task.pending_candidate_node_count || task.pending_candidate_relation_count) return '待审核'
  if (task.status === 'running') return '识别中'
  if (task.status === 'pending') return '排队中'
  if (task.status === 'failed') return '失败'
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
  if (!courseStore.currentCourse && courseStore.courses.length === 0) {
    loading.value = true
  }
  error.value = ''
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
      extractionTasks.value = []
      reviewSummary.value = null
      return
    }

    const recentResourcesPromise = resourceApi.list(course.id, { pageSize: uiConfig.dashboardActivityLimit })
      .then((resourcePage) => resourcePage.items.slice(0, uiConfig.dashboardActivityLimit))
      .catch(() => [])
    const recentNodesPromise = Promise.resolve()
      .then(() => graphApi.nodes(course.id, { pageSize: uiConfig.dashboardActivityLimit }))
      .then((nodePage) => nodePage.items)
      .catch(() => [])
    const fetchPromise = Promise.all([
      graphApi.graph(course.id),
      extractionApi.list(course.id, { pageSize: uiConfig.dashboardExtractionPageSize }),
      auth.isAdmin ? reviewApi.summary(course.id) : Promise.resolve(null),
      recentResourcesPromise,
      recentNodesPromise,
    ])
    const [graph, taskPage, summary, resourceItems, nodeItems] = loading.value ? await withMinDelay(fetchPromise, 350) : await fetchPromise
    featuredNodes.value = graph.nodes.slice(0, uiConfig.dashboardNodeLimit)
    graphNodes.value = graph.nodes
    featuredEdges.value = graph.edges
    recentNodes.value = nodeItems
    recentResources.value = resourceItems
    extractionTasks.value = taskPage.items
    reviewSummary.value = summary
  } catch (caught) {
    error.value = errorText(caught)
  } finally {
    loading.value = false
  }
}

function exportReport() {
  const course = currentCourse.value
  if (!course) return

  exportDashboardReport({
    course,
    totals: {
      nodes: course.node_count,
      relations: course.relation_count,
      resources: course.resource_count,
    },
    nodes: featuredNodes.value,
    tasks: extractionTasks.value,
  })
}

function handleTaskStarted(task: ExtractionTask) {
  extractionTasks.value = [task, ...extractionTasks.value.filter((item) => item.id !== task.id)]
  const course = currentCourse.value
  if (course) void router.push(`/courses/${course.id}/extraction`)
}

onMounted(load)
</script>

<template>
  <MotionPage>
    <main class="workspace-page">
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

      <DashboardSkeleton v-if="loading" />

      <div
        v-else-if="currentCourse"
        class="dashboard-workbench-layout relative isolate grid grid-cols-1 items-start w-full min-w-0"
        :data-dashboard-guidance="showConstructionGuide ? 'true' : 'false'"
      >
        <section
          class="dashboard-course-spotlight"
          aria-label="当前课程"
        >
          <div class="dashboard-workbench-welcome">
            <DashboardWelcome
              :course-name="currentCourse.name"
              :next-action="nextAction"
              @create-task="taskDialogOpen = true"
            />
          </div>
          <div class="dashboard-workbench-note">
            <DashboardGraphPreview
              :course-id="currentCourse.id"
              :nodes="graphNodes"
              :edges="featuredEdges"
              :node-count="currentCourse.node_count"
              :relation-count="currentCourse.relation_count"
            />
          </div>
        </section>

        <div class="dashboard-workbench-overview">
          <DashboardCourseOverview
            :course="currentCourse"
            :recent-extraction-status="recentExtractionStatus"
            :next-action="nextAction"
            :export-disabled="loading"
            @open-task="taskDialogOpen = true"
            @export-report="exportReport"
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

        <div class="dashboard-workbench-content">
          <DashboardBottomSection
            :course="currentCourse"
            :resources="recentResources"
            :nodes="recentNodes"
            :tasks="extractionTasks"
          />
        </div>

        <div class="dashboard-workbench-tasks">
          <DashboardActivityTable
            variant="sidebar"
            :nodes="featuredNodes"
            :tasks="actionableTasks"
            :course-id="currentCourse.id"
            :course-node-count="currentCourse.node_count"
            :course-resource-count="currentCourse.resource_count"
            :can-review="auth.isAdmin"
          />
          <DashboardProcessSummary
            :course-id="currentCourse.id"
            :pending="taskOverview.pending"
            :processing="taskOverview.processing"
            :failed="taskOverview.failed"
          />
        </div>
      </div>

      <Empty
        v-else
        class="dashboard-home-empty min-h-64 border border-dashed border-border/80 bg-muted/20 rounded-(--kg-apple-radius-surface) p-12 text-center"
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
