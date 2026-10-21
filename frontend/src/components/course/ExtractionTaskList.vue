<script setup lang="ts">
import { useRouter } from 'vue-router'
import {
  ArrowUpRight,
  RefreshCw,
} from '@/components/icons/lucide-motion-adapter'
import type { ExtractionTask } from '../../types'
import {
  extractionModeLabel,
  extractionTaskProgress,
  isExtractionTaskRunning,
  extractionTaskStatusLabel,
  isExtractionTaskCompleted,
  isExtractionTaskFailed,
  isExtractionTaskTerminal,
} from '../../domain/extractionTaskModel'
import { Button } from '../ui/button'
import { Spinner } from '@/components/ui/spinner'
import { courseRoutes } from '@/lib/routes'
import ExtractionTaskStatusIcon from './ExtractionTaskStatusIcon.vue'
import AnimatedList from '../motion/AnimatedList.vue'

const props = defineProps<{
  tasks: ExtractionTask[]
  retryingId?: number | null
}>()

const emit = defineEmits<{
  retry: [task: ExtractionTask]
}>()

const router = useRouter()
const taskKey = (task: ExtractionTask) => task.id
</script>

<template>
  <AnimatedList
    :items="props.tasks"
    :get-key="taskKey"
    as="div"
  >
    <template #default="{ item: task }">
      <article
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
            <span
              v-if="extractionTaskProgress(task)"
              class="course-extraction-task-row__progress-text"
            >{{ extractionTaskProgress(task)?.percent }}%</span>
          </div>
          <div
            v-if="extractionTaskProgress(task)"
            class="course-extraction-task-row__progress"
            role="progressbar"
            aria-label="抽取进度"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-valuenow="extractionTaskProgress(task)?.percent"
          >
            <span :style="{ width: `${extractionTaskProgress(task)?.percent ?? 0}%` }" />
          </div>
          <p
            v-if="isExtractionTaskRunning(task.status)"
            class="course-extraction-task-row__thinking"
            aria-live="polite"
          >
            <Spinner class="size-3.5" />
            <Transition
              name="course-extraction-note"
              mode="out-in"
            >
              <span :key="task.progress_note ?? 'idle'">{{ task.progress_note || '模型思考中…' }}</span>
            </Transition>
          </p>
          <div class="course-extraction-task-row__meta">
            <span>{{ extractionModeLabel(task.mode) }}</span>
            <template v-if="isExtractionTaskFailed(task.status) && task.error_message">
              <span class="course-extraction-task-row__error">{{ task.error_message }}</span>
            </template>
            <template v-else>
              <span>{{ task.candidate_node_count }} 候选知识点</span>
              <span>{{ task.candidate_relation_count }} 候选关系</span>
              <span
                v-if="task.error_message"
                class="course-extraction-task-row__error"
              >AI 抽取未成功，已退回规则抽取：{{ task.error_message }}</span>
              <span
                v-else-if="!task.candidate_node_count"
                class="course-extraction-task-row__error"
              >未抽取到知识点，请确认资料是课程内容</span>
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
            <ArrowUpRight class="size-3.5" />
          </Button>
          <Button
            v-else-if="isExtractionTaskFailed(task.status)"
            variant="outline"
            size="sm"
            :disabled="props.retryingId === task.id"
            :aria-busy="props.retryingId === task.id ? 'true' : undefined"
            @click="emit('retry', task)"
          >
            <Spinner
              v-if="props.retryingId === task.id"
              class="size-3.5"
            />
            <RefreshCw
              v-else
              class="size-3.5"
            />
            重试抽取
          </Button>
        </div>
      </article>
    </template>
  </AnimatedList>
</template>

<style
  scoped
  src="./ExtractionTaskList.css"
/>
