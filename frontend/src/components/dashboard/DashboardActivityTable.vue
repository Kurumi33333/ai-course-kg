<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  IconArrowRight,
  IconArrowUpRight,
  IconFileText,
  IconListDetails,
} from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { resolveDashboardActivityTab, resolveDashboardNodeEmptyState } from '../../lib/dashboardState'
import type { ExtractionTask, GraphNode, Resource } from '../../types'
import { Badge } from '@/components/ui/badge'
import EmptyState from '../primitives/EmptyState.vue'
import StatusBadge from '../primitives/StatusBadge.vue'
import { useListKeyboardNavigation } from '../../composables/useListKeyboardNavigation'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import { useDashboardMotion } from '../../composables/useDashboardMotion'

const props = withDefaults(defineProps<{
  nodes: GraphNode[]
  tasks: ExtractionTask[]
  resources?: Resource[]
  courseId: number
  courseNodeCount: number
  courseResourceCount: number
  canReview: boolean
  pendingCandidateCount?: number
  failedTaskCount?: number
  variant?: 'tabs' | 'sidebar'
}>(), {
  pendingCandidateCount: 0,
  failedTaskCount: 0,
  resources: () => [],
  variant: 'tabs',
})

const router = useRouter()
const { bindScope, hoverArrow } = useDashboardMotion()
const activeTab = ref<'nodes' | 'tasks'>('nodes')
type TaskFilter = 'all' | 'review' | 'processing'
const taskFilter = ref<TaskFilter>('all')

const allLink = computed(() => {
  if (activeTab.value === 'tasks' || props.courseNodeCount === 0) return `/courses/${props.courseId}/extraction`
  return `/courses/${props.courseId}/graph`
})
const allLabel = computed(() => {
  if (activeTab.value === 'tasks' || props.courseNodeCount === 0) return '查看全部任务'
  return '打开完整图谱'
})
const taskListHref = computed(() => (
  props.canReview && props.pendingCandidateCount > 0
    ? `/courses/${props.courseId}/review`
    : `/courses/${props.courseId}/extraction`
))
const taskListLabel = computed(() => (
  props.canReview && props.pendingCandidateCount > 0 ? '去审核' : '查看全部'
))

const nodeEmptyState = computed(() => resolveDashboardNodeEmptyState(props.courseNodeCount))
const nodeEmptyTitle = computed(() => nodeEmptyState.value.title)
const nodeEmptyDescription = computed(() => nodeEmptyState.value.description)
const nodeEmptyAction = computed(() => nodeEmptyState.value.action)
const isFreshCourse = computed(() => (
  props.courseResourceCount === 0
  && props.courseNodeCount === 0
  && props.nodes.length === 0
  && props.tasks.length === 0
))
const hasResourcesWithoutKnowledge = computed(() => props.courseResourceCount > 0 && props.courseNodeCount === 0)
const displayedNodeEmptyTitle = computed(() => isFreshCourse.value
  ? '课程动态从第一份资料开始'
  : hasResourcesWithoutKnowledge.value
    ? '等待第一个正式知识点'
  : nodeEmptyTitle.value)
const displayedNodeEmptyDescription = computed(() => isFreshCourse.value
  ? '上传 PDF、DOCX 或 TXT 后，这里会显示知识点、任务与审核进度。'
  : hasResourcesWithoutKnowledge.value
    ? '使用已有课程资料识别知识点；人工审核通过后，知识点会显示在这里。'
  : nodeEmptyDescription.value)
const displayedNodeEmptyAction = computed(() => hasResourcesWithoutKnowledge.value
  ? '查看识别任务'
  : nodeEmptyAction.value)
const nodeEmptyLink = computed(() => props.courseNodeCount > 0
  ? `/courses/${props.courseId}/graph`
  : props.courseResourceCount > 0
    ? `/courses/${props.courseId}/extraction`
    : `/courses/${props.courseId}/resources`)

const taskFilterCounts = computed(() => ({
  all: props.tasks.length,
  review: props.tasks.filter(hasPendingReview).length,
  processing: props.tasks.filter(isProcessingTask).length,
}))
const filteredTasks = computed(() => {
  if (taskFilter.value === 'review') return props.tasks.filter(hasPendingReview)
  if (taskFilter.value === 'processing') return props.tasks.filter(isProcessingTask)
  return props.tasks
})
const taskSignals = computed(() => [
  ...(props.pendingCandidateCount > 0
    ? [{ key: 'review', label: '待审核候选', count: props.pendingCandidateCount, tone: 'warning' as const }]
    : []),
  ...(props.failedTaskCount > 0
    ? [{ key: 'failed', label: '失败任务', count: props.failedTaskCount, tone: 'danger' as const }]
    : []),
])

