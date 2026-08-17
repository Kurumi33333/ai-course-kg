<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  IconArrowUpRight,
  IconFileDescription,
  IconFolderPlus,
  IconSparkles,
} from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsIndicator, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { resolveDashboardActivityTab, resolveDashboardNodeEmptyState } from '../../lib/dashboardState'
import type { ExtractionTask, GraphNode } from '../../types'
import { vSmoothCorner } from '../../directives/smoothCorner'

const props = defineProps<{
  nodes: GraphNode[]
  tasks: ExtractionTask[]
  courseId: number
  courseNodeCount: number
  courseResourceCount: number
  canReview: boolean
}>()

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

watch(
  () => [props.tasks.length, props.nodes.length],
  ([taskCount, nodeCount]) => {
    activeTab.value = resolveDashboardActivityTab(taskCount, nodeCount)
  },
  { immediate: true },
)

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
  <div
    v-smooth-corner
    class="rounded-2xl border border-border/80 bg-card p-6 shadow-xs"
  >
    <Tabs
      v-model="activeTab"
      class="w-full"
    >
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-4">
        <div>
          <h3
            id="dashboard-activity-title"
            class="text-base font-semibold tracking-tight text-foreground"
          >
            课程动态与知识库
          </h3>
          <p class="text-xs text-muted-foreground mt-0.5">
            实时查看已收录知识实体与 AI 自动化提取任务
          </p>
        </div>

        <div class="flex items-center gap-3">
          <TabsList class="rounded-xl border border-border/60 bg-muted/60 p-1">
            <TabsTrigger
              value="nodes"
              class="rounded-lg text-xs font-medium px-3 py-1.5 gap-1.5"
              :aria-label="`知识点概览 ${props.courseNodeCount}`"
            >
              <span>知识点概览</span>
              <span class="rounded-full bg-background px-1.5 py-0.2 text-[10px] font-mono font-semibold text-muted-foreground shadow-2xs">
                {{ props.courseNodeCount }}
              </span>
            </TabsTrigger>
            <TabsTrigger
              value="tasks"
              class="rounded-lg text-xs font-medium px-3 py-1.5 gap-1.5"
              :aria-label="`待处理任务 ${props.tasks.length}`"
            >
              <span>待处理任务</span>
              <span class="rounded-full bg-background px-1.5 py-0.2 text-[10px] font-mono font-semibold text-muted-foreground shadow-2xs">
                {{ props.tasks.length }}
              </span>
            </TabsTrigger>
            <TabsIndicator as-child>
              <span
                class="dashboard-activity-tab-indicator"
                aria-hidden="true"
              />
            </TabsIndicator>
          </TabsList>

          <Button
            v-if="!isFreshCourse"
            variant="ghost"
            size="sm"
            class="text-xs text-muted-foreground hover:text-foreground hidden sm:inline-flex gap-1"
            @click="go(allLink)"
          >
            <span>{{ allLabel }}</span>
            <IconArrowUpRight class="size-3.5" />
          </Button>
        </div>
      </div>

      <!-- Tab Content: Nodes -->
      <TabsContent
        value="nodes"
        class="mt-4"
      >
        <div
          v-if="props.nodes.length"
          class="rounded-xl border border-border/60 overflow-hidden"
        >
          <Table>
            <TableHeader>
              <TableRow class="bg-muted/30">
                <TableHead class="font-medium text-xs">
                  知识实体
                </TableHead>
                <TableHead class="font-medium text-xs">
                  所属章节
                </TableHead>
                <TableHead class="font-medium text-xs">
                  类型
                </TableHead>
                <TableHead class="font-medium text-xs text-right">
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow
                v-for="node in props.nodes"
                :key="node.id"
                class="hover:bg-muted/40 transition-colors"
              >
                <TableCell class="font-medium text-sm text-foreground flex items-center gap-2">
                  <span class="size-2 rounded-full bg-primary/70 shrink-0" />
                  <span>{{ node.label }}</span>
                </TableCell>
                <TableCell class="text-xs text-muted-foreground">
                  {{ node.chapter || '未分章' }}
                </TableCell>
                <TableCell>
                  <span class="inline-flex items-center rounded-md border border-border/60 bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                    {{ node.type }}
                  </span>
                </TableCell>
                <TableCell class="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    class="h-8 rounded-lg text-xs gap-1 text-muted-foreground hover:text-foreground"
                    @click="go(`/nodes/${node.node_id}`)"
                  >
                    <span>详情</span>
                    <IconArrowUpRight class="size-3" />
                  </Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        <!-- Empty State for Nodes -->
        <div
          v-else
          class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 p-10 text-center"
        >
          <div class="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground shadow-2xs mb-3">
            <IconSparkles class="size-6 text-muted-foreground" />
          </div>
          <h4 class="text-sm font-semibold text-foreground">
            {{ displayedNodeEmptyTitle }}
          </h4>
          <p class="text-xs text-muted-foreground max-w-sm mt-1 leading-relaxed">
            {{ displayedNodeEmptyDescription }}
          </p>
          <Button
            v-if="!isFreshCourse"
            as-child
            variant="outline"
            size="sm"
            class="mt-4 rounded-xl text-xs gap-1.5 shadow-2xs"
          >
            <RouterLink :to="nodeEmptyLink">
              <IconFolderPlus class="size-3.5" />
              <span>{{ displayedNodeEmptyAction }}</span>
            </RouterLink>
          </Button>
        </div>
      </TabsContent>

      <!-- Tab Content: Tasks -->
      <TabsContent
        value="tasks"
        class="mt-4"
      >
        <div
          v-if="props.tasks.length"
          class="rounded-xl border border-border/60 overflow-hidden"
        >
          <Table>
            <TableHeader>
              <TableRow class="bg-muted/30">
                <TableHead class="font-medium text-xs">
                  任务编号
                </TableHead>
                <TableHead class="font-medium text-xs">
                  模式
                </TableHead>
                <TableHead class="font-medium text-xs">
                  状态
                </TableHead>
                <TableHead class="font-medium text-xs">
                  候选项
                </TableHead>
                <TableHead class="font-medium text-xs text-right">
                  操作
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow
                v-for="task in props.tasks"
                :key="task.id"
                class="hover:bg-muted/40 transition-colors"
              >
                <TableCell class="font-medium text-sm text-foreground">
                  抽取任务 #{{ task.id }}
                </TableCell>
                <TableCell class="text-xs font-mono text-muted-foreground uppercase">
                  {{ task.mode }}
                </TableCell>
                <TableCell>
                  <span
                    class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
                    :class="[
                      taskStatus(task) === '待审核'
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        : taskStatus(task) === '抽取中'
                          ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                          : taskStatus(task) === '失败'
                            ? 'bg-destructive/10 text-destructive'
                            : 'bg-muted text-muted-foreground',
                    ]"
                  >
                    {{ taskStatus(task) }}
                  </span>
                </TableCell>
                <TableCell class="text-xs text-muted-foreground">
                  {{ task.candidate_node_count }} 个知识点 · {{ task.candidate_relation_count }} 个关系
                </TableCell>
                <TableCell class="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    class="h-8 rounded-lg text-xs gap-1 text-muted-foreground hover:text-foreground"
                    aria-label="查看抽取任务"
                    @click="go(taskAction(task))"
                  >
                    <span>{{ props.canReview && taskStatus(task) === '待审核' ? '进入 Review' : '查看抽取任务' }}</span>
                    <IconArrowUpRight class="size-3" />
                  </Button>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        <!-- Empty State for Tasks -->
        <div
          v-else
          class="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 p-10 text-center"
        >
          <div class="flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground shadow-2xs mb-3">
            <IconFileDescription class="size-6 text-muted-foreground" />
          </div>
          <h4 class="text-sm font-semibold text-foreground">
            暂无待处理抽取任务
          </h4>
          <p class="text-xs text-muted-foreground max-w-sm mt-1 leading-relaxed">
            从课程资源发起 AI 自动化抽取后，任务与待审核候选会显示在此处。
          </p>
          <Button
            as-child
            variant="outline"
            size="sm"
            class="mt-4 rounded-xl text-xs gap-1.5 shadow-2xs"
          >
            <RouterLink :to="`/courses/${props.courseId}/resources`">
              <IconFolderPlus class="size-3.5" />
              <span>查看课程资源</span>
            </RouterLink>
          </Button>
        </div>
      </TabsContent>
    </Tabs>
  </div>
</template>

