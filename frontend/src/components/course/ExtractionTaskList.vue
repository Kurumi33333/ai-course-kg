<script setup lang="ts">
import { useRouter } from 'vue-router'
import {
  IconArrowUpRight,
  IconCheck,
  IconClock,
  IconLoader2,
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
  <div>
    <article
      v-for="task in tasks"
      :key="task.id"
      class="course-extraction-task-row"
      :data-status="task.status"
      :title="task.error_message || `抽取任务 #${task.id}`"
    >
      <span
        class="course-extraction-task-row__icon"
        aria-hidden="true"
      >
        <IconCheck v-if="task.status === 'completed'" />
        <IconX v-else-if="task.status === 'failed'" />
        <IconLoader2
          v-else-if="task.status === 'running'"
          class="animate-spin"
        />
        <IconClock v-else />
      </span>

      <div class="course-extraction-task-row__copy">
        <div class="course-extraction-task-row__heading">
          <h3>抽取任务 #{{ task.id }}</h3>
          <span class="course-extraction-task-row__status">{{ statusLabel(task.status) }}</span>
        </div>
        <div class="course-extraction-task-row__meta">
          <span>{{ modeLabel(task.mode) }}</span>
          <template v-if="task.status === 'failed' && task.error_message">
            <span class="course-extraction-task-row__error">{{ task.error_message }}</span>
          </template>
          <template v-else>
            <span>{{ task.candidate_node_count }} 候选知识点</span>
            <span>{{ task.candidate_relation_count }} 候选关系</span>
          </template>
        </div>
      </div>

      <div
        v-if="task.status === 'completed' || task.status === 'failed'"
        class="course-extraction-task-row__action"
      >
        <Button
          v-if="task.status === 'completed'"
          variant="ghost"
          size="sm"
          @click="router.push(`/courses/${task.course_id}/review/${task.id}`)"
        >
          进入审核
          <IconArrowUpRight class="size-3.5" />
        </Button>
        <Button
          v-else-if="task.status === 'failed'"
          variant="outline"
          size="sm"
          :disabled="props.retryingId === task.id"
          :aria-busy="props.retryingId === task.id ? 'true' : undefined"
          @click="emit('retry', task)"
        >
          <IconRefresh
            class="size-3.5"
            :class="{ 'animate-spin': props.retryingId === task.id }"
          />
          重试抽取
        </Button>
      </div>
    </article>
  </div>
</template>
