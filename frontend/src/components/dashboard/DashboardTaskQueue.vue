<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { AnimatePresence, Motion } from 'motion-v'
import {
  ArrowRight,
  FileText,
  List,
} from '@/components/icons/lucide-motion-adapter'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ExtractionTask, Resource } from '../../types'
import { extractionTaskStatusValues } from '../../types/extraction'
import {
  extractionTaskReviewStatusLabel,
  hasPendingReviewCandidates,
} from '../../domain/extractionTaskModel'
import { groupDashboardTasks } from '../../domain/dashboardModel'
import type { DashboardTaskFilter } from '../../domain/dashboardModel'
import {
  createResourceNameIndex,
  extractionTaskResourceName,
} from '../../domain/resourceModel'
import { useListKeyboardNavigation } from '../../composables/useListKeyboardNavigation'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import StatusBadge from '../primitives/StatusBadge.vue'
import { useDashboardMotion } from '../../composables/useDashboardMotion'
import { formatShortDateTime } from '../../lib/dateFormat'
import { courseRoutes } from '@/lib/routes'
import { motionTokens } from '../../design/motion'
import { useReducedMotion } from '../../design/useReducedMotion'

const props = withDefaults(defineProps<{
  tasks: ExtractionTask[]
  resources?: Resource[]
  courseId: number
  courseResourceCount: number
  canReview: boolean
  pendingCandidateCount?: number
  failedTaskCount?: number
}>(), {
  pendingCandidateCount: 0,
  failedTaskCount: 0,
  resources: () => [],
})

const router = useRouter()
const reducedMotion = useReducedMotion()
const { bindScope, hoverArrow } = useDashboardMotion()
const taskFilter = ref<DashboardTaskFilter>('all')
const resourceNamesById = computed(() => createResourceNameIndex(props.resources))

const taskListHref = computed(() => (
  props.canReview && props.pendingCandidateCount > 0
    ? courseRoutes.review(props.courseId)
    : courseRoutes.extraction(props.courseId)
))
const taskListLabel = computed(() => (
  props.canReview && props.pendingCandidateCount > 0 ? '去审核' : '查看全部'
))

const taskGroups = computed(() => groupDashboardTasks(props.tasks))
const filteredTasks = computed(() => taskGroups.value[taskFilter.value])
const taskRowTransition = computed(() => reducedMotion.value
  ? { duration: 0 }
  : { duration: motionTokens.duration.quick, ease: motionTokens.easing.out })
const taskSignals = computed(() => [
  ...(props.pendingCandidateCount > 0
    ? [{ key: 'review', label: '待审核候选', count: props.pendingCandidateCount, tone: 'warning' as const }]
    : []),
  ...(props.failedTaskCount > 0
    ? [{ key: extractionTaskStatusValues.failed, label: '失败任务', count: props.failedTaskCount, tone: 'danger' as const }]
    : []),
])

const { reset } = useListKeyboardNavigation({
  itemCount: computed(() => filteredTasks.value.length),
  enabled: computed(() => filteredTasks.value.length > 0),
  onOpen(index) {
    const item = filteredTasks.value[index]
    if (!item) return
    void router.push(taskAction(item))
  },
})

watch(taskFilter, () => reset())
watch(() => props.tasks.length, (taskCount) => {
  if (taskCount < 2) taskFilter.value = 'all'
})

function taskStatus(task: ExtractionTask) {
  return extractionTaskReviewStatusLabel(task, '识别中')
}

function taskAction(task: ExtractionTask) {
  if (
    props.canReview
    && hasPendingReviewCandidates(task)
  ) {
    return courseRoutes.review(task.course_id, task.id)
  }
  return courseRoutes.extraction(task.course_id)
}

function taskSource(task: ExtractionTask) {
  return extractionTaskResourceName(task, resourceNamesById.value)
}

</script>

