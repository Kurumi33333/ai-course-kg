<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  IconArrowRight,
  IconArrowUpRight,
  IconFileText,
} from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { resolveDashboardActivityTab, resolveDashboardNodeEmptyState } from '../../lib/dashboardState'
import type { ExtractionTask, GraphNode } from '../../types'
import { Badge } from '@/components/ui/badge'
import EmptyState from '../primitives/EmptyState.vue'
import StatusBadge from '../primitives/StatusBadge.vue'
import { useListKeyboardNavigation } from '../../composables/useListKeyboardNavigation'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import { useDashboardMotion } from '../../composables/useDashboardMotion'

const props = withDefaults(defineProps<{
  nodes: GraphNode[]
  tasks: ExtractionTask[]
  courseId: number
  courseNodeCount: number
  courseResourceCount: number
  canReview: boolean
  variant?: 'tabs' | 'sidebar'
}>(), {
  variant: 'tabs',
})

const router = useRouter()
const { bindScope, hoverArrow } = useDashboardMotion()
const activeTab = ref<'nodes' | 'tasks'>('nodes')

const allLink = computed(() => {
  if (activeTab.value === 'tasks' || props.courseNodeCount === 0) return `/courses/${props.courseId}/extraction`
  return `/courses/${props.courseId}/graph`
})
const allLabel = computed(() => {
  if (activeTab.value === 'tasks' || props.courseNodeCount === 0) return '查看全部任务'
  return '打开完整图谱'
})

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
    ? '从现有资源发起抽取，并完成候选审核后，知识点会显示在这里。'
  : nodeEmptyDescription.value)
const displayedNodeEmptyAction = computed(() => hasResourcesWithoutKnowledge.value
  ? '查看抽取任务'
  : nodeEmptyAction.value)
const nodeEmptyLink = computed(() => props.courseNodeCount > 0
  ? `/courses/${props.courseId}/graph`
  : props.courseResourceCount > 0
    ? `/courses/${props.courseId}/extraction`
    : `/courses/${props.courseId}/resources`)

const activeItems = computed(() => activeTab.value === 'nodes' ? props.nodes : props.tasks)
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

function go(path: string) {
  void router.push(path)
}

function taskStatus(task: ExtractionTask) {
  if (task.pending_candidate_node_count || task.pending_candidate_relation_count) return '待审核'
  if (task.status === 'running') return '抽取中'
  if (task.status === 'failed') return '失败'
  if (task.status === 'completed') return '已完成'
  return '排队中'
}

function taskAction(task: ExtractionTask) {
  if (
    props.canReview
    && task.status === 'completed'
    && (task.pending_candidate_node_count || task.pending_candidate_relation_count)
  ) {
    return `/courses/${task.course_id}/review/${task.id}`
  }
  return `/courses/${task.course_id}/extraction`
}

</script>

