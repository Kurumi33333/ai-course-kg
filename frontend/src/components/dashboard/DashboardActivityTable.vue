<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  IconArrowUpRight,
  IconClipboard,
  IconFileDescription,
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
const hasRecentActivity = computed(() => props.nodes.length > 0 || props.tasks.length > 0)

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
  <section
    v-if="props.variant === 'sidebar'"
    class="dashboard-home-side"
    aria-label="课程待办与最近动态"
  >
    <article class="dashboard-home-side-card">
      <header class="dashboard-home-side-heading">
        <h2>待处理任务</h2>
        <RouterLink
          class="dashboard-home-side-link"
          :to="`/courses/${props.courseId}/extraction`"
        >
          查看全部<IconArrowUpRight aria-hidden="true" />
        </RouterLink>
      </header>
      <div
        v-if="props.tasks.length"
        class="dashboard-home-side-list"
      >
        <RouterLink
          v-for="task in props.tasks.slice(0, 3)"
          :key="task.id"
          class="dashboard-home-side-row"
          :to="taskAction(task)"
        >
          <span class="dashboard-home-side-row-icon is-task"><IconClipboard aria-hidden="true" /></span>
          <span class="dashboard-home-side-row-copy">
            <strong>抽取任务 #{{ task.id }}</strong>
            <small>{{ task.candidate_node_count }} 个知识点 · {{ task.candidate_relation_count }} 个关系</small>
          </span>
          <StatusBadge
            :value="taskStatus(task)"
            :tone="taskStatus(task) === '待审核' ? 'warning' : task.status === 'failed' ? 'danger' : task.status === 'running' ? 'info' : 'muted'"
          />
        </RouterLink>
      </div>
      <div
        v-else
        class="dashboard-home-side-empty"
      >
        <span class="dashboard-home-side-empty-icon-wrap">
          <IconClipboard aria-hidden="true" />
        </span>
        <div class="dashboard-home-side-empty-copy">
          <strong>暂无待处理任务</strong>
          <p>上传第一份课程资料，这里将显示待审核的抽取结果。</p>
        </div>
      </div>
    </article>

    <article class="dashboard-home-side-card">
      <header class="dashboard-home-side-heading">
        <h2>最近动态</h2>
        <RouterLink
          class="dashboard-home-side-link"
          :to="`/courses/${props.courseId}/graph`"
        >
          查看全部<IconArrowUpRight aria-hidden="true" />
        </RouterLink>
      </header>
      <div
        v-if="hasRecentActivity"
        class="dashboard-home-side-list"
      >
        <RouterLink
          v-for="node in props.nodes.slice(0, 2)"
          :key="`node-${node.id}`"
          class="dashboard-home-side-row"
          :to="`/nodes/${node.node_id}`"
        >
          <span class="dashboard-home-side-row-icon is-node">
            <IconFileDescription aria-hidden="true" />
          </span>
          <span class="dashboard-home-side-row-copy">
            <strong>{{ node.label }}</strong>
            <small>{{ node.chapter || '知识图谱节点' }}</small>
          </span>
          <IconArrowUpRight
            class="dashboard-home-side-row-arrow"
            aria-hidden="true"
          />
        </RouterLink>
        <RouterLink
          v-for="task in props.tasks.slice(0, 1)"
          :key="`task-${task.id}`"
          class="dashboard-home-side-row"
          :to="taskAction(task)"
        >
          <span class="dashboard-home-side-row-icon is-task">
            <IconClipboard aria-hidden="true" />
          </span>
          <span class="dashboard-home-side-row-copy">
            <strong>抽取任务 #{{ task.id }}</strong>
            <small>{{ taskStatus(task) }}</small>
          </span>
          <IconArrowUpRight
            class="dashboard-home-side-row-arrow"
            aria-hidden="true"
          />
        </RouterLink>
      </div>
      <div
        v-else
        class="dashboard-home-side-empty"
      >
        <span class="dashboard-home-side-empty-icon-wrap">
          <IconFileDescription aria-hidden="true" />
        </span>
        <div class="dashboard-home-side-empty-copy">
          <strong>暂无动态</strong>
          <p>课程资源上传、知识抽取与审核的记录将显示在这里。</p>
        </div>
      </div>
    </article>
  </section>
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
              <TableHead>知识点</TableHead><TableHead>所属章节</TableHead><TableHead>类型</TableHead><TableHead class="text-right">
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
              <TableHead>任务</TableHead><TableHead>模式</TableHead><TableHead>状态</TableHead><TableHead>候选内容</TableHead><TableHead class="text-right">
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
              <TableCell>抽取任务 #{{ task.id }}</TableCell><TableCell>{{ task.mode }}</TableCell>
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
