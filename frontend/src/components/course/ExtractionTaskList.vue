<script setup lang="ts">
import { useRouter } from 'vue-router'
import {
  IconArrowUpRight,
  IconCheck,
  IconClock,
  IconRefresh,
  IconX,
} from '@tabler/icons-vue'
import type { ExtractionTask } from '../../types'
import { Button } from '../ui/button'

const props = defineProps<{
  tasks: ExtractionTask[]
  retryingId?: number | null
}>()

const emit = defineEmits<{
  retry: [task: ExtractionTask]
}>()

const router = useRouter()

function statusLabel(status: string) {
  if (status === 'completed') return '已完成'
  if (status === 'running') return '抽取中'
  if (status === 'failed') return '失败'
  return '排队中'
}

function modeLabel(mode: string) {
  if (mode === 'hybrid') return '混合抽取'
  if (mode === 'llm') return 'AI 抽取'
  if (mode === 'rule') return '规则抽取'
  return mode
}
</script>

<template>
  <div class="space-y-2">
    <article
      v-for="task in tasks"
      :key="task.id"
      class="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-3.5 shadow-2xs transition-all duration-150 hover:border-border hover:shadow-xs"
      :title="task.error_message || `抽取任务 #${task.id}`"
    >
      <!-- Task Status & Info -->
      <div class="flex items-center gap-3 min-w-0 flex-1">
        <div
          class="flex size-9 shrink-0 items-center justify-center rounded-lg border shadow-2xs"
          :class="[
            task.status === 'completed'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : task.status === 'failed'
                ? 'border-destructive/30 bg-destructive/10 text-destructive'
                : 'border-border/60 bg-muted/60 text-muted-foreground',
          ]"
        >
          <IconCheck
            v-if="task.status === 'completed'"
            class="size-4.5 stroke-[2.5]"
          />
          <IconX
            v-else-if="task.status === 'failed'"
            class="size-4.5 stroke-[2.5]"
          />
          <IconClock
            v-else
            class="size-4.5 animate-spin duration-3000"
          />
        </div>

        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex items-center gap-2">
            <h4 class="text-xs font-semibold text-foreground">
              抽取任务 #{{ task.id }}
            </h4>
            <span
              class="inline-flex items-center rounded-full px-2 py-0.2 text-[10px] font-medium"
              :class="[
                task.status === 'completed'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                  : task.status === 'running'
                    ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                    : task.status === 'failed'
                      ? 'bg-destructive/10 text-destructive border border-destructive/20'
                      : 'bg-muted text-muted-foreground border border-border/60',
              ]"
            >
              {{ statusLabel(task.status) }}
            </span>
            <span class="inline-flex items-center rounded-md border border-border/60 bg-muted/60 px-1.5 py-0.2 text-[10px] font-mono text-muted-foreground">
              {{ modeLabel(task.mode) }}
            </span>
          </div>

          <div class="flex items-center gap-3 text-[11px] text-muted-foreground">
            <span
              v-if="task.status === 'failed' && task.error_message"
              class="text-destructive truncate max-w-xs font-medium"
            >
              {{ task.error_message }}
            </span>
            <template v-else>
              <span>{{ task.candidate_node_count }} 个候选知识点</span>
              <span class="text-border">·</span>
              <span>{{ task.candidate_relation_count }} 个候选关系</span>
            </template>
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex items-center gap-2 shrink-0 self-end sm:self-auto">
        <Button
          v-if="task.status === 'completed'"
          size="sm"
          class="h-8 rounded-lg text-xs gap-1 shadow-2xs"
          @click="router.push(`/courses/${task.course_id}/review/${task.id}`)"
        >
          <span>进入 Review</span>
          <IconArrowUpRight class="size-3.5" />
        </Button>

        <Button
          v-else-if="task.status === 'failed'"
          variant="destructive"
          size="sm"
          class="h-8 rounded-lg text-xs gap-1 shadow-2xs"
          :disabled="props.retryingId === task.id"
          :aria-busy="props.retryingId === task.id ? 'true' : undefined"
          @click="emit('retry', task)"
        >
          <IconRefresh
            class="size-3.5"
            :class="{ 'animate-spin': props.retryingId === task.id }"
          />
          <span>重试抽取</span>
        </Button>

        <span
          v-else
          class="text-xs text-muted-foreground font-medium px-2 py-1 bg-muted/50 rounded-lg"
        >
          {{ statusLabel(task.status) }}
        </span>
      </div>
    </article>
  </div>
</template>