const activeItems = computed(() => activeTab.value === 'nodes' ? props.nodes : filteredTasks.value)
const { selectedIndex, reset } = useListKeyboardNavigation({
  itemCount: computed(() => activeItems.value.length),
  enabled: computed(() => activeItems.value.length > 0),
  onOpen(index) {
    const item = activeItems.value[index]
    if (!item) return
    go(activeTab.value === 'nodes' ? `/nodes/${(item as GraphNode).node_id}` : taskAction(item as ExtractionTask))
  },
})

watch(
  () => [props.tasks.length, props.nodes.length],
  ([taskCount, nodeCount]) => {
    activeTab.value = resolveDashboardActivityTab(taskCount, nodeCount)
  },
  { immediate: true },
)
watch(activeTab, () => reset())
watch(taskFilter, () => reset())
watch(() => props.tasks.length, (taskCount) => {
  if (taskCount < 2) taskFilter.value = 'all'
})

function go(path: string) {
  void router.push(path)
}

function taskStatus(task: ExtractionTask) {
  if (task.status === 'failed' && hasPendingReview(task)) return '失败 · 待审核'
  if (task.status === 'failed') return '失败'
  if (hasPendingReview(task)) return '待审核'
  if (task.status === 'running') return '识别中'
  if (task.status === 'completed') return '已完成'
  return '排队中'
}

function hasPendingReview(task: ExtractionTask) {
  return Boolean(task.pending_candidate_node_count || task.pending_candidate_relation_count)
}

function isProcessingTask(task: ExtractionTask) {
  return !hasPendingReview(task) && (task.status === 'pending' || task.status === 'running')
}

function taskAction(task: ExtractionTask) {
  if (
    props.canReview
    && hasPendingReview(task)
  ) {
    return `/courses/${task.course_id}/review/${task.id}`
  }
  return `/courses/${task.course_id}/extraction`
}

function taskSource(task: ExtractionTask) {
  return props.resources.find((resource) => resource.id === task.resource_id)?.original_filename
    || `课程资料 #${task.resource_id}`
}

function formatTaskDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date)
}

</script>