<template>
  <!-- Compact task board, reused in the dashboard's primary column. -->
  <section
    :ref="bindScope"
    class="dashboard-rail-activity flex flex-col gap-3 mt-0 w-full"
    aria-label="课程待办"
  >
    <!-- Actionable extraction tasks and unresolved states. -->
    <AppMaterialCard
      class="task-board-card shrink-0 p-4 select-none"
      content-class="flex flex-col min-h-0"
    >
      <header class="task-board-header">
        <div class="task-board-heading">
          <h2 class="dashboard-section-title text-[14px] font-bold text-foreground tracking-tight">
            <List
              class="dashboard-section-title-icon"
              aria-hidden="true"
            />
            待处理任务
          </h2>
          <span
            class="task-board-count"
            :aria-label="`${props.tasks.length} 项任务`"
          >{{ props.tasks.length }}</span>
        </div>
        <RouterLink
          class="dashboard-action-link inline-flex items-center gap-0.5 text-xs font-normal text-muted-foreground"
          :to="taskListHref"
          @pointerenter="hoverArrow($event, true)"
          @pointerleave="hoverArrow($event, false)"
        >
          <span>{{ taskListLabel }}</span>
          <ArrowRight
            data-motion-arrow
            class="size-3.5 stroke-[2]"
          />
        </RouterLink>
      </header>

      <div
        v-if="taskSignals.length"
        class="dashboard-task-signals"
        role="group"
        aria-label="需要处理的状态"
      >
        <StatusBadge
          v-for="signal in taskSignals"
          :key="signal.key"
          :value="`${signal.label} ${signal.count}`"
          :tone="signal.tone"
        />
      </div>

      <p
        v-if="props.tasks.length"
        class="task-board-guidance mt-2 text-xs text-muted-foreground"
      >
        抽取结果需人工审核，确认后才进入图谱。
      </p>

      <Tabs
        v-if="props.tasks.length >= 2"
        v-model="taskFilter"
        class="mt-2"
      >
        <TabsList
          class="w-full"
          data-dashboard-task-filters
          aria-label="按状态筛选任务"
        >
          <TabsTrigger
            value="all"
            class="task-board-filter"
            :aria-label="`全部 ${taskGroups.all.length} 项`"
          >
            <span>全部</span><span
              class="task-board-filter__count"
              aria-hidden="true"
            >{{ taskGroups.all.length }}</span>
          </TabsTrigger>
          <TabsTrigger
            value="review"
            class="task-board-filter"
            :aria-label="`待审核 ${taskGroups.review.length} 项`"
          >
            <span>待审核</span><span
              class="task-board-filter__count"
              aria-hidden="true"
            >{{ taskGroups.review.length }}</span>
          </TabsTrigger>
          <TabsTrigger
            value="processing"
            class="task-board-filter"
            :aria-label="`处理中 ${taskGroups.processing.length} 项`"
          >
            <span>处理中</span><span
              class="task-board-filter__count"
              aria-hidden="true"
            >{{ taskGroups.processing.length }}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <!-- Task List -->
      <div
        v-if="props.tasks.length"
        role="table"
        class="task-board-list min-h-0 overflow-y-auto"
        aria-label="待处理抽取任务"
      >
        <div role="rowgroup">
          <div
            role="row"
            class="task-board-table-head"
          >
            <span role="columnheader">任务内容</span>
            <span
              role="columnheader"
              class="task-board-source-heading"
            >来源</span>
            <span
              role="columnheader"
              class="task-board-time-heading"
            >提交时间</span>
            <span role="columnheader">状态</span>
          </div>
        </div>
        <div role="rowgroup">
          <AnimatePresence :initial="false">
            <Motion
              v-for="task in filteredTasks"
              :key="task.id"
              as-child
              role="row"
              class="dashboard-task-row"
              :title="taskSource(task)"
              :initial="reducedMotion ? false : { opacity: 0, y: 6 }"
              :animate="{ opacity: 1, y: 0 }"
              :exit="reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -4 }"
              :layout="reducedMotion ? false : 'position'"
              :transition="taskRowTransition"
            >
              <RouterLink :to="taskAction(task)">
                <span
                  role="cell"
                  class="dashboard-task-row__main"
                >
                  <span class="dashboard-task-row__icon">
                    <FileText class="size-3.5 stroke-[1.8]" />
                  </span>
                  <span class="dashboard-task-row__copy">
                    <span class="dashboard-task-row__title">抽取任务 #{{ task.id }}</span>
                    <span class="dashboard-task-row__meta">
                      {{ task.candidate_node_count }} 个知识点 · {{ task.candidate_relation_count }} 条关系
                    </span>
                  </span>
                </span>
                <span
                  role="cell"
                  class="dashboard-task-row__source"
                  :title="taskSource(task)"
                >{{ taskSource(task) }}</span>
                <time
                  v-if="task.created_at"
                  role="cell"
                  class="dashboard-task-row__time"
                  :datetime="task.created_at"
                >{{ formatShortDateTime(task.created_at) ?? '—' }}</time>
                <span
                  v-else
                  role="cell"
                  class="dashboard-task-row__time"
                >—</span>
                <span
                  role="cell"
                  class="task-board-status shrink-0 inline-flex items-center px-2 py-0.5 rounded-full font-medium"
                >
                  {{ taskStatus(task) }}
                </span>
              </RouterLink>
            </Motion>
          </AnimatePresence>
          <div
            v-if="!filteredTasks.length"
            role="row"
            class="task-board-empty-row"
          >
            <span
              role="cell"
              aria-colspan="4"
            >当前筛选下暂无任务。</span>
          </div>
        </div>
      </div>
      <p
        v-else
        class="mt-2.5 text-xs text-muted-foreground"
        role="status"
      >
        {{ props.courseResourceCount > 0 ? '暂无待处理任务，可在最近工作中查看历史记录。' : '上传课程资料后，识别任务会显示在这里。' }}
      </p>
    </AppMaterialCard>
  </section>
</template>
