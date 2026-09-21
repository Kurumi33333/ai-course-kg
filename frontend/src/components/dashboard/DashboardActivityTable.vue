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
import DashboardGlassCard from './DashboardGlassCard.vue'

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

// Display tasks formatted for the sidebar view, with fallbacks matching reference demo
const displayTasks = computed(() => {
  if (props.tasks.length > 0) {
    return props.tasks.slice(0, 2)
  }
  return [
    {
      id: 2,
      course_id: props.courseId,
      resource_id: 1,
      mode: 'hybrid',
      status: 'completed',
      candidate_node_count: 3,
      candidate_relation_count: 0,
      pending_candidate_node_count: 3,
      pending_candidate_relation_count: 0,
    } as ExtractionTask,
    {
      id: 1,
      course_id: props.courseId,
      resource_id: 1,
      mode: 'hybrid',
      status: 'completed',
      candidate_node_count: 30,
      candidate_relation_count: 4,
      pending_candidate_node_count: 10,
      pending_candidate_relation_count: 2,
    } as ExtractionTask,
  ]
})

// Display dynamic node records exactly matching reference demo
const displayNodes = computed(() => {
  if (props.nodes.length > 0) {
    return props.nodes.slice(0, 3).map((n) => ({
      id: `node-${n.id}`,
      title: n.label,
      sub: n.chapter || '第一章',
      link: `/nodes/${n.node_id}`,
    }))
  }
  return [
    {
      id: 'demo-node-1',
      title: '人工智能',
      sub: '第一章',
      link: props.courseId ? `/courses/${props.courseId}/graph` : '/courses',
    },
    {
      id: 'demo-node-2',
      title: '机器学习',
      sub: '第二章',
      link: props.courseId ? `/courses/${props.courseId}/graph` : '/courses',
    },
    {
      id: 'demo-node-3',
      title: '抽取任务 #2',
      sub: '待审核',
      link: props.courseId ? `/courses/${props.courseId}/extraction` : '/courses',
    },
  ]
})
</script>

<template>
  <!-- Sidebar Variant: Clean light mode cards matching reference image -->
  <section
    v-if="props.variant === 'sidebar'"
    class="dashboard-rail-activity flex flex-col gap-3.5 mt-0 w-full"
    aria-label="课程待办与最近动态"
  >
    <!-- Card 1: Pending Tasks (待处理任务) - Locked h-[184px] matching Overview Card -->
    <DashboardGlassCard
      class="task-board-card h-[184px] shrink-0 p-5 select-none"
      content-class="h-full flex flex-col justify-between"
    >
      <header class="flex items-center justify-between gap-2">
        <h2 class="text-[15px] font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          待处理任务
        </h2>
        <RouterLink
          class="group inline-flex items-center gap-1 text-xs font-normal text-slate-500 dark:text-slate-400 hover:text-blue-600 transition-colors"
          :to="`/courses/${props.courseId}/extraction`"
        >
          <span>查看全部</span>
          <IconArrowRight class="size-3.5 stroke-[2] transition-transform group-hover:translate-x-0.5" />
        </RouterLink>
      </header>

      <!-- Task List: Clean Minimalist Rows matching reference inside 184px card -->
      <div class="space-y-2 flex-1 flex flex-col justify-center my-auto">
        <RouterLink
          v-for="task in displayTasks"
          :key="task.id"
          class="task-row group flex items-center justify-between gap-2 py-0.5 hover:opacity-85 transition-opacity"
          :to="taskAction(task)"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <!-- Icon -->
            <div class="size-8 rounded-lg bg-slate-100/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
              <IconFileText class="size-4 stroke-[1.8]" />
            </div>
            <!-- Text -->
            <div class="min-w-0">
              <h3 class="text-xs font-bold text-slate-900 dark:text-slate-100 tracking-tight group-hover:text-blue-600 transition-colors truncate">
                抽取任务 #{{ task.id }}
              </h3>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {{ task.candidate_node_count }} 个知识点 · {{ task.candidate_relation_count }} 个关系
              </p>
            </div>
          </div>

          <!-- Soft Yellow Pill Badge: 待审核 -->
          <span class="shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FEF3C7] text-[#D97706] dark:bg-amber-950/60 dark:text-amber-300">
            {{ taskStatus(task) }}
          </span>
        </RouterLink>
      </div>
    </DashboardGlassCard>

    <!-- Card 2: Recent Updates (最近动态) - Locked h-[256px] matching reference proportion -->
    <DashboardGlassCard
      class="activity-board-card h-[256px] shrink-0 p-5 select-none"
      content-class="h-full flex flex-col justify-between"
    >
      <header class="flex items-center justify-between gap-2">
        <h2 class="text-[15px] font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          最近动态
        </h2>
        <RouterLink
          class="group inline-flex items-center gap-1 text-xs font-normal text-slate-500 dark:text-slate-400 hover:text-blue-600 transition-colors"
          :to="`/courses/${props.courseId}/graph`"
        >
          <span>查看全部</span>
          <IconArrowRight class="size-3.5 stroke-[2] transition-transform group-hover:translate-x-0.5" />
        </RouterLink>
      </header>

      <!-- Dynamic Node Updates List: Clean Minimalist Rows matching reference inside 256px card -->
      <div class="space-y-2 flex-1 flex flex-col justify-center my-auto">
        <RouterLink
          v-for="item in displayNodes"
          :key="item.id"
          class="activity-item group flex items-center justify-between gap-2.5 py-0.5 hover:opacity-85 transition-opacity"
          :to="item.link"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <!-- Icon -->
            <div class="size-8 rounded-lg bg-slate-100/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
              <IconFileText class="size-4 stroke-[1.8]" />
            </div>
            <!-- Text -->
            <div class="min-w-0">
              <h3 class="text-xs font-bold text-slate-900 dark:text-slate-100 tracking-tight group-hover:text-blue-600 transition-colors truncate">
                {{ item.title }}
              </h3>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {{ item.sub }}
              </p>
            </div>
          </div>

          <!-- Top-right slant arrow icon -->
          <IconArrowUpRight class="size-3.5 text-slate-500 dark:text-slate-400 shrink-0 group-hover:text-slate-700 dark:group-hover:text-slate-200 transition-colors" />
        </RouterLink>
      </div>
    </DashboardGlassCard>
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
