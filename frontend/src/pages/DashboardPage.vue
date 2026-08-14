<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { IconFileDescription } from '@tabler/icons-vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import AppLayout from '../components/layout/AppLayout.vue'
import DashboardActivityTable from '../components/dashboard/DashboardActivityTable.vue'
import DashboardCourseOverview from '../components/dashboard/DashboardCourseOverview.vue'
import DashboardSectionCards from '../components/dashboard/DashboardSectionCards.vue'
import DashboardSkeleton from '../components/dashboard/DashboardSkeleton.vue'
import DashboardTaskDialog from '../components/dashboard/DashboardTaskDialog.vue'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import { extractionApi, graphApi, reviewApi } from '../api'
import { errorText } from '../api/client'
import { exportDashboardReport } from '../lib/dashboardReport'
import { resolveDashboardNextAction } from '../lib/dashboardState'
import { uiConfig } from '../design/tokens'
import { vSmoothCorner } from '../directives/smoothCorner'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import type { DashboardMetricItem, DashboardNextAction, ExtractionTask, GraphNode, ReviewSummary } from '../types'

const auth = useAuthStore()
const courseStore = useCourseStore()
const router = useRouter()
const loading = ref(true)
const error = ref('')
const featuredNodes = ref<GraphNode[]>([])
const extractionTasks = ref<ExtractionTask[]>([])
const reviewSummary = ref<ReviewSummary | null>(null)
const taskDialogOpen = ref(false)

const currentCourse = computed(() => courseStore.currentCourse)
const actionableTasks = computed(() => extractionTasks.value
  .filter((task) => (
    task.status === 'pending'
    || task.status === 'running'
    || Boolean(task.pending_candidate_node_count || task.pending_candidate_relation_count)
  ))
  .slice(0, uiConfig.dashboardTaskLimit))
const pendingCandidateCount = computed(() => extractionTasks.value.reduce(
  (sum, task) => sum + (task.pending_candidate_node_count || 0) + (task.pending_candidate_relation_count || 0),
  0,
))
const dashboardPendingCandidateCount = computed(() => (
  auth.isAdmin && reviewSummary.value ? reviewSummary.value.counts.pending : pendingCandidateCount.value
))
const latestTask = computed(() => extractionTasks.value[0])

const recentExtractionStatus = computed(() => {
  const task = latestTask.value
  if (!task) return '暂无记录'
  if (task.pending_candidate_node_count || task.pending_candidate_relation_count) return '待审核'
  if (task.status === 'running') return '抽取中'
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
  {
    icon: 'userCheck',
    label: '待审核',
    value: dashboardPendingCandidateCount.value,
    note: dashboardPendingCandidateCount.value > 0 ? '需要处理' : '暂无候选',
    tone: dashboardPendingCandidateCount.value > 0 ? 'warning' : 'success',
  },
])

async function load() {
  loading.value = true
  error.value = ''
  reviewSummary.value = null
  try {
    await courseStore.loadAllCourses()
    const course = courseStore.currentCourse
    if (!course) {
      featuredNodes.value = []
      extractionTasks.value = []
      reviewSummary.value = null
      return
    }

    const [graph, taskPage, summary] = await Promise.all([
      graphApi.graph(course.id),
      extractionApi.list(course.id, { pageSize: uiConfig.dashboardExtractionPageSize }),
      auth.isAdmin ? reviewApi.summary(course.id) : Promise.resolve(null),
    ])
    featuredNodes.value = graph.nodes.slice(0, uiConfig.dashboardNodeLimit)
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
  <AppLayout>
    <main
      class="dashboard-reference-page"
      data-apple-workbench
    >
      <PageHeader
        title="工作台"
        description="掌握课程建设进度与待处理事项"
      />
      <Alert
        v-if="error"
        class="mb-6"
        variant="destructive"
      >
        <AlertTitle>加载 Dashboard 失败</AlertTitle>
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

      <MotionPage
        v-else
        class="dashboard-entry"
      >
        <div
          v-if="currentCourse"
          class="dashboard-workbench-grid"
        >
          <div
            v-smooth-corner
            class="dashboard-command-center"
          >
            <DashboardCourseOverview
              class="dashboard-workbench-focus"
              :course="currentCourse"
              :pending-candidate-count="dashboardPendingCandidateCount"
              :recent-extraction-status="recentExtractionStatus"
              :next-action="nextAction"
              :export-disabled="loading"
              @open-task="taskDialogOpen = true"
              @export-report="exportReport"
            />
            <DashboardSectionCards
              class="dashboard-workbench-metrics"
              :items="sectionCards"
              :extraction-status="recentExtractionStatus"
            />
          </div>
          <DashboardActivityTable
            class="dashboard-workbench-activity"
            :nodes="featuredNodes"
            :tasks="actionableTasks"
            :course-id="currentCourse.id"
            :course-node-count="currentCourse.node_count"
            :course-resource-count="currentCourse.resource_count"
            :can-review="auth.isAdmin"
          />
        </div>

        <Empty
          v-else
          class="min-h-64 border-0 bg-transparent"
        >
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <IconFileDescription />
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
      </MotionPage>

      <DashboardTaskDialog
        v-if="currentCourse"
        v-model:open="taskDialogOpen"
        :course-id="currentCourse.id"
        @started="handleTaskStarted"
      />
    </main>
  </AppLayout>
</template>
