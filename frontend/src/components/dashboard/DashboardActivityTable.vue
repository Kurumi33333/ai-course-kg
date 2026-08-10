<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { IconArrowUpRight, IconFileDescription, IconNetwork, IconSearch } from '@tabler/icons-vue'
import type { ExtractionTask, GraphNode } from '../../types'

const props = defineProps<{
  nodes: GraphNode[]
  tasks: ExtractionTask[]
  courseId: number
}>()

function taskStatus(status: string) {
  if (status === 'running') return '抽取中'
  if (status === 'failed') return '失败'
  if (status === 'completed') return '已完成'
  return '排队中'
}
</script>

<template>
  <Tabs
    default-value="recent"
    class="w-full flex-col justify-start gap-6"
  >
    <div class="flex items-center justify-between px-4 lg:px-6">
      <TabsList>
        <TabsTrigger value="recent">
          最近访问
          <span class="ml-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{{ props.nodes.length }}</span>
        </TabsTrigger>
        <TabsTrigger value="tasks">
          待处理任务
          <span class="ml-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{{ props.tasks.length }}</span>
        </TabsTrigger>
      </TabsList>
      <div class="flex items-center gap-2">
        <Button
          as-child
          variant="outline"
          size="sm"
          class="hidden sm:flex"
        >
          <RouterLink to="/search">
            <IconSearch data-icon="inline-start" />
            搜索知识
          </RouterLink>
        </Button>
        <Button
          as-child
          variant="outline"
          size="sm"
        >
          <RouterLink :to="`/courses/${props.courseId}/extraction`">
            查看全部
            <IconArrowUpRight data-icon="inline-end" />
          </RouterLink>
        </Button>
      </div>
    </div>

    <TabsContent
      value="recent"
      class="px-4 lg:px-6"
    >
      <div class="relative w-full overflow-auto rounded-lg border border-border/60 bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>知识点</TableHead>
              <TableHead>章节</TableHead>
              <TableHead>类型</TableHead>
              <TableHead class="text-right">
                操作
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody v-if="props.nodes.length">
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
                  as-child
                  variant="ghost"
                  size="sm"
                >
                  <RouterLink :to="`/nodes/${node.node_id}`">
                    查看
                    <IconArrowUpRight data-icon="inline-end" />
                  </RouterLink>
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <Empty
          v-if="!props.nodes.length"
          class="min-h-44 rounded-none border-0"
        >
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <IconNetwork />
            </EmptyMedia>
            <EmptyTitle>暂无最近访问</EmptyTitle>
            <EmptyDescription>完成审核后的知识点会显示在这里。</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    </TabsContent>

    <TabsContent
      value="tasks"
      class="px-4 lg:px-6"
    >
      <div class="relative w-full overflow-auto rounded-lg border border-border/60 bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>任务</TableHead>
              <TableHead>类型</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>候选项</TableHead>
              <TableHead class="text-right">
                操作
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody v-if="props.tasks.length">
            <TableRow
              v-for="task in props.tasks"
              :key="task.id"
            >
              <TableCell class="font-medium">
                抽取任务 #{{ task.id }}
              </TableCell>
              <TableCell>{{ task.mode }}</TableCell>
              <TableCell>{{ taskStatus(task.status) }}</TableCell>
              <TableCell>{{ task.candidate_node_count }} 个知识点 · {{ task.candidate_relation_count }} 个关系</TableCell>
              <TableCell class="text-right">
                <Button
                  as-child
                  variant="ghost"
                  size="sm"
                >
                  <RouterLink :to="`/courses/${task.course_id}/review/${task.id}`">
                    进入 Review
                    <IconArrowUpRight data-icon="inline-end" />
                  </RouterLink>
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <Empty
          v-if="!props.tasks.length"
          class="min-h-44 rounded-none border-0"
        >
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <IconFileDescription />
            </EmptyMedia>
            <EmptyTitle>暂无待处理任务</EmptyTitle>
            <EmptyDescription>从课程资源发起抽取后，任务状态会显示在这里。</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    </TabsContent>
  </Tabs>
</template>
