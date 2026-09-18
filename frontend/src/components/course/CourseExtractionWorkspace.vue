<script setup lang="ts">
import { Button } from '../ui/button'
import { vSmoothCorner } from '../../directives/smoothCorner'
import AppIcon from '../primitives/AppIcon.vue'
import EmptyState from '../primitives/EmptyState.vue'
import ErrorState from '../primitives/ErrorState.vue'
import ExtractionTaskList from './ExtractionTaskList.vue'
import type { ExtractionTask } from '../../types'

type TaskSummary = {
  total: number
  running: number
  completed: number
}

defineProps<{
  tasks: ExtractionTask[]
  summary: TaskSummary
  operationError: string
  pageError: string
  retryingId: number | null
  page: number
  pageCount: number
  total: number
  loading: boolean
}>()

const emit = defineEmits<{
  'retry-page': []
  'change-page': [page: number]
  retry: [task: ExtractionTask]
}>()
</script>

<template>
  <section
    v-smooth-corner
    class="workspace-section workspace-stack"
  >
    <header class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border/50 pb-3.5">
      <div class="space-y-0.5">
        <div class="flex items-center gap-2">
          <span
            class="course-detail-section-icon"
            aria-hidden="true"
          >
            <AppIcon
              name="extraction"
              :size="20"
            />
          </span>
          <h2 class="text-base font-bold tracking-tight text-foreground">
            抽取任务
          </h2>
          <span class="rounded-full bg-muted px-2 py-0.2 text-xs font-mono font-semibold text-muted-foreground">
            {{ summary.total }}
          </span>
        </div>
        <p class="text-xs text-muted-foreground leading-relaxed max-w-sm">
          查看处理状态，并进入 Review 确认知识点和关系。
        </p>
      </div>

      <div
        class="flex items-center gap-2 text-xs font-mono shrink-0"
        aria-label="任务概览"
      >
        <span class="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 px-2 py-1 gap-1 text-xs text-muted-foreground">
          <span>本页任务:</span>
          <strong class="text-foreground font-bold">{{ summary.total }}</strong>
        </span>
        <span class="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 px-2 py-1 gap-1 text-xs text-muted-foreground">
          <span>处理中:</span>
          <strong class="text-foreground font-bold">{{ summary.running }}</strong>
        </span>
        <span class="inline-flex items-center rounded-lg border border-border/60 bg-muted/40 px-2 py-1 gap-1 text-xs text-muted-foreground">
          <span>已完成:</span>
          <strong class="text-foreground font-bold">{{ summary.completed }}</strong>
        </span>
      </div>
    </header>

    <ErrorState
      v-if="operationError"
      :message="operationError"
    />
    <ErrorState
      v-if="pageError"
      :message="pageError"
      show-retry
      @retry="emit('retry-page')"
    />

    <EmptyState
      v-if="!tasks.length && !pageError"
      title="暂无抽取任务"
      description="从课程资源发起智能抽取后，任务会显示在这里。"
      image="/images/course-extraction-empty-v2.png"
    />

    <ExtractionTaskList
      v-else-if="tasks.length"
      :tasks="tasks"
      :retrying-id="retryingId"
      @retry="emit('retry', $event)"
    />

    <nav
      v-if="pageCount > 1"
      class="flex items-center justify-between border-t border-border/50 pt-3 text-xs"
      aria-label="抽取任务分页"
    >
      <span class="text-muted-foreground font-medium">第 {{ page }} / {{ pageCount }} 页，共 {{ total }} 条</span>
      <div class="flex items-center gap-1.5">
        <Button
          size="sm"
          variant="outline"
          aria-label="任务上一页"
          :disabled="loading || page <= 1"
          @click="emit('change-page', page - 1)"
        >
          上一页
        </Button>
        <Button
          size="sm"
          variant="outline"
          aria-label="任务下一页"
          :disabled="loading || page >= pageCount"
          @click="emit('change-page', page + 1)"
        >
          下一页
        </Button>
      </div>
    </nav>
  </section>
</template>
