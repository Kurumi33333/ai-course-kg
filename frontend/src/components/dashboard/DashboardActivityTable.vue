<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { motion } from 'motion-v'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsIndicator, TabsList, TabsTrigger } from '@/components/ui/tabs'
import AppIcon from '../primitives/AppIcon.vue'
import { useReducedMotion } from '../../composables/useReducedMotion'
import { motionTokens } from '../../design/motion'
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
const reducedMotion = useReducedMotion()
const tabIndicatorTransition = computed(() => reducedMotion.value
  ? { duration: motionTokens.duration.fast, ease: motionTokens.easing.standard }
  : motionTokens.spring.pill)

const allLink = computed(() => {
  if (activeTab.value === 'tasks' || props.courseNodeCount === 0) return `/courses/${props.courseId}/extraction`
  return `/courses/${props.courseId}/graph`
})
const allLabel = computed(() => {
  if (activeTab.value === 'tasks' || props.courseNodeCount === 0) return '查看抽取任务'
  return '打开知识图谱'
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
  <section
    v-smooth-corner
    class="dashboard-activity-section"
    data-glass-surface="activity"
    aria-labelledby="dashboard-activity-title"
  >
    <header class="dashboard-activity-header">
      <h2 id="dashboard-activity-title">
        课程动态
      </h2>
      <Button
        v-if="!isFreshCourse"
        variant="ghost"
        size="sm"
        @click="go(allLink)"
      >
        {{ allLabel }}
        <AppIcon
          name="arrowUpRight"
          data-icon="inline-end"
        />
      </Button>
    </header>

    <div class="dashboard-activity-tabs">
      <Tabs
        v-model="activeTab"
        class="min-w-0"
      >
        <TabsList class="dashboard-activity-tabs-list">
          <TabsTrigger
            value="nodes"
            class="dashboard-activity-tab"
            :aria-label="`知识点概览 ${props.courseNodeCount}`"
          >
            <span class="dashboard-activity-tab-label">知识点概览</span>
            <span
              class="dashboard-activity-tab-count"
              aria-hidden="true"
            >{{ props.courseNodeCount }}</span>
          </TabsTrigger>
          <TabsTrigger
            value="tasks"
            class="dashboard-activity-tab"
            :aria-label="`待处理任务 ${props.tasks.length}`"
          >
            <span class="dashboard-activity-tab-label">待处理任务</span>
            <span
              class="dashboard-activity-tab-count"
              aria-hidden="true"
            >{{ props.tasks.length }}</span>
          </TabsTrigger>
          <TabsIndicator as-child>
            <motion.span
              class="dashboard-activity-tab-indicator"
              aria-hidden="true"
              :initial="false"
              layout
              :transition="tabIndicatorTransition"
            />
          </TabsIndicator>
        </TabsList>

        <TabsContent
          value="nodes"
          class="mt-3 min-w-0"
        >
          <div class="dashboard-activity-scroll">
            <Table
              v-if="props.nodes.length"
              class="dashboard-activity-table"
            >
              <TableHeader>
                <TableRow>
                  <TableHead>知识点</TableHead>
                  <TableHead>章节</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead class="w-24 text-right">
                    操作
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="node in props.nodes"
                  :key="node.id"
                >
                  <TableCell class="font-medium">
                    {{ node.label }}
                  </TableCell>
                  <TableCell>{{ node.chapter || '未分章' }}</TableCell>
                  <TableCell>{{ node.type }}</TableCell>
                  <TableCell class="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="查看知识点"
                      @click="go(`/nodes/${node.node_id}`)"
                    >
                      查看
                      <AppIcon
                        name="arrowUpRight"
                        data-icon="inline-end"
                      />
                    </Button>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <Empty
              v-else
              class="dashboard-activity-empty"
            >
              <div class="dashboard-activity-empty-content">
                <img
                  v-if="isFreshCourse"
                  class="dashboard-activity-empty-illustration"
                  src="/images/dashboard/activity-empty.png"
                  alt=""
                  aria-hidden="true"
                >
                <div class="dashboard-activity-empty-copy">
                  <EmptyHeader>
                    <EmptyTitle>{{ displayedNodeEmptyTitle }}</EmptyTitle>
                    <EmptyDescription>{{ displayedNodeEmptyDescription }}</EmptyDescription>
                  </EmptyHeader>
                  <Button
                    v-if="!isFreshCourse"
                    as-child
                    variant="secondary"
                    size="sm"
                  >
                    <RouterLink :to="nodeEmptyLink">
                      {{ displayedNodeEmptyAction }}
                    </RouterLink>
                  </Button>
                </div>
              </div>
            </Empty>
          </div>
        </TabsContent>

        <TabsContent
          value="tasks"
          class="mt-3 min-w-0"
        >
          <div class="dashboard-activity-scroll">
            <Table
              v-if="props.tasks.length"
              class="dashboard-activity-table dashboard-task-table"
            >
              <TableHeader>
                <TableRow>
                  <TableHead>任务</TableHead>
                  <TableHead>模式</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>候选项</TableHead>
                  <TableHead class="w-32 text-right">
                    操作
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="task in props.tasks"
                  :key="task.id"
                >
                  <TableCell class="font-medium">
                    抽取任务 #{{ task.id }}
                  </TableCell>
                  <TableCell>{{ task.mode }}</TableCell>
                  <TableCell>{{ taskStatus(task) }}</TableCell>
                  <TableCell>{{ task.candidate_node_count }} 个知识点 · {{ task.candidate_relation_count }} 个关系</TableCell>
                  <TableCell class="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="查看抽取任务"
                      @click="go(taskAction(task))"
                    >
                      {{ props.canReview && taskStatus(task) === '待审核' ? '进入 Review' : '查看抽取任务' }}
                      <AppIcon
                        name="arrowUpRight"
                        data-icon="inline-end"
                      />
                    </Button>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <Empty
              v-else
              class="dashboard-activity-empty"
            >
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <AppIcon name="extraction" />
                </EmptyMedia>
                <EmptyTitle>暂无待处理任务</EmptyTitle>
                <EmptyDescription>从课程资源发起抽取后，任务状态会显示在这里。</EmptyDescription>
              </EmptyHeader>
              <Button
                v-if="!isFreshCourse"
                as-child
                variant="secondary"
                size="sm"
              >
                <RouterLink :to="`/courses/${props.courseId}/resources`">
                  查看课程资源
                </RouterLink>
              </Button>
            </Empty>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  </section>
</template>
