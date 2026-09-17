<script setup lang="ts">
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs'
import { reviewStatuses, type ReviewKind, type ReviewStatus } from '../../domain/reviewModel'
import type { ExtractionTask } from '../../types'

defineProps<{
  kind: ReviewKind
  status: ReviewStatus
  counts: Record<ReviewStatus, number>
  taskId: number | null
  tasks: ExtractionTask[]
  resourceMap: Map<number, string>
  pendingCount: number
}>()

const emit = defineEmits<{
  'kind-change': [kind: ReviewKind]
  'status-change': [status: ReviewStatus]
  'task-change': [value: unknown]
}>()

const statusDescriptionMap: Record<ReviewStatus, string> = {
  pending: '建议先处理高置信内容，详情中可核对原文证据。',
  accepted: '已确认并通过的候选内容，支持在此查阅或修改。',
  rejected: '已拒绝的候选内容，支持在此查阅原因或重新审核。',
}

function taskPendingCount(task: ExtractionTask) {
  return (task.pending_candidate_node_count || 0) + (task.pending_candidate_relation_count || 0)
}

function handleKindTab(value: unknown) {
  if (value === 'nodes' || value === 'relations') emit('kind-change', value)
}

function handleStatusTab(value: unknown) {
  if (typeof value === 'string' && reviewStatuses.some((item) => item.value === value)) {
    emit('status-change', value as ReviewStatus)
  }
}
</script>

<template>
  <div class="space-y-3 border-b border-border/50 pb-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-h-[44px]">
      <div class="space-y-0.5 min-h-[40px] flex flex-col justify-center">
        <h2 class="text-base font-bold tracking-tight text-foreground leading-snug">
          {{ status === 'pending' ? '逐条确认候选内容' : `${reviewStatuses.find((item) => item.value === status)?.label}记录` }}
        </h2>
        <p class="text-xs text-muted-foreground leading-normal">
          {{ statusDescriptionMap[status] || statusDescriptionMap.pending }}
        </p>
      </div>

      <div class="flex items-center gap-2 shrink-0 text-xs">
        <span class="text-muted-foreground font-medium">审核范围</span>
        <Select
          :key="`review-task-scope-${taskId ?? 'all'}-${tasks.length}-${pendingCount}`"
          :model-value="taskId ? String(taskId) : 'all'"
          @update:model-value="emit('task-change', $event)"
        >
          <SelectTrigger
            aria-label="选择审核任务范围"
            class="h-8 text-xs rounded-lg min-w-[200px]"
          >
            <SelectValue placeholder="全部任务" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">
                全部任务（{{ tasks.length }}） · {{ pendingCount }} 条待审核
              </SelectItem>
              <SelectItem
                v-for="task in tasks"
                :key="task.id"
                :value="String(task.id)"
              >
                任务 #{{ task.id }} · {{ resourceMap.get(task.resource_id) || '课程资料' }} · {{ taskPendingCount(task) }} 条待审核
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
    </div>

    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
      <Tabs
        :model-value="kind"
        class="w-auto"
        @update:model-value="handleKindTab"
      >
        <TabsList
          aria-label="候选类型"
          class="h-8 p-0.5 rounded-lg bg-muted"
        >
          <TabsTrigger
            value="nodes"
            class="h-7 rounded-md text-xs px-3 font-semibold"
          >
            知识点
          </TabsTrigger>
          <TabsTrigger
            value="relations"
            class="h-7 rounded-md text-xs px-3 font-semibold"
          >
            关系
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <Tabs
        :model-value="status"
        class="w-auto"
        @update:model-value="handleStatusTab"
      >
        <TabsList
          aria-label="审核状态"
          class="h-8 p-0.5 rounded-lg bg-muted"
        >
          <TabsTrigger
            v-for="item in reviewStatuses"
            :key="item.value"
            :value="item.value"
            class="h-7 rounded-md text-xs px-3 font-semibold flex items-center gap-1.5"
          >
            <span>{{ item.label }}</span>
            <span
              v-if="counts[item.value]"
              class="text-2xs font-mono px-1 rounded-full bg-muted-foreground/20 text-foreground"
            >
              {{ counts[item.value] }}
            </span>
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  </div>
</template>