<template>
  <!-- Compact task board, reused in the dashboard's primary column. -->
  <section
    v-if="props.variant === 'sidebar'"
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
            <IconListDetails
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
          <IconArrowRight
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
            :aria-label="`全部 ${taskFilterCounts.all} 项`"
          >
            <span>全部</span><span
              class="task-board-filter__count"
              aria-hidden="true"
            >{{ taskFilterCounts.all }}</span>
          </TabsTrigger>
          <TabsTrigger
            value="review"
            class="task-board-filter"
            :aria-label="`待审核 ${taskFilterCounts.review} 项`"
          >
            <span>待审核</span><span
              class="task-board-filter__count"
              aria-hidden="true"
            >{{ taskFilterCounts.review }}</span>
          </TabsTrigger>
          <TabsTrigger
            value="processing"
            class="task-board-filter"
            :aria-label="`处理中 ${taskFilterCounts.processing} 项`"
          >
            <span>处理中</span><span
              class="task-board-filter__count"
              aria-hidden="true"
            >{{ taskFilterCounts.processing }}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <!-- Task List -->
      <div
        v-if="filteredTasks.length"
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
          <RouterLink
            v-for="task in filteredTasks"
            :key="task.id"
            role="row"
            class="task-row"
            :title="taskSource(task)"
            :to="taskAction(task)"
          >
            <span
              role="cell"
              class="task-row-main"
            >
              <span class="dashboard-row-icon task-board-row-icon">
                <IconFileText class="size-3.5 stroke-[1.8]" />
              </span>
              <span class="task-row-copy">
                <span class="task-row-title">抽取任务 #{{ task.id }}</span>
                <span class="task-row-meta">
                  {{ task.candidate_node_count }} 个知识点 · {{ task.candidate_relation_count }} 条关系
                </span>
              </span>
            </span>
            <span
              role="cell"
              class="task-row-source"
              :title="taskSource(task)"
            >{{ taskSource(task) }}</span>
            <time
              v-if="task.created_at"
              role="cell"
              class="task-row-time"
              :datetime="task.created_at"
            >{{ formatTaskDate(task.created_at) }}</time>
            <span
              v-else
              role="cell"
              class="task-row-time"
            >—</span>
            <span
              role="cell"
              class="task-board-status shrink-0 inline-flex items-center px-2 py-0.5 rounded-full font-medium"
            >
              {{ taskStatus(task) }}
            </span>
          </RouterLink>
        </div>
      </div>
      <p
        v-else-if="props.tasks.length"
        class="mt-2.5 text-xs text-muted-foreground"
        role="status"
      >
        当前筛选下暂无任务。
      </p>
      <p
        v-else
        class="mt-2.5 text-xs text-muted-foreground"
        role="status"
      >
        {{ props.courseResourceCount > 0 ? '暂无待处理任务，可在最近工作中查看历史记录。' : '上传课程资料后，识别任务会显示在这里。' }}
      </p>
    </AppMaterialCard>
  </section>

  <!-- Non-sidebar (tabs) Variant: Used for full page tab views & specs -->
  <section
    v-else
    class="workspace-activity"
    aria-label="课程动态与知识库"
  >
    <Tabs v-model="activeTab">
      <div class="workspace-toolbar">
        <TabsList>
          <TabsTrigger
            value="nodes"
            :aria-label="`知识点概览 ${props.courseNodeCount}`"
          >
            知识点 <Badge variant="secondary">
              {{ props.courseNodeCount }}
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="tasks"
            :aria-label="`待处理任务 ${props.tasks.length}`"
          >
            待处理任务 <Badge variant="secondary">
              {{ props.tasks.length }}
            </Badge>
          </TabsTrigger>
        </TabsList>
        <Button
          v-if="!isFreshCourse"
          variant="ghost"
          size="sm"
          @click="go(allLink)"
        >
          {{ allLabel }}<IconArrowUpRight data-icon="inline-end" />
        </Button>
      </div>
      <TabsContent value="nodes">
        <Table
          v-if="props.nodes.length"
          class="workspace-data-table"
        >
          <TableHeader>
            <TableRow>
              <TableHead>知识点</TableHead>
              <TableHead>所属章节</TableHead>
              <TableHead>类型</TableHead>
              <TableHead class="text-right">
                操作
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="(node, index) in props.nodes"
              :key="node.id"
              :aria-selected="selectedIndex === index"
              :data-keyboard-selected="selectedIndex === index ? 'true' : undefined"
              :tabindex="selectedIndex === index ? 0 : -1"
              :class="selectedIndex === index ? 'bg-muted/70' : undefined"
            >
              <TableCell>
                <RouterLink
                  class="workspace-text-link"
                  :to="`/nodes/${node.node_id}`"
                >
                  {{ node.label }}
                </RouterLink>
              </TableCell>
              <TableCell>{{ node.chapter || '未分章' }}</TableCell>
              <TableCell>
                <Badge variant="secondary">
                  {{ node.type }}
                </Badge>
              </TableCell>
              <TableCell class="text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  @click="go(`/nodes/${node.node_id}`)"
                >
                  详情<IconArrowUpRight data-icon="inline-end" />
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <EmptyState
          v-else
          icon="graph"
          :title="displayedNodeEmptyTitle"
          :description="displayedNodeEmptyDescription"
        >
          <Button
            v-if="!isFreshCourse"
            as-child
            variant="outline"
            size="sm"
          >
            <RouterLink :to="nodeEmptyLink">
              {{ displayedNodeEmptyAction }}
            </RouterLink>
          </Button>
        </EmptyState>
      </TabsContent>
      <TabsContent value="tasks">
        <Table
          v-if="props.tasks.length"
          class="workspace-data-table"
        >
          <TableHeader>
            <TableRow>
              <TableHead>任务</TableHead>
              <TableHead>模式</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>待确认内容</TableHead>
              <TableHead class="text-right">
                操作
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="(task, index) in props.tasks"
              :key="task.id"
              :aria-selected="selectedIndex === index"
              :data-keyboard-selected="selectedIndex === index ? 'true' : undefined"
              :tabindex="selectedIndex === index ? 0 : -1"
              :class="selectedIndex === index ? 'bg-muted/70' : undefined"
            >
              <TableCell>识别任务 #{{ task.id }}</TableCell>
              <TableCell>{{ task.mode }}</TableCell>
              <TableCell>
                <StatusBadge
                  :value="taskStatus(task)"
                  :tone="taskStatus(task) === '待审核' ? 'warning' : task.status === 'failed' ? 'danger' : task.status === 'running' ? 'info' : 'muted'"
                />
              </TableCell>
              <TableCell>{{ task.candidate_node_count }} 个知识点 · {{ task.candidate_relation_count }} 个关系</TableCell>
              <TableCell class="text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="查看识别任务"
                  @click="go(taskAction(task))"
                >
                  {{ props.canReview && hasPendingReview(task) ? '进入审核' : '查看任务' }}<IconArrowUpRight data-icon="inline-end" />
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <EmptyState
          v-else
          icon="extraction"
          title="暂无待处理识别任务"
          description="开始识别后，任务进度和待确认内容会显示在这里。"
        >
          <Button
            as-child
            variant="outline"
            size="sm"
          >
            <RouterLink :to="`/courses/${props.courseId}/resources`">
              查看课程资源
            </RouterLink>
          </Button>
        </EmptyState>
      </TabsContent>
    </Tabs>
  </section>
</template>

<style scoped>
.task-board-status {
  color: var(--dashboard-home-warning);
  background: color-mix(in srgb, var(--dashboard-home-warning) 14%, transparent);
}

</style>