<template>
  <!-- Sidebar Variant: Clean light mode cards matching reference image -->
  <section
    v-if="props.variant === 'sidebar'"
    :ref="bindScope"
    class="dashboard-rail-activity flex flex-col gap-3 mt-0 w-full"
    aria-label="课程待办"
  >
    <!-- Card 1: Pending Tasks (待处理任务) -->
    <AppMaterialCard
      class="task-board-card shrink-0 p-4 select-none"
      content-class="flex flex-col min-h-0"
      paper-tone="task"
    >
      <header class="flex items-center justify-between gap-2 px-3 pb-2 border-b border-border">
        <h2 class="text-[14px] font-bold text-foreground tracking-tight">
          待处理任务
        </h2>
        <RouterLink
          class="dashboard-action-link inline-flex items-center gap-0.5 text-xs font-normal text-muted-foreground"
          :to="`/courses/${props.courseId}/extraction`"
          @pointerenter="hoverArrow($event, true)"
          @pointerleave="hoverArrow($event, false)"
        >
          <span>查看全部</span>
          <IconArrowRight
            data-motion-arrow
            class="size-3.5 stroke-[2]"
          />
        </RouterLink>
      </header>

      <!-- Task List -->
      <div
        v-if="props.tasks.length"
        class="task-board-list space-y-1.5 mt-2.5 min-h-0 overflow-y-auto pr-1"
        aria-label="待处理任务列表"
      >
        <RouterLink
          v-for="task in props.tasks"
          :key="task.id"
          class="task-row flex items-center justify-between gap-2 p-1.5 rounded-lg"
          :to="taskAction(task)"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="task-board-row-icon size-7 rounded-lg flex items-center justify-center shrink-0">
              <IconFileText class="size-3.5 stroke-[1.8]" />
            </div>
            <div class="min-w-0">
              <h3 class="text-xs font-bold text-foreground tracking-tight truncate">
                抽取任务 #{{ task.id }}
              </h3>
              <p class="text-[11px] text-muted-foreground truncate">
                {{ task.candidate_node_count }} 知识点 · {{ task.candidate_relation_count }} 关系
              </p>
            </div>
          </div>
          <span class="task-board-status shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium">
            {{ taskStatus(task) }}
          </span>
        </RouterLink>
      </div>
      <div
        v-else
        class="task-board-empty"
      >
        <div
          class="task-board-empty__icon"
          aria-hidden="true"
        >
          <IconFileText class="size-4 stroke-[1.8]" />
        </div>
        <p class="task-board-empty__title">
          暂无待处理任务
        </p>
        <p class="task-board-empty__description">
          {{ props.courseResourceCount > 0 ? '已有课程资料，可以从抽取任务继续。' : '上传第一份课程资料后，即可发起抽取。' }}
        </p>
        <RouterLink
          class="task-board-empty__link"
          :to="`/courses/${props.courseId}/${props.courseResourceCount > 0 ? 'extraction' : 'resources'}`"
        >
          {{ props.courseResourceCount > 0 ? '查看抽取任务' : '上传课程资料' }}
          <IconArrowRight class="size-3.5" />
        </RouterLink>
      </div>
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
              <TableHead>候选内容</TableHead>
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
              <TableCell>抽取任务 #{{ task.id }}</TableCell>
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
                  aria-label="查看抽取任务"
                  @click="go(taskAction(task))"
                >
                  {{ props.canReview && taskStatus(task) === '待审核' ? '进入审核' : '查看任务' }}<IconArrowUpRight data-icon="inline-end" />
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <EmptyState
          v-else
          icon="extraction"
          title="暂无待处理抽取任务"
          description="从课程资源发起抽取后，任务和待审核候选会显示在这里。"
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
.task-board-empty {
  display: flex;
  min-height: 132px;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  padding: 10px 12px 4px;
}

.task-board-row-icon,
.task-board-status {
  color: var(--dashboard-home-warning);
  background: color-mix(in srgb, var(--dashboard-home-warning) 10%, transparent);
}

.task-board-status {
  background: color-mix(in srgb, var(--dashboard-home-warning) 14%, transparent);
}

.task-board-empty__icon {
  display: grid;
  width: 32px;
  height: 32px;
  margin-bottom: 8px;
  place-items: center;
  border: 1px solid var(--dashboard-paper-edge);
  border-radius: var(--kg-apple-radius-control);
  background: var(--dashboard-paper-note);
  color: var(--dashboard-home-accent);
}

.task-board-empty__title {
  color: var(--dashboard-home-foreground);
  font-size: var(--type-body-sm);
  font-weight: var(--swiss-weight-semibold);
}

.task-board-empty__description {
  margin-top: 4px;
  color: var(--dashboard-home-muted);
  font-size: var(--type-caption);
  line-height: 1.45;
}

.task-board-empty__link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 10px;
  color: var(--dashboard-home-accent);
  font-size: var(--type-caption);
  font-weight: var(--swiss-weight-medium);
}

.task-board-empty__link:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 3px;
}
</style>
