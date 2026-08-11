<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import AppIcon from '../primitives/AppIcon.vue'
import { resolveDashboardActivityTab, resolveDashboardNodeEmptyState } from '../../lib/dashboardState'
import type { ExtractionTask, GraphNode } from '../../types'

const props = defineProps<{
  nodes: GraphNode[]
  tasks: ExtractionTask[]
  courseId: number
  courseNodeCount: number
}>()

const router = useRouter()
const activeTab = ref<'nodes' | 'tasks'>('nodes')

const allLink = computed(() => activeTab.value === 'nodes'
  ? `/courses/${props.courseId}/graph`
  : `/courses/${props.courseId}/extraction`)

const nodeEmptyState = computed(() => resolveDashboardNodeEmptyState(props.courseNodeCount))
const nodeEmptyTitle = computed(() => nodeEmptyState.value.title)
const nodeEmptyDescription = computed(() => nodeEmptyState.value.description)
const nodeEmptyAction = computed(() => nodeEmptyState.value.action)
const nodeEmptyLink = computed(() => props.courseNodeCount > 0
  ? `/courses/${props.courseId}/graph`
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
  if (task.status === 'completed' && (task.pending_candidate_node_count || task.pending_candidate_relation_count)) {
    return `/courses/${task.course_id}/review/${task.id}`
  }
  return `/courses/${task.course_id}/extraction`
}
</script>

<template>
  <section
    class="dashboard-activity-section"
    aria-labelledby="dashboard-activity-title"
  >
    <header class="dashboard-activity-header">
      <h2 id="dashboard-activity-title">
        课程动态
      </h2>
      <Button
        variant="ghost"
        size="sm"
        @click="go(allLink)"
      >
        查看全部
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
        <TabsList>
          <TabsTrigger value="nodes">
            知识点概览
            <span class="ml-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{{ props.nodes.length }}</span>
          </TabsTrigger>
          <TabsTrigger value="tasks">
            待处理任务
            <span class="ml-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{{ props.tasks.length }}</span>
          </TabsTrigger>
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
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <AppIcon name="graph" />
                </EmptyMedia>
                <EmptyTitle>{{ nodeEmptyTitle }}</EmptyTitle>
                <EmptyDescription>{{ nodeEmptyDescription }}</EmptyDescription>
              </EmptyHeader>
              <Button
                as-child
                variant="secondary"
                size="sm"
              >
                <RouterLink :to="nodeEmptyLink">
                  {{ nodeEmptyAction }}
                </RouterLink>
              </Button>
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
                      {{ taskStatus(task) === '待审核' ? '进入 Review' : '查看任务' }}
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
