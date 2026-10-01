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
  pending: '先核对原文依据，再决定是否写入知识图谱。',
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
  <div class="review-queue-command">
    <div class="review-queue-command-heading">
      <div class="review-queue-command-copy">
        <h2 class="text-base font-bold tracking-tight text-foreground leading-snug">
          {{ status === 'pending' ? '候选审核队列' : `${reviewStatuses.find((item) => item.value === status)?.label}记录` }}
        </h2>
        <p
          v-if="status !== 'pending'"
          class="text-xs text-muted-foreground leading-normal"
        >
          {{ statusDescriptionMap[status] }}
        </p>
      </div>

      <div class="review-queue-scope">
        <span class="text-muted-foreground font-medium">审核范围</span>
        <Select
          :key="`review-task-scope-${taskId ?? 'all'}-${tasks.length}-${pendingCount}`"
          :model-value="taskId ? String(taskId) : 'all'"
          @update:model-value="emit('task-change', $event)"
        >
          <SelectTrigger
            aria-label="选择审核任务范围"
            class="review-task-scope"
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

    <div class="review-queue-filters">
      <Tabs
        :model-value="kind"
        class="review-kind-tabs w-auto"
        @update:model-value="handleKindTab"
      >
        <TabsList
          aria-label="候选类型"
          class="review-tabs-list"
        >
          <TabsTrigger
            value="nodes"
            class="review-tab"
          >
            知识点
          </TabsTrigger>
          <TabsTrigger
            value="relations"
            class="review-tab"
          >
            关系
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <Tabs
        :model-value="status"
        class="review-status-tabs"
        @update:model-value="handleStatusTab"
      >
        <TabsList
          aria-label="审核状态"
          class="review-tabs-list"
        >
          <TabsTrigger
            v-for="item in reviewStatuses"
            :key="item.value"
            :value="item.value"
            class="review-tab"
          >
            <span>{{ item.label }}</span>
            <span
              v-if="counts[item.value]"
              class="review-status-count"
            >
              {{ counts[item.value] }}
            </span>
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  </div>
</template>
