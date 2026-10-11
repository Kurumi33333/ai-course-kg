<script setup lang="ts">
import { useRouter } from 'vue-router'
import {
  IconArrowUpRight,
  IconRefresh,
} from '@/components/icons/lucide-motion-adapter'
import type { ExtractionTask } from '../../types'
import {
  extractionTaskStatusLabel,
  isExtractionTaskCompleted,
  isExtractionTaskFailed,
  isExtractionTaskTerminal,
} from '../../domain/extractionTaskModel'
import { Button } from '../ui/button'
import { courseRoutes } from '@/lib/routes'
import ExtractionTaskStatusIcon from './ExtractionTaskStatusIcon.vue'

const props = defineProps<{
  tasks: ExtractionTask[]
  retryingId?: number | null
}>()

const emit = defineEmits<{
  retry: [task: ExtractionTask]
}>()

const router = useRouter()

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
        <ExtractionTaskStatusIcon
          :status="task.status"
          animated
        />
      </span>

      <div class="course-extraction-task-row__copy">
        <div class="course-extraction-task-row__heading">
          <h3>抽取任务 #{{ task.id }}</h3>
          <span class="course-extraction-task-row__status">{{ extractionTaskStatusLabel(task.status) }}</span>
        </div>
        <div class="course-extraction-task-row__meta">
          <span>{{ modeLabel(task.mode) }}</span>
          <template v-if="isExtractionTaskFailed(task.status) && task.error_message">
            <span class="course-extraction-task-row__error">{{ task.error_message }}</span>
          </template>
          <template v-else>
            <span>{{ task.candidate_node_count }} 候选知识点</span>
            <span>{{ task.candidate_relation_count }} 候选关系</span>
          </template>
        </div>
      </div>

      <div
        v-if="isExtractionTaskTerminal(task.status)"
        class="course-extraction-task-row__action"
      >
        <Button
          v-if="isExtractionTaskCompleted(task.status)"
          variant="ghost"
          size="sm"
          @click="router.push(courseRoutes.review(task.course_id, task.id))"
        >
          进入审核
          <IconArrowUpRight class="size-3.5" />
        </Button>
        <Button
          v-else-if="isExtractionTaskFailed(task.status)"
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

<style
  scoped
  src="./ExtractionTaskList.css"
/>
