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
import DashboardSectionCards from '../components/dashboard/DashboardSectionCards.vue'
import DashboardSkeleton from '../components/dashboard/DashboardSkeleton.vue'
import DashboardTaskDialog from '../components/dashboard/DashboardTaskDialog.vue'
import DashboardWelcome from '../components/dashboard/DashboardWelcome.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import { extractionApi, graphApi, reviewApi } from '../api'
import { errorText } from '../api/client'
import { exportDashboardReport } from '../lib/dashboardReport'
import { resolveDashboardNextAction } from '../lib/dashboardState'
import { uiConfig } from '../design/tokens'
import { withMinDelay } from '../lib/utils'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import type { DashboardMetricItem, DashboardNextAction, ExtractionTask, GraphNode, ReviewSummary } from '../types'

const auth = useAuthStore()
const courseStore = useCourseStore()
const router = useRouter()
const loading = ref(!courseStore.currentCourse && courseStore.courses.length === 0)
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
  )))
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
      extractionTasks.value = []
      reviewSummary.value = null
      return
    }

    const fetchPromise = Promise.all([
      graphApi.graph(course.id),
      extractionApi.list(course.id, { pageSize: uiConfig.dashboardExtractionPageSize }),
      auth.isAdmin ? reviewApi.summary(course.id) : Promise.resolve(null),
    ])
    const [graph, taskPage, summary] = loading.value ? await withMinDelay(fetchPromise, 350) : await fetchPromise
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

      <!-- Main Workbench Layout aligned with reference image -->
      <div
        v-else-if="currentCourse"
        class="dashboard-workbench-layout relative isolate grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-7 items-start w-full min-w-0"
      >
        <!-- Left Main Column (flexible 1fr, max-w-[776px], never overflows) -->
        <div class="dashboard-main-column min-w-0 w-full flex flex-col">
          <!-- 1. Hero Welcome Card -->
          <DashboardWelcome
            :username="auth.user?.username && auth.user.username !== 'admin' ? auth.user.username : 'theo'"
            :course-id="currentCourse.id"
            @create-task="taskDialogOpen = true"
          />

          <!-- 2. Process Flow: one focal step with quieter completed/upcoming steps -->
          <DashboardSectionCards
            :course="currentCourse"
            :items="sectionCards"
            :extraction-status="recentExtractionStatus"
            :next-action="nextAction"
            @open-task="taskDialogOpen = true"
          />

          <!-- 3. Open activity stream and philosophy callout -->
          <DashboardBottomSection
            :course="currentCourse"
            :nodes="featuredNodes"
            :tasks="extractionTasks"
          />
        </div>

        <!-- Right Rail Column: overview and pending work stay together -->
        <div class="dashboard-rail-column relative z-10 self-stretch w-[320px] shrink-0 flex flex-col gap-3.5">
          <!-- 4. Data Overview (数据概览) -->
          <DashboardCourseOverview
            :course="currentCourse"
            :pending-candidate-count="dashboardPendingCandidateCount"
            :recent-extraction-status="recentExtractionStatus"
            :next-action="nextAction"
            :export-disabled="loading"
            @open-task="taskDialogOpen = true"
            @export-report="exportReport"
          />

          <!-- 5. Pending Tasks (待处理任务); recent updates are merged below -->
          <DashboardActivityTable
            variant="sidebar"
            :nodes="featuredNodes"
            :tasks="actionableTasks"
            :course-id="currentCourse.id"
            :course-node-count="currentCourse.node_count"
            :course-resource-count="currentCourse.resource_count"
            :can-review="auth.isAdmin"
          />

          <!-- Keep the philosophy copy in the rail's lower visual field, below
               the bounded task list, instead of making it compete with the feed. -->
          <aside
            class="dashboard-quote-callout flex flex-1 flex-col justify-center select-none"
            aria-label="知识哲学寄语"
          >
            <div class="dashboard-quote-callout__content">
              <div
                class="dashboard-quote-callout__mark text-amber-500/80 dark:text-amber-400/60 font-bold leading-none"
                aria-hidden="true"
              >
                “
              </div>
              <p class="dashboard-quote-callout__copy mt-2 text-slate-700 dark:text-slate-200">
                知识不是信息的堆积，<br>
                而是理解世界的方式。
              </p>
              <div class="dashboard-quote-callout__meta mt-4 text-slate-400 dark:text-slate-400">
                构建 · 连接 · 启发
              </div>
            </div>
          </aside>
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

<style scoped>
.dashboard-workbench-layout {
  width: 100%;
}

.dashboard-quote-callout {
  flex: 1 1 auto;
  min-height: var(--dashboard-home-quote-min-height);
  margin-top: 0.25rem;
  padding: var(--dashboard-home-quote-padding-block) 0 var(--dashboard-home-quote-padding-block) var(--dashboard-home-quote-padding-inline);
  font-family: var(--dashboard-home-quote-font-family);
}

.dashboard-quote-callout__content {
  width: 100%;
  padding-bottom: var(--dashboard-home-quote-rule-gap);
  border-bottom: 1px solid var(--dashboard-home-quote-divider);
}

.dashboard-quote-callout__mark {
  font-size: 1.75rem;
  opacity: 0.78;
}

.dashboard-quote-callout__copy {
  max-width: 18ch;
  font-size: var(--dashboard-home-quote-copy-size);
  font-weight: 500;
  line-height: var(--dashboard-home-quote-copy-leading);
  letter-spacing: 0.01em;
}

.dashboard-quote-callout__meta {
  font-size: var(--dashboard-home-quote-meta-size);
  letter-spacing: 0.12em;
}

@media (max-width: 767px) {
  .dashboard-quote-callout {
    flex: initial;
    min-height: 0;
    margin-top: 0;
    padding: 1rem 0;
  }

  .dashboard-quote-callout__copy {
    font-size: 1rem;
  }
}
</style>
